// MadeVisa website — one Cloudflare Worker + one D1 database, inside the free plan.
//
//   fetch()      serves every page (HTML is built here; CSS/JS/images come from public/)
//   /api/sync    where the daily job cycle on GitHub writes new jobs (worker/sync.ts)

import { blobText, stats, type Env } from './db';
import { board } from './pages/jobs';
import { jobPage } from './pages/job';
import { destination, destinations } from './pages/destinations';
import { market } from './pages/market';
import { book, cvMatch, notFound, textPage } from './pages/misc';
import { countryBySlug, countryName, countrySlug } from './parts';
import { textPages } from '../content/pages';
import { visaGuides } from '../content/visa/index';
import { sync } from './sync';
import { admin } from './admin';
import { renderIndeedExportPage, renderUxCaseStudyPage } from './ux-case-study';
import { SITE } from './html';
import { BUILD } from './build-id';

// Pages of the old site that no longer exist → the closest page now.
const MOVED: [RegExp, string][] = [
  [/^\/(pricing|membership|checkout.*|subscription-terms|sponsorship-document-terms|sponsored-listing-terms|advertising-policy)$/, '/'],
  [/^\/(login|register|reset-password|verify-email|dashboard|profile|my(\/.*)?|notifications|alerts(\/.*)?|network|u\/.+|company(\/.*)?|submit.*|employers|partners|offers(\/.*)?|brief(\/.*)?|visa-plan)$/, '/'],
  [/^\/(companies|company-scores|ghostgood|feedback)(\/.*)?$/, '/job-market'],
  [/^\/(blog|reports|programs|study|experts|official-sources|corrections|verification-policy)(\/.*)?$/, '/destinations'],
  [/^\/(visas|work-visas)$/, '/destinations'],
  [/^\/visas\/([a-z-]+)$/, '/destinations/$1'],
  [/^\/jobs\/visa$/, '/jobs/visa-sponsorship'],
];

const HTML_CACHE_SECONDS = 300;

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname;

    if (path.length > 1 && path.endsWith('/')) return Response.redirect(`${url.origin}${path.replace(/\/+$/, '')}${url.search}`, 301);
    if (path === '/api/sync') return sync(req, env);
    if (path === '/admin' || path.startsWith('/admin/')) return admin(req, env);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });

    for (const [re, to] of MOVED) {
      const m = path.match(re);
      if (m) return Response.redirect(`${url.origin}${to.replace('$1', m[1] ?? '')}`, 301);
    }

    // Static files (CSS, JS, images, robots.txt …).
    if (/\.[a-z0-9]{2,5}$/i.test(path) && !path.startsWith('/api/') && path !== '/sitemap.xml' && !path.startsWith('/sitemap-')) {
      const res = await env.ASSETS.fetch(req);
      if (res.status !== 404) return res;
      return notFound(path);
    }

    // Short-lived edge cache for pages and data: most visitors never touch the database.
    const cacheable = path !== '/status' && path !== '/ux-case-study' && path !== '/ux-case-study/export/indeed-pdf';
    const cache = (caches as unknown as { default: Cache }).default;
    const key = new Request(`${url.toString()}${url.search ? '&' : '?'}__b=${BUILD}`, { method: 'GET' });
    if (cacheable) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }

    const res = await route(path, url, env);
    if (cacheable && res.status === 200) {
      const copy = new Response(res.clone().body, res);
      copy.headers.set('Cache-Control', `public, max-age=${HTML_CACHE_SECONDS}`);
      ctx.waitUntil(cache.put(key, copy));
    }
    return res;
  },

};

