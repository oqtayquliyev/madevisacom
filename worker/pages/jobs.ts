// The jobs board — MadeVisa's landing page ("/"), country presets (/jobs/in/<country>),
// and the dedicated Visa Sponsorship Corridor Hub (/jobs/visa-sponsorship).

import { ago, BRAND_EMBLEM, esc, fmt, icon, layout } from '../html';
import { newest, stats, type Env } from '../db';
import { countryName, countryOptions, jobList, newToday, visaJobList, visaRouteBriefs } from '../parts';
import { circleFlag, circleWorld } from '../../shared/flags';

type Preset = { visa?: boolean; country?: string };

const FEATURED_CORRIDORS = ['DE', 'NL', 'GB', 'IE', 'CA', 'US', 'FR', 'ES'];

export async function board(env: Env, url: URL, preset: Preset = {}): Promise<Response> {
  const p = url.searchParams;
  const country = (preset.country ?? p.get('country') ?? '').toUpperCase().slice(0, 2);
  const visa = preset.visa || p.get('visa') === '1';
  const remote = p.get('remote') === '1';
  const q = (p.get('q') ?? '').slice(0, 80);
  const days = p.get('days') ?? '';
  const salary = p.get('salary') === '1';
  const company = (p.get('company') ?? '').slice(0, 80);
  const isHome = url.pathname === '/';
  const isVisaHub = Boolean(preset.visa && !preset.country);

  const [s, rows] = await Promise.all([stats(env), newest(env, { country: country || undefined, visa, remote, limit: 50 })]);
  const cName = country ? countryName.get(country) ?? country : '';
  const heading =
    visa && cName
      ? `Jobs in ${cName} with visa sponsorship`
      : visa
        ? 'Sponsored roles paired with your exact visa route'
        : cName
          ? `Jobs in ${cName}`
          : 'Jobs abroad, straight from company careers pages';
  const needsJs = Boolean(q || days || salary || company);

  const opt = (v: string, label: string) => `<option value="${v}"${days === v ? ' selected' : ''}>${label}</option>`;
  const chk = (name: string, on: boolean, label: string) =>
    `<label><input type="checkbox" name="${name}" value="1"${on ? ' checked' : ''}><span>${label}</span></label>`;

  const filterForm = `<form class="search-big" id="filters" action="${esc(url.pathname)}" method="get" role="search">
  <label class="sr-only" for="f-q">Job title, skill, company or city</label>
  <span class="input-wrap search-wave"><span class="input-ico">${icon('search', 22)}</span><input id="f-q" type="search" name="q" value="${esc(q)}" placeholder="${isVisaHub ? 'Search sponsored role, skill, company or city' : 'Job title, skill, company or city'}" autocomplete="off"></span>
  <label class="sr-only" for="f-country">Country</label><select id="f-country" name="country" data-flag-select="1"${preset.country ? ' disabled' : ''}>${countryOptions(s.byCountry, country)}</select>
  <label class="sr-only" for="f-days">Posted</label><select id="f-days" name="days" data-compact-select="1">${opt('', `Any time (${s.windowDays}d)`)}${opt('1', 'Last 24h')}${opt('3', 'Last 3 days')}</select>
  <span class="search-checks">${isVisaHub ? '<input type="hidden" name="visa" value="1">' : chk('visa', visa, 'Visa sponsorship')}${chk('remote', remote, 'Remote')}${chk('salary', salary, 'Salary shown')}<span class="board-sync" id="board-sync" hidden><img class="mv-loader" src="${BRAND_EMBLEM}" width="18" height="18" alt="" referrerpolicy="no-referrer"><span>Syncing…</span></span></span>
  <input type="hidden" name="company" value="${esc(company)}">
</form>`;

  let searchBox: string;
  let results: string;

  if (isVisaHub) {
    const visaCounts = new Map(s.byCountry.map(([c, _n, v]) => [c, v]));
    const corridorBtns = [
      `<button type="button" class="corridor-btn${!country ? ' active' : ''}" data-corridor="">${circleWorld(22, 'All corridors')}<span class="cb-body"><b>All corridors</b><small>${fmt(s.visa)} sponsored</small></span></button>`,
      ...FEATURED_CORRIDORS.filter((code) => visaRouteBriefs[code]).map((code) => {
        const b = visaRouteBriefs[code];
        const vCount = visaCounts.get(code) ?? 0;
        return `<button type="button" class="corridor-btn${country === code ? ' active' : ''}" data-corridor="${code}">${circleFlag(code, 22, b.country)}<span class="cb-body"><b>${esc(b.country)}</b><small>${esc(b.visaName)}${vCount ? ` · ${fmt(vCount)}` : ''}</small></span></button>`;
      }),
    ].join('');

    searchBox = `<section class="page-hero visa-hero" id="board" data-country="${esc(country)}" data-visa="1" data-layout="visa-strip">
  <div class="page-hero-grid">
    <div class="page-hero-copy">
      <div class="hero-top-stat">${newToday(s.visa, 'live roles stating visa sponsorship')}</div>
      <h1 class="page-hero-h1">${esc(heading)}</h1>
      <p class="page-hero-lead">Every role below explicitly mentions visa sponsorship on the employer’s careers page — paired right beside the exact national work visa and path to permanent residence.${s.updated ? ` Updated ${esc(ago(s.updated))}.` : ''}</p>
      <div class="hero-meta-line">
        <span>Checked every 15 min</span><span aria-hidden="true">·</span>
        <span>${Object.keys(visaRouteBriefs).length} mapped visa routes</span><span aria-hidden="true">·</span>
        <a href="/destinations">Compare all country visas →</a>
      </div>
    </div>
    <div class="page-hero-visual">
      <img src="/assets/3d/hero_visa_jobs.jpg" alt="3D architectural glass passport monolith and globe corridor" width="960" height="540" referrerpolicy="no-referrer">
    </div>
  </div>
  <div class="visa-hero-controls">
    ${filterForm}
    ${company ? `<p class="small">Company: <b>${esc(company)}</b> · <a href="${esc(url.pathname)}">Clear filter</a></p>` : ''}
  </div>
  <div class="corridor-bar" role="group" aria-label="Filter by relocation corridor">${corridorBtns}</div>
</section>`;

    results = `<section class="box white results visa-results"><h2 class="box-h grey"><span>Visa-sponsored roles &amp; relocation routes<span id="board-count-wrap" hidden> · <b id="board-count"></b> match</span></span><span class="box-h-right"><span class="tag tag-new">NEW</span> = posted in the last 6 hours</span></h2>
<div class="box-b white" id="board-list" aria-live="polite">${needsJs ? '<noscript><p class="empty">Search and these filters need JavaScript. Showing the newest visa-sponsored jobs instead.</p></noscript>' : ''}${visaJobList(rows)}</div>
<script type="application/json" id="country-names">${JSON.stringify(Object.fromEntries(s.byCountry.map(([c]) => [c, countryName.get(c) ?? c]))).replace(/</g, '\\u003c')}</script>
<script type="application/json" id="visa-routes-data">${JSON.stringify(visaRouteBriefs).replace(/</g, '\\u003c')}</script>
<div class="pager" id="board-pager">Newest visa-sponsored roles first</div>
</section>`;
  } else {
    // Standard Jobs page (/ and /jobs/in/<country>) — preserved layout with +new24h cleanly ABOVE the title.
    searchBox = `<section class="box search-hero" id="board" data-country="${esc(country)}" data-visa="${visa ? 1 : 0}">
<div class="hero-top-stat">${newToday(s.new24h)}</div>
<h1 class="box-h"><span>${esc(heading)}</span></h1>
<div class="box-b">
<p class="hero-sub">Straight from companies’ own careers pages, checked every 15 minutes — often before these jobs reach LinkedIn or Indeed.${s.updated ? ` Updated ${esc(ago(s.updated))}.` : ''}</p>
${filterForm}
${company ? `<p class="small">Company: <b>${esc(company)}</b> · <a href="${esc(url.pathname)}">Clear filter</a></p>` : ''}
</div></section>`;

    results = `<section class="box white results"><h2 class="box-h grey"><span>Newest jobs first<span id="board-count-wrap" hidden> · <b id="board-count"></b> match your search</span></span><span class="box-h-right"><span class="tag tag-new">NEW</span> = posted in the last 6 hours</span></h2>
<div class="box-b white" id="board-list" aria-live="polite">${needsJs ? '<noscript><p class="empty">Search and these filters need JavaScript. Showing the newest jobs instead.</p></noscript>' : ''}${jobList(rows)}</div>
<script type="application/json" id="country-names">${JSON.stringify(Object.fromEntries(s.byCountry.map(([c]) => [c, countryName.get(c) ?? c]))).replace(/</g, '\\u003c')}</script>
<div class="pager" id="board-pager">Newest jobs first</div>
</section>`;
  }

  const path = url.pathname;
  return layout({
    title: isHome
      ? 'MadeVisa — Jobs abroad straight from company careers pages, updated every 15 minutes'
      : isVisaHub
        ? 'Visa Sponsorship Jobs & Relocation Routes — updated every 15 minutes | MadeVisa'
        : `${heading} — fresh jobs, updated every 15 minutes | MadeVisa`,
    description: `${isHome ? 'Jobs abroad' : heading} straight from company careers pages, checked every 15 minutes — ${fmt(s.new24h)} new in the last 24 hours, often before they reach LinkedIn or Indeed. Filter by visa sponsorship, country, remote work and salary.`,
    path: path + (path === '/' && country ? `?country=${country}` : ''),
    active: visa && !country ? '/jobs/visa-sponsorship' : '/',
    body: `${searchBox}<div class="board-wrap"><div class="board-main">${results}</div></div>`,
    scripts: ['/js/board.js'],
    noindex: Boolean(q || company || days || salary || remote),
    jsonLd: isHome
      ? [
          { '@context': 'https://schema.org', '@type': 'WebSite', name: 'MadeVisa', url: 'https://madevisa.com/', potentialAction: { '@type': 'SearchAction', target: 'https://madevisa.com/?q={q}', 'query-input': 'required name=q' } },
          { '@context': 'https://schema.org', '@type': 'Organization', name: 'MadeVisa', url: 'https://madevisa.com/', logo: 'https://madevisa.com/og-logo.png' },
        ]
      : [],
  });
}
