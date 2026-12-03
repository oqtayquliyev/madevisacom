import { esc, fmt, layout } from '../html';
import { stats, type Env } from '../db';
import { visaGuides, visaGuideBySlug, applicationStepsFor, documentsFor, REQUIREMENT_LABEL, ROUTE_KIND_LABEL } from '../../content/visa/index';
import { countrySlug } from '../parts';
import { breadcrumbLd, destinationSeoJsonLd } from '../seo';
import { circleFlag } from '../../shared/flags';
import { slugify } from '../../shared/jobs';

function mobilityDualRing(dualPct: number, fastPrPct: number): string {
  const r1 = 46;
  const r2 = 33;
  const c1 = 2 * Math.PI * r1;
  const c2 = 2 * Math.PI * r2;
  const o1 = c1 * (1 - Math.max(6, Math.min(100, dualPct)) / 100);
  const o2 = c2 * (1 - Math.max(6, Math.min(100, fastPrPct)) / 100);
  return `<svg class="viz-dual-ring" width="122" height="122" viewBox="0 0 122 122" aria-hidden="true">
    <defs>
      <linearGradient id="mobOuterG" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#7df9e4"/>
      </linearGradient>
      <linearGradient id="mobInnerG" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#bfdbfe"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <circle cx="61" cy="61" r="${r1}" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="8.5"/>
    <circle cx="61" cy="61" r="${r1}" fill="none" stroke="url(#mobOuterG)" stroke-width="8.5" stroke-linecap="round" stroke-dasharray="${c1.toFixed(1)}" stroke-dashoffset="${o1.toFixed(1)}" transform="rotate(-90 61 61)"/>
    <circle cx="61" cy="61" r="${r2}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="6.5"/>
    <circle cx="61" cy="61" r="${r2}" fill="none" stroke="url(#mobInnerG)" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="${c2.toFixed(1)}" stroke-dashoffset="${o2.toFixed(1)}" transform="rotate(-90 61 61)"/>
    <text x="61" y="66" text-anchor="middle" fill="#ffffff" font-size="19" font-weight="800" font-family="Plus Jakarta Sans, sans-serif">${dualPct}%</text>
  </svg>`;
}

