import { ago, esc, fmt, layout } from '../html';
import { stats, type Env } from '../db';
import { countryName, countrySlug, newToday } from '../parts';
import { circleFlag } from '../../shared/flags';

function radialRing(pct: number, tone: 'emerald' | 'cobalt' | 'indigo' | 'slate'): string {
  const r = 34;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c * (1 - clamped / 100);
  return `<svg class="mkt-ring mkt-ring-${tone}" width="84" height="84" viewBox="0 0 84 84" aria-hidden="true">
    <circle class="mkt-ring-track" cx="42" cy="42" r="${r}" fill="none" stroke-width="7"/>
    <circle class="mkt-ring-val" cx="42" cy="42" r="${r}" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 42 42)"/>
    <text class="mkt-ring-txt" x="42" y="46" text-anchor="middle">${clamped}%</text>
  </svg>`;
}

export async function market(env: Env): Promise<Response> {
  const s = await stats(env);
  const share = (n: number) => (s.total ? Math.round((n / s.total) * 100) : 0);

  const visaPct = share(s.visa);
  const remotePct = share(s.remote);
  const salaryPct = share(s.salary);
  const noVisaPct = share(s.notVisa);
  const unstatedVisa = Math.max(0, s.total - s.visa - s.notVisa);
  const unstatedPct = Math.max(0, 100 - visaPct - noVisaPct);

  // Arrangement breakdown (Remote / Hybrid / On-site)
  const arrMap = new Map<string, number>();
  for (const [k, n] of s.byArrangement ?? []) {
    const key = (k || 'unspecified').toLowerCase();
    arrMap.set(key, (arrMap.get(key) ?? 0) + n);
  }
  const arrRemote = arrMap.get('remote') ?? s.remote;
  const arrHybrid = arrMap.get('hybrid') ?? 0;
  const arrOnsite = arrMap.get('onsite') ?? Math.max(0, s.total - arrRemote - arrHybrid);
  const arrSum = Math.max(1, arrRemote + arrHybrid + arrOnsite);
  const arrItems = [
    { label: 'Remote', count: arrRemote, pct: Math.round((arrRemote / arrSum) * 100), cls: 'seg-cobalt' },
    { label: 'Hybrid', count: arrHybrid, pct: Math.round((arrHybrid / arrSum) * 100), cls: 'seg-indigo' },
    { label: 'On-site', count: arrOnsite, pct: Math.max(0, 100 - Math.round((arrRemote / arrSum) * 100) - Math.round((arrHybrid / arrSum) * 100)), cls: 'seg-slate' },
  ];

  // Daily velocity chart data (up to 14 days)
  const dayRows = [...s.perDay].slice(-14);
  const maxDay = Math.max(1, ...dayRows.map(([, n]) => n));
  const avgDay = dayRows.length ? Math.round(dayRows.reduce((acc, [, n]) => acc + n, 0) / dayRows.length) : 0;
  const peakRow = dayRows.reduce<[string, number]>((best, cur) => (cur[1] > best[1] ? cur : best), dayRows[0] ?? ['', 0]);
  const avgLinePct = Math.min(92, Math.max(8, Math.round((avgDay / maxDay) * 100)));

  // Build SVG smooth polyline/area coordinates for velocity trend overlay
  const svgW = 700;
  const svgH = 180;
  const pts = dayRows.map(([, n], i) => {
    const x = dayRows.length <= 1 ? svgW / 2 : (i / (dayRows.length - 1)) * (svgW - 40) + 20;
    const y = svgH - 16 - (n / maxDay) * (svgH - 36);
    return [x, y] as [number, number];
  });
  const linePath = pts.length ? pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ') : '';
  const areaPath = pts.length
    ? `${linePath} L${pts[pts.length - 1][0].toFixed(1)},${svgH} L${pts[0][0].toFixed(1)},${svgH} Z`
    : '';

  const header = `<header class="mkt-head">
  <div class="mkt-head-copy">
    <div class="mkt-head-top">
      ${newToday(s.new24h)}
    </div>
    <h1 class="mkt-h1">Global job market, live</h1>
    <p class="mkt-lead">Real-time intelligence from direct employer careers pages over the last ${s.windowDays} days — tracking sponsorship velocity, remote availability, and where companies are actively hiring.</p>
    <div class="mkt-meta-strip">
      <span><strong>${fmt(s.total)}</strong> live roles</span>
      <span class="mkt-sep" aria-hidden="true">·</span>
      <span><strong>${fmt(s.companies)}</strong> employers</span>
      <span class="mkt-sep" aria-hidden="true">·</span>
      <span><strong>${s.byCountry.length}</strong> countries</span>
      ${s.updated ? `<span class="mkt-sep" aria-hidden="true">·</span><span>Updated ${esc(ago(s.updated))}</span>` : ''}
    </div>
  </div>
  <div class="mkt-head-actions">
    <a class="mkt-btn-ghost" href="/jobs/visa-sponsorship">Visa-sponsored roles</a>
    <a class="mkt-btn-solid" href="/">Browse live jobs →</a>
  </div>
</header>`;

  const kpis = `<section class="mkt-kpi-grid" aria-label="Key market signals">
  <article class="mkt-kpi-card">
    <div class="mkt-kpi-top">
      <div class="mkt-kpi-txt">
        <span class="mkt-kpi-label">Visa sponsorship stated</span>
        <strong class="mkt-kpi-big">${fmt(s.visa)}</strong>
        <span class="mkt-kpi-sub">roles explicitly confirming sponsorship</span>
      </div>
      ${radialRing(visaPct, 'emerald')}
    </div>
  </article>
  <article class="mkt-kpi-card">
    <div class="mkt-kpi-top">
      <div class="mkt-kpi-txt">
        <span class="mkt-kpi-label">Remote work offered</span>
        <strong class="mkt-kpi-big">${fmt(s.remote)}</strong>
        <span class="mkt-kpi-sub">international remote-eligible openings</span>
      </div>
      ${radialRing(remotePct, 'cobalt')}
    </div>
  </article>
  <article class="mkt-kpi-card">
    <div class="mkt-kpi-top">
      <div class="mkt-kpi-txt">
        <span class="mkt-kpi-label">Compensation disclosed</span>
        <strong class="mkt-kpi-big">${fmt(s.salary)}</strong>
        <span class="mkt-kpi-sub">ads publishing a real salary band</span>
      </div>
      ${radialRing(salaryPct, 'indigo')}
    </div>
  </article>
  <article class="mkt-kpi-card">
    <div class="mkt-kpi-top">
      <div class="mkt-kpi-txt">
        <span class="mkt-kpi-label">Local work right required</span>
        <strong class="mkt-kpi-big">${fmt(s.notVisa)}</strong>
        <span class="mkt-kpi-sub">most other ads leave visa policy unstated</span>
      </div>
      ${radialRing(noVisaPct, 'slate')}
    </div>
  </article>
</section>`;

  const velocityPanel = `<section class="mkt-panel mkt-vel-panel" data-vel-chart data-avg="${avgDay}">
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Daily hiring velocity</h2>
      <p class="mkt-panel-sub">Fresh listings captured directly from employer boards. Hover or tap any day to inspect.</p>
    </div>
    <div class="mkt-seg" role="group" aria-label="Chart range">
      <button type="button" class="mkt-seg-btn" data-vel-range="7">7D</button>
      <button type="button" class="mkt-seg-btn active" data-vel-range="14">14D</button>
    </div>
  </div>
  ${
    dayRows.length
      ? `<div class="mkt-vel-readout" data-vel-readout>
          <div class="mkt-ro-item">
            <span class="mkt-ro-k">Selected day</span>
            <strong class="mkt-ro-v" data-ro-date>${esc(peakRow[0] || '—')}</strong>
          </div>
          <div class="mkt-ro-item">
            <span class="mkt-ro-k">Roles added</span>
            <strong class="mkt-ro-v" data-ro-val>${fmt(peakRow[1])}</strong>
          </div>
          <div class="mkt-ro-item">
            <span class="mkt-ro-k">${dayRows.length}-day daily avg</span>
            <strong class="mkt-ro-v">${fmt(avgDay)} / day</strong>
          </div>
          <div class="mkt-ro-item">
            <span class="mkt-ro-k">Vs average</span>
            <strong class="mkt-ro-v mkt-ro-delta" data-ro-delta>${avgDay ? `${peakRow[1] >= avgDay ? '+' : ''}${Math.round(((peakRow[1] - avgDay) / avgDay) * 100)}%` : '—'}</strong>
          </div>
        </div>
        <div class="mkt-vel-stage">
          <div class="mkt-vel-avg-line" style="bottom:${avgLinePct}%"><span>avg ${fmt(avgDay)}</span></div>
          <svg class="mkt-vel-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="mktVelGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2563eb" stop-opacity="0.22"/>
                <stop offset="100%" stop-color="#2563eb" stop-opacity="0.01"/>
              </linearGradient>
            </defs>
            <path d="${areaPath}" fill="url(#mktVelGrad)"/>
            <path d="${linePath}" fill="none" stroke="#2563eb" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
          </svg>
          <div class="mkt-vel-bars" role="list">
            ${dayRows
              .map(([d, n], idx) => {
                const h = Math.max(8, Math.round((n / maxDay) * 100));
                const isPeak = d === peakRow[0];
                const shortDate = d.slice(5);
                return `<button type="button" class="mkt-vel-col${isPeak ? ' is-active' : ''}" role="listitem" data-vel-idx="${idx}" data-date="${esc(d)}" data-val="${n}">
                  <span class="mkt-vel-num">${fmt(n)}</span>
                  <span class="mkt-vel-bar-wrap"><span class="mkt-vel-bar" style="height:${h}%"></span></span>
                  <span class="mkt-vel-day">${esc(shortDate)}</span>
                </button>`;
              })
              .join('')}
          </div>
        </div>`
      : '<p class="empty">Daily hiring counts populate automatically after the next 15-minute sync.</p>'
  }
</section>`;

  const splitPanel = `<section class="mkt-panel mkt-split-panel">
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Work mode &amp; visa clarity</h2>
      <p class="mkt-panel-sub">How live listings split across location policy and sponsorship disclosure.</p>
    </div>
  </div>

  <div class="mkt-split-block">
    <div class="mkt-split-h">
      <span>Work arrangement mix</span>
      <strong>${fmt(s.total)} total</strong>
    </div>
    <div class="mkt-stack-bar" role="img" aria-label="Work arrangement distribution">
      ${arrItems.map((it) => `<span class="mkt-stack-seg ${it.cls}" style="width:${Math.max(it.count ? 3 : 0, it.pct)}%" title="${esc(it.label)}: ${it.pct}%"></span>`).join('')}
    </div>
    <div class="mkt-split-legend">
      ${arrItems
        .map(
          (it) => `<div class="mkt-leg-row">
        <span class="mkt-leg-l"><i class="mkt-swatch ${it.cls}" aria-hidden="true"></i>${esc(it.label)}</span>
        <span class="mkt-leg-r"><strong>${fmt(it.count)}</strong><small>${it.pct}%</small></span>
      </div>`
        )
        .join('')}
    </div>
  </div>

  <div class="mkt-split-divider"></div>

  <div class="mkt-split-block">
    <div class="mkt-split-h">
      <span>Visa sponsorship transparency</span>
      <strong>${visaPct}% explicit</strong>
    </div>
    <div class="mkt-stack-bar" role="img" aria-label="Visa transparency distribution">
      <span class="mkt-stack-seg seg-emerald" style="width:${Math.max(s.visa ? 3 : 0, visaPct)}%" title="Offered: ${visaPct}%"></span>
      <span class="mkt-stack-seg seg-muted" style="width:${Math.max(unstatedVisa ? 3 : 0, unstatedPct)}%" title="Not stated: ${unstatedPct}%"></span>
      <span class="mkt-stack-seg seg-rose" style="width:${Math.max(s.notVisa ? 3 : 0, noVisaPct)}%" title="Local work right required: ${noVisaPct}%"></span>
    </div>
    <div class="mkt-split-legend">
      <div class="mkt-leg-row">
        <span class="mkt-leg-l"><i class="mkt-swatch seg-emerald" aria-hidden="true"></i>Sponsorship offered</span>
        <span class="mkt-leg-r"><strong>${fmt(s.visa)}</strong><small>${visaPct}%</small></span>
      </div>
      <div class="mkt-leg-row">
        <span class="mkt-leg-l"><i class="mkt-swatch seg-muted" aria-hidden="true"></i>Not stated in listing</span>
        <span class="mkt-leg-r"><strong>${fmt(unstatedVisa)}</strong><small>${unstatedPct}%</small></span>
      </div>
      <div class="mkt-leg-row">
        <span class="mkt-leg-l"><i class="mkt-swatch seg-rose" aria-hidden="true"></i>Local work right required</span>
        <span class="mkt-leg-r"><strong>${fmt(s.notVisa)}</strong><small>${noVisaPct}%</small></span>
      </div>
    </div>
  </div>
</section>`;

  const allCountries = s.byCountry.filter(([c]) => countryName.has(c));
  const maxCountry = Math.max(1, ...allCountries.map(([, n]) => n));
  const countriesPanel = `<section class="mkt-panel mkt-matrix-panel" data-country-matrix>
  <div class="mkt-panel-head mkt-matrix-head">
    <div>
      <h2 class="mkt-panel-title">Country hiring &amp; sponsorship index</h2>
      <p class="mkt-panel-sub">Compare open-role volume alongside real visa sponsorship density. Click any row to browse live roles.</p>
    </div>
    <div class="mkt-matrix-tools">
      <div class="mkt-search-box">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
        <input type="search" placeholder="Filter country…" aria-label="Filter countries" data-matrix-search>
      </div>
      <div class="mkt-seg" role="group" aria-label="Sort countries">
        <button type="button" class="mkt-seg-btn active" data-matrix-sort="total">Most roles</button>
        <button type="button" class="mkt-seg-btn" data-matrix-sort="visa">Most visa</button>
        <button type="button" class="mkt-seg-btn" data-matrix-sort="rate">Visa %</button>
      </div>
    </div>
  </div>

  ${
    allCountries.length
      ? `<div class="mkt-table-head" aria-hidden="true">
          <span>#</span>
          <span>Country</span>
          <span>Volume &amp; visa overlay</span>
          <span class="mkt-num-col">Open roles</span>
          <span class="mkt-num-col">Visa roles</span>
          <span class="mkt-num-col">Visa share</span>
        </div>
        <ul class="mkt-matrix-list" data-matrix-list>
          ${allCountries
            .map(([c, n, v], idx) => {
              const totalPct = Math.max(4, Math.round((n / maxCountry) * 100));
              const visaRate = n ? Math.round((v / n) * 100) : 0;
              const visaOverlay = n ? Math.round((v / n) * 100) : 0;
              const label = countryName.get(c) ?? c;
              return `<li class="mkt-m-row${idx >= 12 ? ' is-extra' : ''}" data-name="${esc(label.toLowerCase())}" data-total="${n}" data-visa="${v}" data-rate="${visaRate}">
                <a class="mkt-m-link" href="/jobs/in/${countrySlug(c)}">
                  <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
                  <span class="mkt-m-country">${circleFlag(c, 28, label)}<strong>${esc(label)}</strong></span>
                  <span class="mkt-m-bar-cell">
                    <span class="mkt-dual-track">
                      <span class="mkt-dual-total" style="width:${totalPct}%">
                        ${v ? `<span class="mkt-dual-visa" style="width:${Math.max(4, visaOverlay)}%"></span>` : ''}
                      </span>
                    </span>
                  </span>
                  <strong class="mkt-m-num">${fmt(n)}</strong>
                  <span class="mkt-m-visa">${v ? fmt(v) : '—'}</span>
                  <span class="mkt-m-rate">${v ? `${visaRate}%` : '—'}</span>
                </a>
              </li>`;
            })
            .join('')}
        </ul>
        <p class="empty mkt-empty-filter" data-matrix-empty hidden>No countries match your filter.</p>
        ${allCountries.length > 12 ? `<div class="mkt-more-bar"><button type="button" class="mkt-more-btn" data-matrix-toggle>Show all ${allCountries.length} countries</button></div>` : ''}`
      : '<p class="empty">No country totals yet. Data refreshes every 15 minutes.</p>'
  }
</section>`;

  const topSponsors = s.topVisaCompanies.slice(0, 15);
  const maxSponsor = Math.max(1, ...topSponsors.map(([, v]) => v));
  const sponsorsPanel = `<section class="mkt-panel" data-co-panel>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Top visa-sponsoring employers</h2>
      <p class="mkt-panel-sub">Companies explicitly stating visa sponsorship across active roles.</p>
    </div>
    <div class="mkt-search-box mkt-search-sm">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
      <input type="search" placeholder="Find company…" aria-label="Filter sponsoring employers" data-co-search>
    </div>
  </div>
  ${
    topSponsors.length
      ? `<ul class="mkt-co-list" data-co-list>${topSponsors
          .map(([co, v], idx) => {
            const pct = Math.max(6, Math.round((v / maxSponsor) * 100));
            return `<li class="mkt-co-row" data-name="${esc(co.toLowerCase())}">
  <a class="mkt-co-link" href="/jobs/visa-sponsorship?company=${encodeURIComponent(co)}">
    <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
    <strong class="mkt-co-name">${esc(co)}</strong>
    <span class="mkt-co-track"><span class="mkt-co-fill mkt-co-fill-visa" style="width:${pct}%"></span></span>
    <strong class="mkt-co-n">${fmt(v)}</strong>
    <span class="mkt-co-tag">visa</span>
  </a>
</li>`;
          })
          .join('')}</ul>`
      : '<p class="empty">No sponsored employer totals yet.</p>'
  }
</section>`;

  const topCos = s.topCompanies.slice(0, 15);
  const maxCo = Math.max(1, ...topCos.map(([, n]) => n));
  const companiesPanel = `<section class="mkt-panel" data-co-panel>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Most active hiring employers</h2>
      <p class="mkt-panel-sub">Highest open-role volume across direct company careers pages.</p>
    </div>
    <div class="mkt-search-box mkt-search-sm">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
      <input type="search" placeholder="Find company…" aria-label="Filter active employers" data-co-search>
    </div>
  </div>
  ${
    topCos.length
      ? `<ul class="mkt-co-list" data-co-list>${topCos
          .map(([co, n, v], idx) => {
            const pct = Math.max(6, Math.round((n / maxCo) * 100));
            return `<li class="mkt-co-row" data-name="${esc(co.toLowerCase())}">
  <a class="mkt-co-link" href="/?company=${encodeURIComponent(co)}">
    <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
    <strong class="mkt-co-name">${esc(co)}</strong>
    <span class="mkt-co-track"><span class="mkt-co-fill" style="width:${pct}%"></span></span>
    <strong class="mkt-co-n">${fmt(n)}</strong>
    <span class="mkt-co-tag">${v ? `${fmt(v)} visa` : 'open'}</span>
  </a>
</li>`;
          })
          .join('')}</ul>`
      : '<p class="empty">No company totals yet.</p>'
  }
</section>`;

  return layout({
    title: 'Job market, live — jobs abroad and visa sponsorship by country | MadeVisa',
    description: `Live hiring data from direct company careers pages: ${fmt(s.new24h)} new in the last 24 hours, top countries and employers, visa sponsorship share (${visaPct}%), remote mix and salary disclosure.`,
    path: '/job-market',
    active: '/job-market',
    scripts: ['/js/explore.js'],
    body: `<div class="mkt-page">
  ${header}
  ${kpis}
  <div class="mkt-viz-grid">${velocityPanel}${splitPanel}</div>
  ${countriesPanel}
  <div class="mkt-co-grid">${sponsorsPanel}${companiesPanel}</div>
  <p class="mkt-footnote">Counts reflect direct listings indexed on MadeVisa over the last ${s.windowDays} days, refreshed every 15 minutes.</p>
</div>`,
  });
}
