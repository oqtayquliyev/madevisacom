// Country-specific SEO engine for MadeVisa:
// Generates rich, non-repetitive country job hubs (/jobs/in/<slug> and /jobs/in/<slug>/visa-sponsorship),
// editorial hiring & relocation articles, Google "People Also Ask" FAQs, internal cross-links,
// and complete Schema.org JSON-LD graphs (CollectionPage, ItemList, Article, FAQPage, HowTo, Dataset, BreadcrumbList).

import { esc, fmt, SITE } from './html';
import { countryName, countrySlug, guideByCode } from './parts';
import { visaGuides, ROUTE_KIND_LABEL, REQUIREMENT_LABEL, applicationStepsFor, type VisaGuide } from '../content/visa/index';
import type { ListRow } from './db';
import type { Stats } from '../shared/jobs';
import { jobPath } from '../shared/jobs';
import { circleFlag } from '../shared/flags';

export type CountrySeoInput = {
  code: string;
  visaOnly: boolean;
  stats: Stats;
  rows: ListRow[];
  path: string;
};

export const TOP_SEO_COUNTRIES = [
  'DE', 'GB', 'NL', 'US', 'CA', 'IE', 'FR', 'ES', 'SE', 'PT', 'AU', 'SG', 'JP', 'AE', 'AT', 'BE', 'DK', 'FI', 'IT', 'EE', 'CY',
];

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: it.name,
      item: `${SITE}${it.path}`,
    })),
  };
}

/** Optimal Google title & description tuned for "jobs in <Country>" and "visa sponsorship jobs in <Country>". */
export function countrySeoMeta(code: string, visaOnly: boolean, s: Stats): { title: string; description: string; h1: string } {
  const name = countryName.get(code) ?? code;
  const row = s.byCountry.find(([c]) => c === code);
  const total = row?.[1] ?? 0;
  const visa = row?.[2] ?? 0;
  const guide = guideByCode.get(code);
  const primaryVisa = guide?.routes.find((r) => r.kind === 'work' && r.leadsToPR)?.name ?? guide?.routes[0]?.name;
  const year = new Date().getUTCFullYear();

  if (visaOnly) {
    const title = primaryVisa
      ? `Visa Sponsorship Jobs in ${name} (${year}) — ${primaryVisa} | MadeVisa`
      : `Visa Sponsorship Jobs in ${name} (${year}) — Direct Apply | MadeVisa`;
    const description = `Browse ${visa ? fmt(visa) : 'live'} visa-sponsored jobs in ${name} straight from employer careers pages.${primaryVisa ? ` Includes ${primaryVisa} guide` : ''} Updated every 15 minutes with direct apply links.`;
    return {
      title: title.length > 68 ? `Visa Sponsorship Jobs in ${name} (${year}) | MadeVisa` : title,
      description: description.slice(0, 160),
      h1: `Visa sponsorship jobs in ${name}`,
    };
  }

  const title = total > 0
    ? `Jobs in ${name} (${year}) — ${fmt(total)} Direct Roles & Visa Sponsorship | MadeVisa`
    : `Jobs in ${name} (${year}) — Direct Employer Roles & Work Visas | MadeVisa`;
  const description = `Find ${total ? fmt(total) : 'fresh'} live jobs in ${name}${visa ? ` (${fmt(visa)} stating visa sponsorship)` : ''} straight from company careers pages.${primaryVisa ? ` Compare ${primaryVisa} requirements.` : ''} Checked every 15 min.`;
  return {
    title: title.length > 68 ? `Jobs in ${name} (${year}) — Direct Apply & Visas | MadeVisa` : title,
    description: description.slice(0, 160),
    h1: `Jobs in ${name}`,
  };
}

