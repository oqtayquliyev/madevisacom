import { dialog, esc, fmt, icon, layout } from '../html';
import { stats, type Env } from '../db';
import { visaGuides, visaGuideBySlug, applicationStepsFor, documentsFor, REQUIREMENT_LABEL, ROUTE_KIND_LABEL } from '../../content/visa/index';
import { countrySlug } from '../parts';
import { circleFlag } from '../../shared/flags';
import { slugify } from '../../shared/jobs';

export async function destinations(env: Env): Promise<Response> {
  const s = await stats(env);
  const count = new Map(s.byCountry.map(([c, n, v]) => [c, [n, v]]));
  const regions = new Map<string, typeof visaGuides>();
  for (const g of visaGuides) (regions.get(g.region) ?? regions.set(g.region, []).get(g.region)!).push(g);

  const totalRoutes = visaGuides.reduce((acc, g) => acc + g.routes.length, 0);
  const regionNav = [...regions.entries()]
    .map(([region, list]) => `<a class="region-jump" href="#region-${slugify(region)}"><span>${esc(region)}</span><b>${list.length}</b></a>`)
    .join('');

  const sections = [...regions.entries()]
    .map(([region, list]) => {
      const cards = list
        .map((g, idx) => {
          const [n, v] = count.get(g.code) ?? [0, 0];
          const primary = g.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? g.routes[0];
          const prLabel = g.prYears === null ? 'PR varies' : g.prYears === 0 ? 'PR on arrival' : `PR ~${g.prYears} yrs`;
          const citLabel = g.citizenshipYears === null ? '' : ` · Citizenship ~${g.citizenshipYears} yrs`;
          return `<a class="dest-card tone-${idx % 6}" href="/destinations/${g.slug}">
  <div class="dest-card-top">
    <div class="dest-card-id">
      ${circleFlag(g.code, 42, g.name)}
      <div>
        <h3 class="dest-card-name">${esc(g.name)}</h3>
        <span class="dest-card-sub">${g.routes.length} routes · ${esc(prLabel)}${esc(citLabel)}</span>
      </div>
    </div>
    <div class="dest-card-counts">
      <strong class="dest-job-n">${fmt(n)}</strong>
      <span>live jobs${v ? ` · ${fmt(v)} visa` : ''}</span>
    </div>
  </div>
  <div class="dest-card-route">
    <span class="dest-k">Primary work route</span>
    <strong class="dest-v">${esc(primary?.name ?? 'Work permit')}</strong>
  </div>
  <div class="dest-card-foot">
    <span>${g.schengen ? 'Schengen area' : esc(g.region)}${g.dualCitizenship === 'yes' ? ' · Dual citizenship allowed' : ''}</span>
    <span class="dest-go">Open guide →</span>
  </div>
</a>`;
        })
        .join('');

      return `<section class="dest-region" id="region-${slugify(region)}">
  <div class="dest-region-head">
    <h2 class="dest-region-h">${esc(region)}</h2>
    <span class="dest-region-n">${list.length} ${list.length === 1 ? 'country' : 'countries'}</span>
  </div>
  <div class="dest-grid">${cards}</div>
</section>`;
    })
    .join('');

  const hero = `<section class="page-hero dest-hub-hero">
  <div class="page-hero-grid">
    <div class="page-hero-copy">
      <div class="hero-kicker-line">
        <span>${visaGuides.length} countries</span><span aria-hidden="true">·</span>
        <span>${totalRoutes} official visa routes</span><span aria-hidden="true">·</span>
        <span>${fmt(s.visa)} live sponsored roles</span>
      </div>
      <h1 class="page-hero-h1">Work visas &amp; relocation routes by country</h1>
      <p class="page-hero-lead">Plain-English guides checked against government immigration portals: exact work permits, salary and employer requirements, time to permanent residence, and direct official links.</p>
      <nav class="region-jump-bar" aria-label="Jump to region">${regionNav}</nav>
    </div>
    <div class="page-hero-visual">
      <img src="/assets/3d/hero_work_visas.jpg" alt="3D ceramic globe with brushed aluminum orbital rings and glass destination markers" width="960" height="540" referrerpolicy="no-referrer">
    </div>
  </div>
</section>`;

  return layout({
    title: 'Work visas by country — routes, requirements and official links | MadeVisa',
    description: `Work visa and residence routes for ${visaGuides.length} countries — Germany, the Netherlands, the UK, Canada, the US and more: requirements, fees, time to permanent residence and official sources.`,
    path: '/destinations',
    active: '/destinations',
    body: `${hero}<div class="dest-hub-body">${sections}</div>`,
  });
}