export async function destinations(env: Env): Promise<Response> {
  const s = await stats(env);
  const count = new Map(s.byCountry.map(([c, n, v]) => [c, [n, v]]));
  const totalRoutes = visaGuides.reduce((acc, g) => acc + g.routes.length, 0);
  const regionList = [...new Set(visaGuides.map((g) => g.region))];

  const enriched = visaGuides.map((g, idx) => {
    const [jobs, visaJobs] = count.get(g.code) ?? [0, 0];
    const primary = g.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? g.routes[0];
    const prYearsNum = g.prYears === null ? 99 : g.prYears;
    const citYearsNum = g.citizenshipYears === null ? 99 : g.citizenshipYears;
    const prLabel = g.prYears === null ? 'Varies' : g.prYears === 0 ? 'On arrival' : `~${g.prYears} yrs`;
    const citLabel = g.citizenshipYears === null ? 'Varies' : `~${g.citizenshipYears} yrs`;
    const dualLabel = g.dualCitizenship === 'yes' ? 'Allowed' : g.dualCitizenship === 'limited' ? 'Limited' : 'No';
    const routeNames = g.routes.map((r) => r.name).join(' ');
    return { g, idx, jobs, visaJobs, primary, prYearsNum, citYearsNum, prLabel, citLabel, dualLabel, routeNames };
  });

  const sortedByJobs = [...enriched].sort((a, b) => b.jobs - a.jobs || a.g.name.localeCompare(b.g.name));
  const timelineRows = [...enriched]
    .filter((x) => x.g.prYears !== null || x.g.citizenshipYears !== null)
    .sort((a, b) => a.prYearsNum - b.prYearsNum || a.citYearsNum - b.citYearsNum)
    .slice(0, 10);

  const maxAxisYears = 10;
  const pctPos = (yrs: number) => Math.max(0, Math.min(100, (Math.min(yrs, maxAxisYears) / maxAxisYears) * 100));

  const fastestPr = [...enriched].filter((x) => x.g.prYears !== null).sort((a, b) => a.prYearsNum - b.prYearsNum)[0];
  const dualCount = enriched.filter((x) => x.g.dualCitizenship === 'yes').length;
  const fastPrCount = enriched.filter((x) => x.prYearsNum <= 3).length;
  const dualPct = Math.round((dualCount / Math.max(1, visaGuides.length)) * 100);
  const fastPrPct = Math.round((fastPrCount / Math.max(1, visaGuides.length)) * 100);

  const header = `<header class="wv-head">
  <div class="wv-head-copy">
    <h1 class="mkt-h1">Work visas &amp; relocation routes</h1>
    <p class="mkt-lead">Official work permits, permanent residence timelines, and live employer demand across ${visaGuides.length} countries — checked directly against government portals.</p>
  </div>
  <div class="mkt-head-actions">
    <a class="mkt-btn-solid" href="/jobs/visa-sponsorship">Browse ${fmt(s.visa)} visa-sponsored roles →</a>
  </div>
</header>`;

  // Single cohesive luminous bento: Midnight Navy Timeline Comparator (left) + Cyan-Cobalt Mobility Snapshot (right)
  const heroViz = `<section class="wv-viz-bento">
  <section class="viz-card viz-navy wv-timeline-panel" data-wv-timeline>
    <div class="wv-tl-top">
      <div>
        <span class="viz-eyebrow-dark">Residency comparator · 0 to 10+ years</span>
        <h2 class="viz-navy-title">Time to permanent residence &amp; citizenship</h2>
      </div>
      <div class="wv-tl-controls">
        <div class="viz-mini-leg">
          <span><i class="vl-dot vl-aqua"></i>PR</span>
          <span><i class="vl-dot vl-cobalt"></i>Citizenship</span>
        </div>
        <div class="mkt-seg mkt-seg-dark" role="group" aria-label="Sort timeline">
          <button type="button" class="mkt-seg-btn active" data-tl-sort="pr">Fastest PR</button>
          <button type="button" class="mkt-seg-btn" data-tl-sort="cit">Citizenship</button>
          <button type="button" class="mkt-seg-btn" data-tl-sort="jobs">Most jobs</button>
        </div>
      </div>
    </div>
    <div class="wv-tl-axis" aria-hidden="true">
      <span>Destination</span>
      <div class="wv-tl-ticks"><span>0y</span><span>2y</span><span>4y</span><span>6y</span><span>8y</span><span>10y+</span></div>
      <span class="wv-tl-rhead">Milestones</span>
    </div>
    <ul class="wv-tl-list" data-tl-list>
      ${timelineRows
        .map((x) => {
          const hasPr = x.g.prYears !== null;
          const hasCit = x.g.citizenshipYears !== null;
          const prP = hasPr ? pctPos(x.g.prYears!) : 0;
          const citP = hasCit ? pctPos(x.g.citizenshipYears!) : prP;
          const barLeft = hasPr && hasCit ? Math.min(prP, citP) : 0;
          const barWidth = hasPr && hasCit ? Math.max(2, Math.abs(citP - prP)) : hasPr ? prP : citP;
          return `<li class="wv-tl-row" data-pr="${x.prYearsNum}" data-cit="${x.citYearsNum}" data-jobs="${x.jobs}">
            <a class="wv-tl-link" href="/destinations/${x.g.slug}">
              <span class="wv-tl-country">${circleFlag(x.g.code, 24, x.g.name)}<strong>${esc(x.g.name)}</strong></span>
              <span class="wv-tl-track" aria-hidden="true">
                <span class="wv-tl-grid"><i></i><i></i><i></i><i></i><i></i></span>
                <span class="wv-tl-span" style="left:${barLeft.toFixed(1)}%;width:${barWidth.toFixed(1)}%"></span>
                ${hasPr ? `<span class="wv-tl-node wv-tl-node-pr" style="left:${prP.toFixed(1)}%"></span>` : ''}
                ${hasCit ? `<span class="wv-tl-node wv-tl-node-cit" style="left:${citP.toFixed(1)}%"></span>` : ''}
              </span>
              <span class="wv-tl-meta">
                <b class="wv-tl-pr-t">${esc(x.prLabel)}</b>
                <span class="wv-tl-cit-t">Cit ${esc(x.citLabel)}</span>
              </span>
            </a>
          </li>`;
        })
        .join('')}
    </ul>
  </section>

  <aside class="viz-card viz-hero-grad wv-mob-card">
    <span class="viz-eyebrow">Global mobility index</span>
    <div class="wv-mob-ring-row">
      ${mobilityDualRing(dualPct, fastPrPct)}
      <div>
        <div class="wv-mob-big">${visaGuides.length}</div>
        <div class="wv-mob-sub">verified country guides · ${totalRoutes} official routes</div>
      </div>
    </div>
    <div class="wv-mob-stats">
      <div class="wv-mob-stat">
        <span>Dual citizenship allowed</span>
        <strong>${dualCount} of ${visaGuides.length} <em>${dualPct}%</em></strong>
      </div>
      <div class="wv-mob-stat">
        <span>Fast PR (≤ 3 years)</span>
        <strong>${fastPrCount} countries <em>${fastPrPct}%</em></strong>
      </div>
      ${
        fastestPr
          ? `<div class="wv-mob-stat">
        <span>Fastest PR route</span>
        <strong>${esc(fastestPr.g.name)} · ${esc(fastestPr.prLabel)}</strong>
      </div>`
          : ''
      }
    </div>
  </aside>
</section>`;

  const explorerToolbar = `<section class="wv-explorer" data-wv-explorer>
  <div class="wv-toolbar viz-card viz-glass">
    <div class="wv-toolbar-top">
      <div class="mkt-search-box wv-search-box">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
        <input type="search" placeholder="Search country or visa (e.g. Germany, Blue Card, Skilled Worker)…" aria-label="Search countries and work visas" data-wv-search>
      </div>
      <div class="mkt-seg" role="group" aria-label="Sort destinations">
        <button type="button" class="mkt-seg-btn active" data-wv-sort="jobs">Most jobs</button>
        <button type="button" class="mkt-seg-btn" data-wv-sort="pr">Fastest PR</button>
        <button type="button" class="mkt-seg-btn" data-wv-sort="name">A–Z</button>
      </div>
    </div>
    <div class="wv-toolbar-bottom">
      <div class="wv-region-tabs" role="group" aria-label="Filter by region">
        <button type="button" class="wv-tab active" data-wv-region="all">All regions <b>${visaGuides.length}</b></button>
        ${regionList
          .map((reg) => {
            const cnt = visaGuides.filter((g) => g.region === reg).length;
            return `<button type="button" class="wv-tab" data-wv-region="${esc(slugify(reg))}">${esc(reg)} <b>${cnt}</b></button>`;
          })
          .join('')}
      </div>
      <div class="wv-toggles" role="group" aria-label="Quick mobility filters">
        <button type="button" class="wv-toggle" data-wv-flag="fastpr">Fast PR ≤ 3y</button>
        <button type="button" class="wv-toggle" data-wv-flag="dual">Dual citizenship</button>
        <button type="button" class="wv-toggle" data-wv-flag="schengen">Schengen</button>
      </div>
    </div>
    <div class="wv-count-row">
      <span data-wv-status>Showing <strong>${visaGuides.length}</strong> of ${visaGuides.length} destinations</span>
      <button type="button" class="wv-reset-btn" data-wv-reset hidden>Reset filters</button>
    </div>
  </div>

  <div class="wv-grid" data-wv-grid>
    ${sortedByJobs
      .map((x) => {
        const hay = `${x.g.name} ${x.g.region} ${x.routeNames} ${x.g.languages} ${x.g.currency}`.toLowerCase();
        return `<a class="wv-card" href="/destinations/${x.g.slug}"
          data-hay="${esc(hay)}"
          data-region="${esc(slugify(x.g.region))}"
          data-jobs="${x.jobs}"
          data-pr="${x.prYearsNum}"
          data-name="${esc(x.g.name.toLowerCase())}"
          data-fastpr="${x.prYearsNum <= 3 ? '1' : '0'}"
          data-dual="${x.g.dualCitizenship === 'yes' ? '1' : '0'}"
          data-schengen="${x.g.schengen ? '1' : '0'}">
          <div class="wv-card-top">
            <div class="wv-card-id">
              ${circleFlag(x.g.code, 44, x.g.name)}
              <div>
                <h3 class="wv-card-name">${esc(x.g.name)}</h3>
                <span class="wv-card-region">${esc(x.g.region)}${x.g.schengen ? ' · Schengen' : ''}</span>
              </div>
            </div>
            <div class="wv-card-demand">
              <strong>${fmt(x.jobs)}</strong>
              <span>${x.visaJobs ? `${fmt(x.visaJobs)} visa` : 'live jobs'}</span>
            </div>
          </div>

          <div class="wv-card-primary">
            <span class="wv-card-k">Primary work route</span>
            <strong class="wv-card-route">${esc(x.primary?.name ?? 'Work permit')}</strong>
          </div>

          <div class="wv-card-metrics">
            <div><span>PR</span><b>${esc(x.prLabel)}</b></div>
            <div><span>Citizenship</span><b>${esc(x.citLabel)}</b></div>
            <div><span>Dual cit.</span><b>${esc(x.dualLabel)}</b></div>
          </div>

          <div class="wv-card-foot">
            <span>${x.g.routes.length} official routes</span>
            <span class="wv-card-go">Open guide →</span>
          </div>
        </a>`;
      })
      .join('')}
  </div>
  <div class="wv-empty" data-wv-empty hidden>
    <p>No destinations match those filters.</p>
    <button type="button" class="mkt-btn-ghost" data-wv-reset>Show all ${visaGuides.length} countries</button>
  </div>
</section>`;

  return layout({
    title: 'Work Visas by Country (2026) — Official Routes, PR & Citizenship | MadeVisa',
    description: `Compare work visa routes, fees, permanent residence timelines, and live employer demand across ${visaGuides.length} countries including Germany, UK, Netherlands, Canada, and the US.`,
    path: '/destinations',
    active: '/destinations',
    scripts: ['/js/explore.js'],
    jsonLd: [
      breadcrumbLd([
        { name: 'Home', path: '/' },
        { name: 'Work visas', path: '/destinations' },
      ]),
    ],
    body: `<div class="wv-page">${header}${heroViz}${explorerToolbar}</div>`,
  });
}

