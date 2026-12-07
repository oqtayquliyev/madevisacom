// HTML building blocks for every page: high-contrast frosted-glass shell, 3D liquid-glass icons,
// multicolored loop logo + custom logotype, animated navigation, and mobile drawer.
// Styles: public/retro.css. Browser scripts: client/*.ts (built into public/js/).

export const SITE = 'https://madevisa.com';
import { BUILD } from './build-id';

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const fmt = (n: number | null | undefined) => (Number.isFinite(Number(n)) ? Number(n) : 0).toLocaleString('en-US');

export function ago(iso: string | number, now = Date.now()): string {
  const t = typeof iso === 'number' ? iso : Date.parse(iso);
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

// ---------------------------------------------------------------------------
// High-Contrast Crisp Vector Icons (inherits black in light mode / white in dark mode)
// ---------------------------------------------------------------------------

type IconName = 'jobs' | 'visa' | 'globe' | 'folder' | 'cv' | 'chart' | 'book' | 'info' | 'mail' | 'shield' | 'computer' | 'search' | 'warn' | 'error' | 'ok' | 'doc' | 'help' | 'remote';

const GLASS_DEFS = '';

const GLASS_ICONS: Record<IconName, string> = {
  jobs:
    '<path d="M8.5 7V5.2A2.2 2.2 0 0 1 10.7 3h2.6a2.2 2.2 0 0 1 2.2 2.2V7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '<rect x="3" y="7" width="18" height="13.5" rx="3.2" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M3 12.2c2.8 1.2 5.9 1.8 9 1.8s6.2-.6 9-1.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>' +
    '<rect x="10.4" y="12.2" width="3.2" height="2.4" rx="0.8" fill="currentColor"/>',
  visa:
    '<rect x="4.5" y="2.6" width="15" height="18.8" rx="3" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<circle cx="12" cy="10.2" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M8.8 10.2h6.4M12 6.8a4.8 4.8 0 0 1 0 6.8M12 6.8a4.8 4.8 0 0 0 0 6.8" fill="none" stroke="currentColor" stroke-width="1.3"/>' +
    '<path d="M8.6 16.8h6.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  globe:
    '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<ellipse cx="12" cy="12" rx="4.2" ry="9" fill="none" stroke="currentColor" stroke-width="1.7"/>' +
    '<path d="M3.5 9.2h17M3.5 14.8h17" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  folder:
    '<path d="M3 7.2A2.4 2.4 0 0 1 5.4 4.8h3.7c.7 0 1.4.3 1.8.9l.8 1.1h6.9A2.4 2.4 0 0 1 21 9.2v8.4a2.4 2.4 0 0 1-2.4 2.4H5.4A2.4 2.4 0 0 1 3 17.6V7.2Z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  cv:
    '<path d="M6.8 2.8h7.2L18.8 7.6v11.6a2 2 0 0 1-2 2H6.8a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2Z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M13.8 3v4a1 1 0 0 0 1 1h3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<circle cx="9.8" cy="10.8" r="1.8" fill="currentColor"/>' +
    '<path d="M7.8 15.6h8.4M7.8 18.2h5.6" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  chart:
    '<rect x="3.5" y="12.5" width="4" height="8" rx="1.4" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.9"/>' +
    '<rect x="10" y="8.2" width="4" height="12.3" rx="1.4" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.9"/>' +
    '<rect x="16.5" y="3.8" width="4" height="16.7" rx="1.4" fill="currentColor" fill-opacity="0.14" stroke="currentColor" stroke-width="1.9"/>',
  book:
    '<path d="M4.5 5.2A2.6 2.6 0 0 1 7.1 2.6h11.6a1.3 1.3 0 0 1 1.3 1.3v15.4a1.3 1.3 0 0 1-1.3 1.3H7.1a2.6 2.6 0 0 1-2.6-2.6V5.2Z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M4.5 17.8h15.2" stroke="currentColor" stroke-width="1.8"/>' +
    '<path d="M8.6 7.8h6.8M8.6 11.4h4.8" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  info:
    '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M12 11.2v5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>' +
    '<circle cx="12" cy="7.8" r="1.2" fill="currentColor"/>',
  mail:
    '<rect x="2.8" y="4.8" width="18.4" height="14.4" rx="3" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M4.4 7.2 12 12.8l7.6-5.6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  shield:
    '<path d="M12 2.6 4.4 5.8v5.6c0 5 3.2 8.2 7.6 9.8 4.4-1.6 7.6-4.8 7.6-9.8V5.8L12 2.6Z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M8.8 12.2 11 14.4 15.6 9.6" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  computer:
    '<rect x="3" y="4" width="18" height="12.2" rx="2.6" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M8.5 20.2h7M12 16.4v3.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  search:
    '<circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" stroke-width="2.2"/>' +
    '<path d="m16 16 4.6 4.6" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"/>',
  warn:
    '<path d="M10.4 3.8 2.8 17.6a1.9 1.9 0 0 0 1.6 2.8h15.2a1.9 1.9 0 0 0 1.6-2.8L13.6 3.8a1.9 1.9 0 0 0-3.2 0Z" fill="#d97706" fill-opacity="0.16" stroke="#d97706" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M12 9v4.6" stroke="#d97706" stroke-width="2.2" stroke-linecap="round"/>' +
    '<circle cx="12" cy="16.8" r="1.2" fill="#d97706"/>',
  error:
    '<circle cx="12" cy="12" r="9" fill="#dc2626" fill-opacity="0.14" stroke="#dc2626" stroke-width="2"/>' +
    '<path d="m9 9 6 6m0-6-6 6" stroke="#dc2626" stroke-width="2.2" stroke-linecap="round"/>',
  ok:
    '<circle cx="12" cy="12" r="9" fill="#059669" fill-opacity="0.15" stroke="#059669" stroke-width="2"/>' +
    '<path d="m8.4 12.2 2.4 2.4 4.8-5.2" fill="none" stroke="#059669" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  doc:
    '<path d="M6.6 2.8h7.4L18.8 7.6v11.6a2 2 0 0 1-2 2H6.6a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2Z" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>' +
    '<path d="M13.8 3v4a1 1 0 0 0 1 1h3.8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>' +
    '<path d="M8 12h8M8 15.6h5.6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  help:
    '<circle cx="12" cy="12" r="9" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M9.6 9.6a2.5 2.5 0 0 1 4.9.8c0 1.6-2.4 2-2.4 3.3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '<circle cx="12.1" cy="17" r="1.2" fill="currentColor"/>',
  remote:
    '<rect x="3.2" y="4.2" width="17.6" height="11.6" rx="2.6" fill="currentColor" fill-opacity="0.1" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M2 19.4h20" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
};

export function icon(name: IconName, size = 20, label = ''): string {
  return `<svg class="ico ico-glass" width="${size}" height="${size}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${GLASS_ICONS[name]}</svg>`;
}
export type { IconName };

/** Liquid-glass paper-plane / arrow inside glossy cobalt CTA buttons. */
export const arrowCircle = () =>
  `<span class="btn-arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></span>`;

// ---------------------------------------------------------------------------
// High-contrast frosted glass cards & dialog sections
// ---------------------------------------------------------------------------

type WinOpts = { icon?: IconName; cls?: string; id?: string; status?: string[]; toolbar?: string; inactive?: boolean; heading?: 'h1' | 'h2' | 'div' };

export function win(title: string, body: string, o: WinOpts = {}): string {
  const H = o.heading ?? 'h2';
  const tone = o.inactive ? ' grey' : '';
  const status = o.status?.length ? `<p class="box-foot">${o.status.join(' &nbsp;·&nbsp; ')}</p>` : '';
  return `<section class="box${tone} ${o.cls ?? ''}"${o.id ? ` id="${o.id}"` : ''}><${H} class="box-h"><span>${o.icon ? icon(o.icon, 22) : ''}${title}</span></${H}>
${o.toolbar ? `<div class="box-bar">${o.toolbar}</div>` : ''}<div class="box-b">${body}</div>${status}</section>`;
}

export function dialog(title: string, ico: IconName, text: string, buttons = '', cls = ''): string {
  return `<section class="box note ${cls}"><h2 class="box-h"><span>${title}</span></h2><div class="box-b"><div class="msg">${icon(ico, 24)}<div>${text}</div></div>${buttons ? `<div class="dialog-buttons">${buttons}</div>` : ''}</div></section>`;
}

export const button = (label: string, href: string, cls = '') => `<a class="btn ${cls}" href="${esc(href)}">${label}</a>`;

export function numbers(items: [value: number | string, label: string][]): string {
  return `<table class="numbers"><tr>${items
    .map(([v, l]) => `<td><b>${typeof v === 'number' ? fmt(v) : esc(v)}</b><span>${esc(l)}</span></td>`)
    .join('')}</tr></table>`;
}

// ---------------------------------------------------------------------------
// Page shell: Multicolored loop emblem + "madevisa" DM Sans logotype, animated icon nav,
// theme toggle, mobile hamburger drawer, aligned creative footer
// ---------------------------------------------------------------------------

export const NAV: { href: string; label: string; icon: IconName; short: string }[] = [
  { href: '/', label: 'Browse jobs abroad', icon: 'jobs', short: 'Jobs' },
  { href: '/jobs/visa-sponsorship', label: 'Jobs that state visa sponsorship', icon: 'visa', short: 'Visa jobs' },
  { href: '/destinations', label: 'Work visas by country', icon: 'globe', short: 'Work visas' },
  { href: '/cv-match', label: 'CV match', icon: 'cv', short: 'CV match' },
  { href: '/job-market', label: 'The job market, live', icon: 'chart', short: 'Job market' },
  { href: '/book', label: 'Free career guide book', icon: 'book', short: 'Book' },
];
const COMPANY_LINKS: { href: string; label: string }[] = [
  { href: '/about', label: 'About MadeVisa' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/ux-case-study', label: 'UX Case Study' },
  { href: '/editorial-policy', label: 'Editorial policy' },
  { href: '/contact', label: 'Contact' },
];
const LEGAL_LINKS: { href: string; label: string }[] = [
  { href: '/privacy', label: 'Privacy policy' },
  { href: '/terms', label: 'Terms of use' },
  { href: '/cookies', label: 'Cookies' },
  { href: '/disclaimer', label: 'Disclaimer' },
];
const FOOTER_COUNTRIES: { slug: string; name: string }[] = [
  { slug: 'germany', name: 'Germany' },
  { slug: 'united-kingdom', name: 'United Kingdom' },
  { slug: 'netherlands', name: 'Netherlands' },
  { slug: 'united-states', name: 'United States' },
  { slug: 'canada', name: 'Canada' },
  { slug: 'ireland', name: 'Ireland' },
  { slug: 'france', name: 'France' },
  { slug: 'spain', name: 'Spain' },
  { slug: 'sweden', name: 'Sweden' },
  { slug: 'australia', name: 'Australia' },
  { slug: 'singapore', name: 'Singapore' },
  { slug: 'japan', name: 'Japan' },
];

export type Page = {
  title: string;
  description: string;
  path: string;
  body: string;
  active?: string;
  noindex?: boolean;
  jsonLd?: unknown[];
  scripts?: string[];
  image?: string;
  status?: number;
};

export const BRAND_EMBLEM = '/assets/aistudio/Multicolored_Twisted_Loop_Emblem_1_ce7a51d1.png';

/** The book on Gumroad (free, pay what you want). ?wanted=true opens the checkout straight away. */
export const BOOK_URL = 'https://madevisa.gumroad.com/l/book?wanted=true';
export const BOOK_TITLE = 'How to Survive in the 2026–2027 Job Market';

const THEME_INIT = `<script>try{if(localStorage.getItem('mv:theme')==='dark')document.documentElement.dataset.theme='dark';}catch{}</script>`;

export function layout(p: Page): Response {
  const canonical = `${SITE}${p.path}`;
  const img = p.image ?? `${SITE}/og-logo.png`;
  const ld = (p.jsonLd ?? []).map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('');
  const nav = NAV.map(
    (n) => `<a class="nav-link${p.active === n.href ? ' on' : ''}" href="${n.href}"${p.active === n.href ? ' aria-current="page"' : ''}>${icon(n.icon, 23)}<span>${n.short}</span></a>`
  ).join('');
  const mobileNav = NAV.map(
    (n, i) => `<a class="drawer-link${p.active === n.href ? ' on' : ''}" href="${n.href}" style="--i:${i}"${p.active === n.href ? ' aria-current="page"' : ''}><span class="drawer-ico">${icon(n.icon, 23)}</span><span class="drawer-text"><b>${n.short}</b><small>${esc(n.label)}</small></span><span class="drawer-chev" aria-hidden="true">→</span></a>`
  ).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="${p.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1'}">
<meta property="og:type" content="website"><meta property="og:locale" content="en_US"><meta property="og:site_name" content="MadeVisa">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(img)}"><meta property="og:image:alt" content="${esc(p.title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(p.title)}"><meta name="twitter:description" content="${esc(p.description)}"><meta name="twitter:image" content="${esc(img)}">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico?v=${BUILD}" sizes="any">
<link rel="icon" href="/favicon.png?v=${BUILD}" type="image/png">
<link rel="shortcut icon" href="/favicon.png?v=${BUILD}" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${BUILD}">
<link rel="preload" as="style" href="/retro.min.css?v=${BUILD}">
<link rel="stylesheet" href="/retro.min.css?v=${BUILD}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Mono:wght@700&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Mono:wght@700&display=swap" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Space+Mono:wght@700&display=swap"></noscript>
${THEME_INIT}
${ld}
</head>
<body>
${GLASS_DEFS}
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="head-inner">
    <a class="logo" href="/" aria-label="madevisa home">
      <span class="logo-emblem"><img src="${BRAND_EMBLEM}" alt="" width="44" height="44" decoding="async" fetchpriority="high" referrerpolicy="no-referrer"></span>
      <span class="logo-word">madevisa</span>
    </a>
    <nav class="site-nav" aria-label="Main">${nav}</nav>
    <div class="head-actions">
      <button type="button" class="theme-btn" data-theme-toggle aria-label="Toggle dark mode" title="Toggle light or dark mode">
        <svg class="ico ico-moon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.35 14.9A8.5 8.5 0 0 1 9.1 3.65a.75.75 0 0 0-.96-.96A9.75 9.75 0 1 0 21.31 15.86a.75.75 0 0 0-.96-.96Z"/></svg>
        <svg class="ico ico-sun" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/></svg>
      </button>
      <button type="button" class="menu-btn" data-nav-toggle aria-label="Open menu" aria-expanded="false" aria-controls="mobile-drawer">
        <span class="ham" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
    </div>
  </div>
</header>
<div class="nav-backdrop" id="nav-backdrop" hidden></div>
<aside class="mobile-drawer" id="mobile-drawer" hidden aria-label="Mobile navigation">
  <div class="drawer-head">
    <span class="drawer-title">Menu</span>
    <button type="button" class="pop-x" data-nav-close aria-label="Close menu">×</button>
  </div>
  <nav class="drawer-nav" aria-label="Mobile">${mobileNav}</nav>
</aside>
<main id="main" class="page">${p.body}</main>
<footer class="site-foot">
  <div class="foot-inner">
    <div class="foot-grid">
      <div class="foot-brand-col">
        <a class="foot-logo" href="/" aria-label="madevisa home">
          <img src="${BRAND_EMBLEM}" alt="" width="40" height="40" loading="lazy" decoding="async" referrerpolicy="no-referrer">
          <span class="foot-word">madevisa</span>
        </a>
        <p class="foot-headline">Skip the recruiter maze.<br>Apply straight at the source.</p>
        <p class="foot-note">Listings come directly from employers’ own careers pages, checked every 15 minutes. MadeVisa does not issue visas, act as an immigration adviser, or guarantee a job or visa.</p>
      </div>
      <div class="foot-col">
        <h3 class="foot-col-h">Explore</h3>
        <ul class="foot-list">${NAV.map((n) => `<li><a href="${n.href}">${esc(n.short)}</a></li>`).join('')}</ul>
      </div>
      <div class="foot-col">
        <h3 class="foot-col-h">MadeVisa</h3>
        <ul class="foot-list">${COMPANY_LINKS.map((m) => `<li><a href="${m.href}">${esc(m.label)}</a></li>`).join('')}</ul>
      </div>
      <div class="foot-col">
        <h3 class="foot-col-h">Legal</h3>
        <ul class="foot-list">${LEGAL_LINKS.map((m) => `<li><a href="${m.href}">${esc(m.label)}</a></li>`).join('')}</ul>
      </div>
    </div>
    <div class="foot-countries" aria-label="Jobs by country">
      <span class="foot-countries-k">Jobs by country</span>
      <div class="foot-countries-list">${FOOTER_COUNTRIES.map((c) => `<a href="/jobs/in/${c.slug}">Jobs in ${esc(c.name)}</a>`).join('')}<a href="/destinations">All 21 countries →</a></div>
    </div>
    <div class="foot-bottom">
      <p class="foot-rights">© 2026 MadeVisa · Direct Careers Pages · Refreshed Every 15 min</p>
      <p class="foot-signoff">Pack light. Apply direct.</p>
    </div>
  </div>
</footer>
${p.path === '/book' ? '' : bookPopup()}
<script src="/js/ui.js?v=${BUILD}" defer></script>
${(p.scripts ?? []).map((s) => `<script src="${s}?v=${BUILD}" defer></script>`).join('')}
</body>
</html>`;
  return new Response(html, {
    status: p.status ?? 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': p.noindex ? 'no-store' : 'public, max-age=120' },
  });
}

/** Floating high-contrast frosted corner card offering the free book. */
function bookPopup(): string {
  return `<aside class="book-pop" id="book-pop" hidden aria-label="Free book">
<section class="box"><h2 class="box-h"><span>${icon('book', 18)} Free PDF book</span><button type="button" class="pop-x" aria-label="Close" data-pop-close>×</button></h2>
<div class="box-b"><a href="/book" class="pop-cover"><img src="/book-cover.webp" alt="" width="74" height="104" loading="lazy"></a><div>
<p class="pop-title">${esc(BOOK_TITLE)}</p>
<p class="small">How AI is changing 40+ industries — and how to adapt with remote work, freelancing and your own product.</p>
<a class="btn btn-primary btn-pop" href="${BOOK_URL}" target="_blank" rel="noopener" data-pop-done>Download free PDF</a>
<p class="tiny">Free on Gumroad. Pay what you want to support MadeVisa.</p>
</div></div></section></aside>`;
}