function buildCountryFaqs(code: string, name: string, visaOnly: boolean, total: number, visaCount: number, guide: VisaGuide | undefined, topCities: string[], topCompanies: string[]): { q: string; a: string }[] {
  const primary = guide?.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? guide?.routes[0];
  const prText = guide
    ? guide.prYears === null
      ? 'depends on the permit route'
      : guide.prYears === 0
        ? 'available immediately under select fast-track routes'
        : `typically around ${guide.prYears} years of qualifying legal residence`
    : 'depends on national immigration rules';
  const citText = guide
    ? guide.citizenshipYears === null
      ? 'varies by residence category'
      : `typically around ${guide.citizenshipYears} years`
    : 'varies by national law';

  const faqs: { q: string; a: string }[] = [
    {
      q: visaOnly
        ? `Which employers offer visa sponsorship jobs in ${name}?`
        : `How can foreigners find jobs in ${name} with direct employer applications?`,
      a: topCompanies.length
        ? `MadeVisa pulls listings directly from employer careers pages every 15 minutes. Employers currently hiring in ${name} include ${topCompanies.slice(0, 5).join(', ')}. Right now there are ${fmt(total)} active roles indexed in ${name}, including ${fmt(visaCount)} that explicitly state visa sponsorship in the job ad.`
        : `MadeVisa indexes live roles straight from company careers pages every 15 minutes, skipping recruiter reposts. You can filter ${name} jobs by visa sponsorship, remote availability, posted date, and salary disclosure, then apply directly on each employer's site.`,
    },
  ];

  if (guide && primary) {
    faqs.push({
      q: `What is the main work visa for working in ${name}?`,
      a: `The primary employment route in ${name} is the ${primary.name} (${ROUTE_KIND_LABEL[primary.kind] ?? primary.kind}, validity: ${primary.validity}${primary.fee ? `, official fee: ${primary.fee}` : ''}). ${primary.summary} ${guide.routes.length > 1 ? `Other official pathways include ${guide.routes.slice(1, 4).map((r) => r.name).join(', ')}.` : ''}`,
    });
    faqs.push({
      q: `How long does it take to get permanent residence and citizenship in ${name}?`,
      a: `Permanent residence in ${name} is ${prText} (${guide.prNote}). Citizenship is ${citText} (${guide.citizenshipNote}). Dual citizenship is ${guide.dualCitizenship === 'yes' ? 'generally permitted' : guide.dualCitizenship === 'limited' ? 'permitted only in limited cases' : 'generally not permitted'}.`,
    });
  } else {
    faqs.push({
      q: `Do jobs in ${name} on MadeVisa include visa sponsorship?`,
      a: `Every listing is checked for explicit sponsorship statements on the employer's careers page. Use the Visa sponsorship filter to view roles in ${name} where sponsorship is explicitly mentioned, or ask the hiring team early if the listing leaves visa policy unstated.`,
    });
  }

  faqs.push({
    q: `Which cities in ${name} have the most international job openings?`,
    a: topCities.length
      ? `Based on current live listings on MadeVisa, the most active hiring hubs in ${name} include ${topCities.slice(0, 6).join(', ')}, alongside remote and hybrid roles across the country.`
      : `Major commercial and technology hubs in ${name} publish the majority of English-friendly and international openings, alongside remote-first European and global employers hiring in the region.`,
  });

  if (guide) {
    faqs.push({
      q: `Do I need a work visa before moving to ${name}?`,
      a: guide.shortStay,
    });
  }

  return faqs;
}