async function route(path: string, url: URL, env: Env): Promise<Response> {
  if (path === '/') return board(env, url);
  if (path === '/jobs') return Response.redirect(`${url.origin}/${url.search}`, 301);
  if (path === '/jobs/visa-sponsorship') return board(env, url, { visa: true });

  let m = path.match(/^\/jobs\/in\/([a-z-]+)\/visa-sponsorship$/);
  if (m) {
    const code = countryBySlug.get(m[1]);
    return code ? board(env, url, { country: code, visa: true }) : notFound(path);
  }
  m = path.match(/^\/jobs\/in\/([a-z-]+)$/);
  if (m) {
    const code = countryBySlug.get(m[1]);
    return code ? board(env, url, { country: code }) : notFound(path);
  }
  m = path.match(/^\/jobs\/([^/]+)\/([^/]+)$/) ?? path.match(/^\/jobs\/([^/]+)$/);
  if (m) return jobPage(env, url, m[2] ?? m[1]);

  if (path === '/destinations') return destinations(env);
  m = path.match(/^\/destinations\/([a-z-]+)$/);
  if (m) return (await destination(env, m[1])) ?? notFound(path);

  if (path === '/job-market') return market(env);
  if (path === '/status') return Response.redirect(`${url.origin}/admin`, 302);
  if (path === '/cv-match') return cvMatch();
  if (path === '/book') return book();
  if (path === '/ux-case-study') return renderUxCaseStudyPage(env, { isAdmin: false });
  if (path === '/ux-case-study/export/indeed-pdf') return renderIndeedExportPage(env, '/ux-case-study', true);
  if (path === '/case-study' || path === '/ux-case-studies') return Response.redirect(`${url.origin}/ux-case-study`, 301);

  if (path === '/api/jobs.json') return blobResponse(env, 'jobs', 'application/json');
  if (path === '/api/stats.json') return blobResponse(env, 'stats', 'application/json');
  if (path === '/sitemap.xml') return sitemapIndex();
  if (path === '/sitemap-pages.xml') return sitemapPages();
  if (path === '/sitemap-countries.xml') return sitemapCountries(env);
  if (path === '/sitemap-jobs.xml') {
    const b = await blobText(env, 'sitemap-jobs');
    return xml(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${b?.body ?? ''}\n</urlset>`);
  }

  const slug = path.slice(1);
  if (textPages[slug]) return textPage(slug)!;
  return notFound(path);
}

async function blobResponse(env: Env, key: string, type: string): Promise<Response> {
  const b = await blobText(env, key);
  if (!b) return new Response(key === 'jobs' ? '{"v":1,"updated":"","jobs":[]}' : '{}', { headers: { 'Content-Type': type } });
  return new Response(b.body, { headers: { 'Content-Type': `${type}; charset=utf-8`, 'Cache-Control': 'public, max-age=600' } });
}

const xml = (body: string) => new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });

function sitemapIndex(): Response {
  const today = new Date().toISOString().slice(0, 10);
  return xml(`<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap><loc>${SITE}/sitemap-pages.xml</loc><lastmod>${today}</lastmod></sitemap>
<sitemap><loc>${SITE}/sitemap-countries.xml</loc><lastmod>${today}</lastmod></sitemap>
<sitemap><loc>${SITE}/sitemap-jobs.xml</loc><lastmod>${today}</lastmod></sitemap>
</sitemapindex>`);
}

function sitemapPages(): Response {
  const today = new Date().toISOString().slice(0, 10);
  const core: [string, string, string][] = [
    ['/', 'hourly', '1.0'],
    ['/jobs/visa-sponsorship', 'hourly', '0.95'],
    ['/destinations', 'weekly', '0.9'],
    ['/job-market', 'daily', '0.85'],
    ['/cv-match', 'monthly', '0.7'],
    ['/book', 'monthly', '0.7'],
    ['/ux-case-study', 'weekly', '0.8'],
    ...Object.keys(textPages).map((s): [string, string, string] => [`/${s}`, 'monthly', '0.4']),
  ];
  return xml(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${core.map(([p, freq, pri]) => `<url><loc>${SITE}${p}</loc><lastmod>${today}</lastmod><changefreq>${freq}</changefreq><priority>${pri}</priority></url>`).join('\n')}
</urlset>`);
}

async function sitemapCountries(env: Env): Promise<Response> {
  const today = new Date().toISOString().slice(0, 10);
  const s = await stats(env);
  const seenSlugs = new Set<string>();
  const urls: string[] = [];

  const pushCountry = (slug: string, priJob: string, priVisa: string) => {
    if (!slug || seenSlugs.has(slug)) return;
    seenSlugs.add(slug);
    urls.push(`<url><loc>${SITE}/jobs/in/${slug}</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${priJob}</priority></url>`);
    urls.push(`<url><loc>${SITE}/jobs/in/${slug}/visa-sponsorship</loc><lastmod>${today}</lastmod><changefreq>daily</changefreq><priority>${priVisa}</priority></url>`);
  };

  for (const g of visaGuides) {
    pushCountry(g.slug, '0.92', '0.90');
    urls.push(`<url><loc>${SITE}/destinations/${g.slug}</loc><lastmod>${g.reviewed}-01</lastmod><changefreq>monthly</changefreq><priority>0.88</priority></url>`);
  }
  for (const [code] of s.byCountry) {
    if (countryName.has(code)) {
      pushCountry(countrySlug(code), '0.80', '0.75');
    }
  }

  return xml(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`);
}