export async function destination(env: Env, slug: string): Promise<Response | null> {
  const g = visaGuideBySlug.get(slug);
  if (!g) return null;
  const s = await stats(env);
  const c = s.byCountry.find((x) => x[0] === g.code);
  const totalJobs = c?.[1] ?? 0;
  const visaJobs = c?.[2] ?? 0;
  const prText = g.prYears === null ? 'No fixed period' : g.prYears === 0 ? 'On arrival (select)' : `~${g.prYears} years`;
  const citText = g.citizenshipYears === null ? 'No fixed period' : `~${g.citizenshipYears} years`;
  const dualText = g.dualCitizenship === 'yes' ? 'Allowed' : g.dualCitizenship === 'limited' ? 'Limited' : 'Not allowed';

  const crumbs = `<nav class="job-crumbs" aria-label="Breadcrumb">
  <a href="/destinations">← All work visa guides</a>
  <span aria-hidden="true">/</span>
  <span>${esc(g.region)}</span>
  <span aria-hidden="true">/</span>
  <span>${esc(g.name)}</span>
</nav>`;

  const detailHero = `<section class="dest-detail-hero">
  <div class="ddh-top">
    <div class="ddh-id">
      ${circleFlag(g.code, 60, g.name)}
      <div>
        <span class="ddh-kicker">${esc(g.region)} · Checked ${esc(g.reviewed)}</span>
        <h1 class="page-hero-h1 ddh-title">Working in ${esc(g.name)}: visas &amp; routes</h1>
        <p class="page-hero-lead">${esc(g.blurb)}</p>
      </div>
    </div>
    <div class="ddh-actions">
      <a class="jc-pill-btn ddh-cta" href="/jobs/in/${countrySlug(g.code)}">See ${fmt(totalJobs)} live jobs</a>
      ${visaJobs ? `<a class="btn" href="/jobs/in/${countrySlug(g.code)}?visa=1">${fmt(visaJobs)} visa-sponsored</a>` : ''}
    </div>
  </div>
  <div class="kpi-strip ddh-kpis">
    <div class="kpi-card"><span class="kpi-label">Permanent residence</span><strong class="kpi-num">${esc(prText)}</strong><span class="kpi-sub">${esc(g.prNote)}</span></div>
    <div class="kpi-card"><span class="kpi-label">Citizenship</span><strong class="kpi-num">${esc(citText)}</strong><span class="kpi-sub">${esc(g.citizenshipNote)}</span></div>
    <div class="kpi-card"><span class="kpi-label">Dual citizenship</span><strong class="kpi-num">${esc(dualText)}</strong><span class="kpi-sub">Languages: ${esc(g.languages)}</span></div>
    <div class="kpi-card"><span class="kpi-label">Region &amp; Currency</span><strong class="kpi-num">${esc(g.currency)}</strong><span class="kpi-sub">Schengen: ${g.schengen ? 'Yes' : 'No'} · EU free movement: ${g.freeMovement ? 'Yes' : 'No'}</span></div>
  </div>
</section>`;

  const routes = g.routes
    .map((r, i) => {
      const num = String(i + 1).padStart(2, '0');
      return `<article class="route-card">
  <div class="rc-head">
    <div class="rc-title-wrap">
      <span class="rc-num">${num}</span>
      <div>
        <h3 class="rc-title">${esc(r.name)}</h3>
        <span class="rc-meta">${esc(ROUTE_KIND_LABEL[r.kind] ?? r.kind)}${r.leadsToPR ? ' · Leads to permanent residence' : ''}</span>
      </div>
    </div>
    <div class="rc-facts">
      <div class="rc-fact"><span>Valid for</span><b>${esc(r.validity)}</b></div>
      ${r.fee ? `<div class="rc-fact"><span>Official fee</span><b>${esc(r.fee)}</b></div>` : ''}
    </div>
  </div>
  <p class="rc-summary">${esc(r.summary)}</p>
  ${r.requires.length ? `<div class="rc-reqs"><span class="rc-k">What it asks for</span><ul class="checks">${r.requires.map((q) => `<li>${esc(REQUIREMENT_LABEL[q] ?? q)}</li>`).join('')}</ul></div>` : ''}
  ${r.note ? `<p class="small">${esc(r.note)}</p>` : ''}
  ${r.employer ? `<details class="rc-emp"><summary>What the employer has to do</summary><ol>${r.employer.steps.map((st) => `<li>${esc(st.text)}${st.effort ? ` <span class="small">(${esc(st.effort)})</span>` : ''}</li>`).join('')}</ol><p class="small">${esc(r.employer.timeline)}</p>${r.employer.employerCosts ? `<p class="small">${esc(r.employer.employerCosts)}</p>` : ''}</details>` : ''}
  <div class="rc-foot">
    <a class="rc-portal-link" href="${esc(r.url)}" target="_blank" rel="noopener">Official government portal ↗</a>
  </div>
</article>`;
    })
    .join('');

  const steps = `<ol class="steps">${applicationStepsFor(g).map((st) => `<li><b>${esc(st.title)}</b><br>${esc(st.detail)}</li>`).join('')}</ol>`;
  const docs = `<ul class="checks">${documentsFor(g).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`;
  const links = `<ul class="tree">${g.officialLinks.map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a></li>`).join('')}</ul>`;

  const body = `${crumbs}${detailHero}