/** Compact luminous infographic bar + editorial SEO guide + FAQs + internal country links for /jobs/in/<slug>. */
export function countrySeoBlocks(input: CountrySeoInput): {
  topBanner: string;
  editorialArticle: string;
  jsonLd: unknown[];
} {
  const { code, visaOnly, stats: s, rows, path } = input;
  const name = countryName.get(code) ?? code;
  const slug = countrySlug(code);
  const guide = guideByCode.get(code);
  const cRow = s.byCountry.find(([c]) => c === code);
  const total = cRow?.[1] ?? rows.length;
  const visaCount = cRow?.[2] ?? rows.filter((r) => r.visa === 'offered').length;
  const visaShare = total > 0 ? Math.round((visaCount / total) * 100) : 0;

  // Derive live top hiring companies & cities directly from fetched country rows (no extra D1 queries!)
  const cityCounts = new Map<string, number>();
  const coCounts = new Map<string, number>();
  let remoteRows = 0;
  for (const r of rows) {
    if (r.city && r.city.toLowerCase() !== name.toLowerCase()) {
      cityCounts.set(r.city, (cityCounts.get(r.city) ?? 0) + 1);
    }
    if (r.company) {
      coCounts.set(r.company, (coCounts.get(r.company) ?? 0) + 1);
    }
    if (r.remote || r.arrangement === 'remote') remoteRows++;
  }
  const topCities = [...cityCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 8);
  const topCompanies = [...coCounts.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c).slice(0, 8);
  const remotePct = rows.length ? Math.round((remoteRows / rows.length) * 100) : 0;

  const primary = guide?.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? guide?.routes[0];
  const prShort = guide
    ? guide.prYears === null ? 'Varies' : guide.prYears === 0 ? 'On arrival' : `~${guide.prYears} yrs`
    : 'Check guide';
  const citShort = guide
    ? guide.citizenshipYears === null ? 'Varies' : `~${guide.citizenshipYears} yrs`
    : 'Varies';

  // Compact top country switcher & visa route strip (high signal, zero bloat, above-the-fold friendly)
  const topBanner = `<div class="cseo-strip">
  <div class="cseo-id">
    ${circleFlag(code, 42, name)}
    <div>
      <div class="cseo-crumbs">
        <a href="/">All jobs</a><span aria-hidden="true">/</span>
        ${visaOnly ? `<a href="/jobs/in/${slug}">${esc(name)}</a><span aria-hidden="true">/</span><span>Visa sponsorship</span>` : `<span>${esc(name)}</span>`}
      </div>
      <p class="cseo-meta-line">
        <strong>${fmt(total)}</strong> live roles
        <span aria-hidden="true">·</span>
        <strong>${fmt(visaCount)}</strong> visa-sponsored${visaShare ? ` (${visaShare}%)` : ''}
        ${primary ? `<span aria-hidden="true">·</span><span>Primary permit: <strong>${esc(primary.name)}</strong></span>` : ''}
      </p>
    </div>
  </div>
  <div class="cseo-links">
    ${
      visaOnly
        ? `<a class="cseo-link" href="/jobs/in/${slug}">All jobs in ${esc(name)}</a>`
        : `<a class="cseo-link" href="/jobs/in/${slug}/visa-sponsorship">Visa sponsorship in ${esc(name)}${visaCount ? ` (${fmt(visaCount)})` : ''}</a>`
    }
    ${guide ? `<a class="cseo-link cseo-link-navy" href="/destinations/${guide.slug}">${esc(name)} work visa guide →</a>` : ''}
  </div>
</div>`;

  // Related destinations in the same region (for strong internal SEO link graph)
  const peerGuides = guide
    ? visaGuides.filter((g) => g.code !== code && g.region === guide.region).slice(0, 6)
    : visaGuides.slice(0, 6);
  const otherGuides = peerGuides.length >= 6
    ? peerGuides
    : [...peerGuides, ...visaGuides.filter((g) => g.code !== code && !peerGuides.some((p) => p.code === g.code))].slice(0, 6);

  const faqs = buildCountryFaqs(code, name, visaOnly, total, visaCount, guide, topCities, topCompanies);

  // Luminous infographic summary + authoritative SEO article (placed cleanly below live jobs so visitors get jobs first and Google indexes deep domain authority)
  const rGauge = 28;
  const cGauge = 2 * Math.PI * rGauge;
  const ringVal = Math.max(4, Math.min(100, visaOnly ? 100 : Math.max(visaShare, remotePct)));
  const ringLabel = visaOnly ? '100%' : visaShare > 0 ? `${visaShare}%` : `${remotePct}%`;
  const ringCaption = visaOnly ? 'Visa stated' : visaShare > 0 ? 'Visa stated' : 'Remote share';

  const editorialArticle = `<article class="cseo-article" aria-labelledby="cseo-guide-title">
  <div class="cseo-bento">
    <div class="viz-card viz-surface cseo-bento-main">
      <div class="cseo-bento-copy">
        <span class="viz-eyebrow-calm">${esc(guide?.region ?? 'International')} hiring brief · ${new Date().getUTCFullYear()}</span>
        <h2 id="cseo-guide-title" class="cseo-h2">Working &amp; getting hired in ${esc(name)}</h2>
        <p class="cseo-lead">${esc(guide?.blurb ?? `Live openings in ${name} collected directly from employers’ own careers pages every 15 minutes, with visa sponsorship and remote filters built in.`)}</p>
      </div>
      <div class="cseo-ring-wrap">
        <svg class="viz-crisp-ring" width="88" height="88" viewBox="0 0 88 88" aria-hidden="true">
          <circle class="vcr-track" cx="44" cy="44" r="${rGauge + 6}" fill="none" stroke-width="7"/>
          <circle class="vcr-val" cx="44" cy="44" r="${rGauge + 6}" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * (rGauge + 6)).toFixed(1)}" stroke-dashoffset="${(2 * Math.PI * (rGauge + 6) * (1 - ringVal / 100)).toFixed(1)}" transform="rotate(-90 44 44)"/>
          <text class="vcr-txt" x="44" y="50" text-anchor="middle">${ringLabel}</text>
        </svg>
        <span>${ringCaption}</span>
      </div>
    </div>
    ${
      guide
        ? `<div class="viz-card viz-navy cseo-bento-stats">
      <div class="cseo-stat-row"><span>Primary work permit</span><strong>${esc(primary?.name ?? 'Work permit')}</strong></div>
      <div class="cseo-stat-row"><span>Permanent residence</span><strong>${esc(prShort)}</strong></div>
      <div class="cseo-stat-row"><span>Citizenship timeline</span><strong>${esc(citShort)}</strong></div>
      <div class="cseo-stat-row"><span>Currency &amp; language</span><strong>${esc(guide.currency)} · ${esc(guide.languages)}</strong></div>
    </div>`
        : ''
    }
  </div>

  <div class="cseo-prose-grid">
    <section class="cseo-sec">
      <h3>How to land a job in ${esc(name)} directly</h3>
      <p>Applying straight on an employer’s own careers portal in ${esc(name)} puts your application ahead of third-party aggregators and recruiting agencies. MadeVisa monitors direct ATS feeds every 15 minutes so you can spot freshly posted roles within hours — especially important for international candidates who need sponsorship lead time.</p>
      ${
        topCities.length
          ? `<div class="cseo-chip-block">
        <span class="cseo-chip-k">Active hiring hubs in ${esc(name)}</span>
        <div class="cseo-chips">${topCities.map((city) => `<a class="cseo-chip" href="/jobs/in/${slug}?q=${encodeURIComponent(city)}">${esc(city)}</a>`).join('')}</div>
      </div>`
          : ''
      }
      ${
        topCompanies.length
          ? `<div class="cseo-chip-block">
        <span class="cseo-chip-k">Employers hiring in ${esc(name)} right now</span>
        <div class="cseo-chips">${topCompanies.map((co) => `<a class="cseo-chip" href="/?company=${encodeURIComponent(co)}">${esc(co)}</a>`).join('')}</div>
      </div>`
          : ''
      }
    </section>

    <section class="cseo-sec">
      <h3>${guide ? `Work visas &amp; relocation routes for ${esc(name)}` : `Visa sponsorship tips for ${esc(name)}`}</h3>
      ${
        guide
          ? `<p>${esc(guide.shortStay)}</p>
          <ul class="cseo-route-list">
            ${guide.routes
              .slice(0, 4)
              .map(
                (r) => `<li>
              <div><strong>${esc(r.name)}</strong><span>${esc(r.validity)}${r.fee ? ` · ${esc(r.fee)}` : ''}${r.leadsToPR ? ' · Path to PR' : ''}</span></div>
              <p>${esc(r.summary)}</p>
              ${r.requires.length ? `<small>Requires: ${esc(r.requires.slice(0, 3).map((q) => REQUIREMENT_LABEL[q] ?? q).join(', '))}</small>` : ''}
            </li>`
              )
              .join('')}
          </ul>
          <a class="cseo-guide-cta" href="/destinations/${guide.slug}">Read complete ${esc(name)} visa guide (${guide.routes.length} routes &amp; official portals) →</a>`
          : `<p>When applying from abroad for roles in ${esc(name)}, prioritize listings that explicitly state visa sponsorship or international relocation support. Keep an English CV tailored to measurable outcomes, verify diploma recognition early, and confirm whether your target role meets national salary thresholds.</p>
          <a class="cseo-guide-cta" href="/destinations">Compare 21 official country work visa guides →</a>`
      }
    </section>
  </div>

  <section class="cseo-faq" aria-labelledby="cseo-faq-h">
    <h3 id="cseo-faq-h">Frequently asked questions about working in ${esc(name)}</h3>
    <div class="cseo-faq-list">
      ${faqs
        .map(
          (f, i) => `<details class="cseo-faq-item"${i === 0 ? ' open' : ''}>
        <summary>${esc(f.q)}</summary>
        <p>${esc(f.a)}</p>
      </details>`
        )
        .join('')}
    </div>
  </section>

  <nav class="cseo-peers" aria-label="Explore jobs in nearby countries">
    <span class="cseo-peers-k">Explore jobs in other popular destinations</span>
    <div class="cseo-peers-grid">
      ${otherGuides
        .map((pg) => {
          const pCount = s.byCountry.find(([c]) => c === pg.code)?.[1] ?? 0;
          return `<a class="cseo-peer-card" href="/jobs/in/${countrySlug(pg.code)}">
            ${circleFlag(pg.code, 26, pg.name)}
            <span><b>Jobs in ${esc(pg.name)}</b><small>${pCount ? `${fmt(pCount)} live roles` : `${pg.routes.length} visa routes`}</small></span>
          </a>`;
        })
        .join('')}
    </div>
  </nav>
</article>`;

  const crumbs = [
    { name: 'Jobs abroad', path: '/' },
    { name: `Jobs in ${name}`, path: `/jobs/in/${slug}` },
    ...(visaOnly ? [{ name: 'Visa sponsorship', path: `/jobs/in/${slug}/visa-sponsorship` }] : []),
  ];

  const meta = countrySeoMeta(code, visaOnly, s);
  const jsonLd: unknown[] = [
    breadcrumbLd(crumbs),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: meta.h1,
      description: meta.description,
      url: `${SITE}${path}`,
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: rows.length,
        itemListElement: rows.slice(0, 20).map((j, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: `${SITE}${jobPath(j)}`,
          name: `${j.title} at ${j.company}`,
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `Working and finding ${visaOnly ? 'visa sponsorship ' : ''}jobs in ${name}`,
      description: meta.description,
      dateModified: s.updated || new Date().toISOString(),
      author: { '@type': 'Organization', name: 'MadeVisa', url: SITE },
      publisher: { '@type': 'Organization', name: 'MadeVisa', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/og-logo.png` } },
      mainEntityOfPage: `${SITE}${path}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];

  return { topBanner, editorialArticle, jsonLd };
}

/** Rich HowTo + FAQPage + Article + BreadcrumbList JSON-LD for /destinations/:slug. */
export function destinationSeoJsonLd(g: VisaGuide): unknown[] {
  const steps = applicationStepsFor(g);
  const primary = g.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? g.routes[0];
  const faqs = [
    {
      q: `What work visas are available in ${g.name}?`,
      a: `${g.name} offers ${g.routes.length} main pathways including ${g.routes.map((r) => r.name).join(', ')}.`,
    },
    {
      q: `How many years until permanent residence in ${g.name}?`,
      a: g.prYears === null ? g.prNote : `Typically ~${g.prYears} years. ${g.prNote}`,
    },
    {
      q: `Does ${g.name} allow dual citizenship?`,
      a: `${g.dualCitizenship === 'yes' ? 'Yes, dual citizenship is generally allowed.' : g.dualCitizenship === 'limited' ? 'Dual citizenship is allowed only in limited circumstances.' : 'Dual citizenship is generally not permitted.'} Citizenship timeline: ${g.citizenshipYears === null ? g.citizenshipNote : `~${g.citizenshipYears} years (${g.citizenshipNote})`}.`,
    },
  ];

  return [
    breadcrumbLd([
      { name: 'Home', path: '/' },
      { name: 'Work visas', path: '/destinations' },
      { name: g.name, path: `/destinations/${g.slug}` },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `Working in ${g.name}: work visas, fees & path to PR`,
      description: g.blurb,
      dateModified: `${g.reviewed}-01`,
      author: { '@type': 'Organization', name: 'MadeVisa', url: SITE },
      publisher: { '@type': 'Organization', name: 'MadeVisa', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/og-logo.png` } },
      mainEntityOfPage: `${SITE}/destinations/${g.slug}`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: `How to apply for a ${primary?.name ?? 'work visa'} in ${g.name}`,
      description: g.shortStay,
      step: steps.map((st, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: st.title,
        text: st.detail,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    },
  ];
}

/** Dataset + BreadcrumbList JSON-LD for /job-market. */
export function marketSeoJsonLd(s: Stats): unknown[] {
  return [
    breadcrumbLd([
      { name: 'Home', path: '/' },
      { name: 'Job market', path: '/job-market' },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'Dataset',
      name: 'MadeVisa Global International Job Market & Visa Sponsorship Index',
      description: `Live hiring telemetry across ${s.byCountry.length} countries and ${fmt(s.companies)} employers, tracking ${fmt(s.total)} active roles and ${fmt(s.visa)} visa-sponsored openings.`,
      url: `${SITE}/job-market`,
      creator: { '@type': 'Organization', name: 'MadeVisa', url: SITE },
      dateModified: s.updated || new Date().toISOString(),
      temporalCoverage: `P${s.windowDays}D`,
    },
  ];
}