export async function destination(env: Env, slug: string): Promise<Response | null> {
  const g = visaGuideBySlug.get(slug);
  if (!g) return null;
  const s = await stats(env);
  const c = s.byCountry.find((x) => x[0] === g.code);
  const totalJobs = c?.[1] ?? 0;
  const visaJobs = c?.[2] ?? 0;
  const prText = g.prYears === null ? 'Varies by route' : g.prYears === 0 ? 'On arrival (select)' : `~${g.prYears} years`;
  const citText = g.citizenshipYears === null ? 'Varies by route' : `~${g.citizenshipYears} years`;
  const dualText = g.dualCitizenship === 'yes' ? 'Allowed' : g.dualCitizenship === 'limited' ? 'Limited' : 'Not allowed';
  const primaryRoute = g.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? g.routes[0];
  const routeKinds = [...new Set(g.routes.map((r) => r.kind))];
  const cSlug = countrySlug(g.code);

  const crumbs = `<nav class="job-crumbs" aria-label="Breadcrumb">
  <a href="/destinations">← All work visa guides</a>
  <span aria-hidden="true">/</span>
  <span>${esc(g.region)}</span>
  <span aria-hidden="true">/</span>
  <span>${esc(g.name)}</span>
</nav>`;

  const detailHero = `<section class="viz-card viz-glass wv-detail-hero">
  <div class="wv-dh-top">
    <div class="wv-dh-id">
      ${circleFlag(g.code, 64, g.name)}
      <div class="wv-dh-copy">
        <span class="wv-dh-kicker">${esc(g.region)} · Checked ${esc(g.reviewed)}</span>
        <h1 class="wv-dh-title">Working in ${esc(g.name)}: visas &amp; routes</h1>
        <p class="wv-dh-lead">${esc(g.blurb)}</p>
      </div>
    </div>
    <div class="wv-dh-actions">
      <a class="mkt-btn-ghost" href="/jobs/in/${cSlug}/visa-sponsorship">${visaJobs ? `${fmt(visaJobs)} visa-sponsored` : 'Visa-sponsored jobs'}</a>
      <a class="mkt-btn-solid" href="/jobs/in/${cSlug}">See ${fmt(totalJobs)} live jobs →</a>
    </div>
  </div>

  <div class="viz-card viz-navy wv-roadmap-navy" aria-label="Relocation milestones">
    <div class="wv-rn-track" aria-hidden="true"><span class="wv-rn-fill"></span></div>
    <div class="wv-rn-steps">
      <div class="wv-rn-step">
        <span class="wv-rn-node">01</span>
        <span class="wv-rn-k">Primary work permit</span>
        <strong class="wv-rn-v">${esc(primaryRoute?.name ?? 'Work permit')}</strong>
        <span class="wv-rn-sub">${esc(primaryRoute?.validity ?? 'Employer-tied permit')}</span>
      </div>
      <div class="wv-rn-step">
        <span class="wv-rn-node">02</span>
        <span class="wv-rn-k">Permanent residence</span>
        <strong class="wv-rn-v">${esc(prText)}</strong>
        <span class="wv-rn-sub">${esc(g.prNote)}</span>
      </div>
      <div class="wv-rn-step">
        <span class="wv-rn-node">03</span>
        <span class="wv-rn-k">Citizenship</span>
        <strong class="wv-rn-v">${esc(citText)}</strong>
        <span class="wv-rn-sub">${esc(g.citizenshipNote)}</span>
      </div>
      <div class="wv-rn-step">
        <span class="wv-rn-node is-accent">04</span>
        <span class="wv-rn-k">Dual citizenship &amp; zone</span>
        <strong class="wv-rn-v">${esc(dualText)} · ${esc(g.currency)}</strong>
        <span class="wv-rn-sub">Schengen: ${g.schengen ? 'Yes' : 'No'} · ${esc(g.languages)}</span>
      </div>
    </div>
  </div>
</section>`;

  const routes = g.routes
    .map((r, i) => {
      const num = String(i + 1).padStart(2, '0');
      return `<article class="wv-route-card" data-route-kind="${esc(r.kind)}">
  <div class="wv-rc-head">
    <div class="wv-rc-title-wrap">
      <span class="wv-rc-num">${num}</span>
      <div>
        <h3 class="wv-rc-title">${esc(r.name)}</h3>
        <span class="wv-rc-meta">${esc(ROUTE_KIND_LABEL[r.kind] ?? r.kind)}${r.leadsToPR ? ' · Path to permanent residence' : ''}</span>
      </div>
    </div>
    <div class="wv-rc-facts">
      <div class="wv-rc-fact"><span>Validity</span><b>${esc(r.validity)}</b></div>
      ${r.fee ? `<div class="wv-rc-fact"><span>Official fee</span><b>${esc(r.fee)}</b></div>` : ''}
    </div>
  </div>
  <p class="wv-rc-summary">${esc(r.summary)}</p>
  ${r.requires.length ? `<div class="wv-rc-reqs"><span class="wv-rc-k">Key requirements</span><ul class="checks">${r.requires.map((q) => `<li>${esc(REQUIREMENT_LABEL[q] ?? q)}</li>`).join('')}</ul></div>` : ''}
  ${r.note ? `<p class="wv-rc-note">${esc(r.note)}</p>` : ''}
  ${r.employer ? `<details class="rc-emp"><summary>Employer obligations &amp; sponsorship timeline</summary><ol>${r.employer.steps.map((st) => `<li>${esc(st.text)}${st.effort ? ` <span class="small">(${esc(st.effort)})</span>` : ''}</li>`).join('')}</ol><p class="small">${esc(r.employer.timeline)}</p>${r.employer.employerCosts ? `<p class="small">${esc(r.employer.employerCosts)}</p>` : ''}</details>` : ''}
  <div class="wv-rc-foot">
    <a class="rc-portal-link" href="${esc(r.url)}" target="_blank" rel="noopener">Official government portal ↗</a>
  </div>
</article>`;
    })
    .join('');

  const routeFilterBar =
    routeKinds.length > 1
      ? `<div class="wv-route-tabs" role="group" aria-label="Filter routes by category" data-route-tabs>
          <button type="button" class="wv-tab active" data-route-filter="all">All routes <b>${g.routes.length}</b></button>
          ${routeKinds
            .map((k) => {
              const n = g.routes.filter((r) => r.kind === k).length;
              return `<button type="button" class="wv-tab" data-route-filter="${esc(k)}">${esc(ROUTE_KIND_LABEL[k] ?? k)} <b>${n}</b></button>`;
            })
            .join('')}
        </div>`
      : '';

  const steps = `<ol class="wv-steps">${applicationStepsFor(g)
    .map((st, idx) => `<li><span class="wv-step-n">${String(idx + 1).padStart(2, '0')}</span><div><b>${esc(st.title)}</b><p>${esc(st.detail)}</p></div></li>`)
    .join('')}</ol>`;
  const docs = `<ul class="checks wv-doc-list">${documentsFor(g).map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`;
  const links = `<ul class="wv-portal-list">${g.officialLinks
    .map((l) => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener"><span>${esc(l.label)}</span><span aria-hidden="true">↗</span></a></li>`)
    .join('')}</ul>`;

  const peers = visaGuides.filter((x) => x.code !== g.code && x.region === g.region).slice(0, 4);
  const peerHtml = peers.length
    ? `<nav class="cseo-peers" aria-label="Related work visa guides">
      <span class="cseo-peers-k">Compare nearby ${esc(g.region)} work visas</span>
      <div class="cseo-peers-grid">
        ${peers
          .map(
            (p) => `<a class="cseo-peer-card" href="/destinations/${p.slug}">
          ${circleFlag(p.code, 26, p.name)}
          <span><b>${esc(p.name)} work visa</b><small>${p.routes.length} routes · ${p.prYears !== null ? `PR ~${p.prYears}y` : 'Check routes'}</small></span>
        </a>`
          )
          .join('')}
      </div>
    </nav>`
    : '';

  const body = `<div class="wv-page wv-detail-page">
  ${crumbs}
  ${detailHero}
  <section class="wv-entry-note">
    <h2>When do you need a work visa?</h2>
    <p>${esc(g.shortStay)}</p>
  </section>
  <section class="wv-routes-section" data-wv-routes>
    <div class="wv-sec-head">
      <div>
        <h2 class="mkt-panel-title">Work &amp; residence routes</h2>
        <p class="mkt-panel-sub">Compare eligibility, validity periods, official fees, and employer steps.</p>
      </div>
      ${routeFilterBar}
    </div>
    <div class="wv-route-grid" data-route-grid>${routes}</div>
  </section>
  <section class="wv-guide-split">
    <div class="viz-card viz-glass">
      <h2 class="mkt-panel-title">How the application works</h2>
      <p class="mkt-panel-sub">Typical end-to-end sequence from job offer to arrival.</p>
      ${steps}
    </div>
    <div class="viz-card viz-glass">
      <h2 class="mkt-panel-title">Documents you’ll usually need</h2>
      <p class="mkt-panel-sub">Standard supporting evidence requested by immigration authorities.</p>
      ${docs}
      <div class="wv-split-div"></div>
      <h3 class="wv-sub-h">Official government portals</h3>
      ${links}
    </div>
  </section>
  ${peerHtml}
  <p class="mkt-footnote">Checked against official portals on ${esc(g.reviewed)}. Immigration fees and salary thresholds change periodically — always verify on the official government site before applying.</p>
</div>`;

  return layout({
    title: `${g.name} Work Visa (2026) — Routes, Fees & Time to PR | MadeVisa`,
    description: `How to work in ${g.name}: ${g.routes.map((r) => r.name).slice(0, 3).join(', ')}. Official fees, requirements, permanent residence timeline (${prText}), and live jobs in ${g.name}.`,
    path: `/destinations/${g.slug}`,
    active: '/destinations',
    scripts: ['/js/explore.js'],
    body,
    jsonLd: destinationSeoJsonLd(g),
  });
}