<section class="dest-section">
  <div class="dest-note-box">
    <h2 class="sec-h">${icon('info')} When do you need a visa?</h2>
    <p>${esc(g.shortStay)}</p>
  </div>
</section>
<section class="dest-section">
  <div class="dest-region-head">
    <h2 class="dest-region-h">Work &amp; residence routes</h2>
    <span class="dest-region-n">${g.routes.length} routes</span>
  </div>
  <div class="route-grid">${routes}</div>
</section>
<section class="dest-two-col">
  <div class="dest-panel"><h2 class="sec-h">${icon('doc')} How to apply</h2>${steps}</div>
  <div class="dest-panel"><h2 class="sec-h">${icon('folder')} Documents you’ll usually need</h2>${docs}<h2 class="sec-h">${icon('globe')} Official sources</h2>${links}</div>
</section>
<div class="dest-disclaimer">${dialog('Rules change', 'warn', `<p>This guide is general information checked against official portals on ${esc(g.reviewed)}. Always confirm current salary thresholds and fees on the official site or with a licensed adviser before applying.</p>`)}</div>`;

  return layout({
    title: `${g.name} work visa — routes, requirements and time to PR | MadeVisa`,
    description: `How to work in ${g.name}: ${g.routes.map((r) => r.name).slice(0, 4).join(', ')}. Requirements, fees, documents, time to permanent residence and official links.`,
    path: `/destinations/${g.slug}`,
    active: '/destinations',
    body,
    jsonLd: [{ '@context': 'https://schema.org', '@type': 'Article', headline: `Working in ${g.name}: visas and routes`, dateModified: `${g.reviewed}-01`, author: { '@type': 'Organization', name: 'MadeVisa' } }],
  });
}
