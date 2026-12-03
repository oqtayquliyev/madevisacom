import { ago, esc, fmt, layout } from '../html';
import { stats, type Env } from '../db';
import { countryName, countrySlug, guideByCode, newToday } from '../parts';
import { marketSeoJsonLd } from '../seo';
import { circleFlag } from '../../shared/flags';

/** Monotone-clamped smooth cubic Bezier path so curves never overshoot Y bounds. */
function smoothBezierPath(pts: [number, number][], minY: number, maxY: number): string {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  const clamp = (v: number) => Math.max(minY, Math.min(maxY, v));
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = clamp(p1[1] + (p2[1] - p0[1]) / 6);
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = clamp(p2[1] - (p3[1] - p1[1]) / 6);
    d += ` C${cp1x.toFixed(2)},${cp1y.toFixed(2)} ${cp2x.toFixed(2)},${cp2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
  }
  return d;
}

/** Crisp solid-stroke single donut ring (fixed 1:1 aspect ratio, clean high contrast). */
function crispRing(pct: number, centerText: string): string {
  const r = 42;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - Math.max(4, Math.min(100, pct)) / 100);
  return `<svg class="viz-crisp-ring" width="110" height="110" viewBox="0 0 110 110" aria-hidden="true">
    <circle class="vcr-track" cx="55" cy="55" r="${r}" fill="none" stroke-width="9"/>
    <circle class="vcr-val" cx="55" cy="55" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 55 55)"/>
    <text class="vcr-txt" x="55" y="61" text-anchor="middle">${esc(centerText)}</text>
  </svg>`;
}

export async function market(env: Env): Promise<Response> {
  const s = await stats(env);
  const share = (n: number) => (s.total ? Math.round((n / s.total) * 100) : 0);

  const visaPct = share(s.visa);
  const remotePct = share(s.remote);
  const salaryPct = share(s.salary);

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
  const remoteShare = Math.round((arrRemote / arrSum) * 100);
  const hybridShare = Math.round((arrHybrid / arrSum) * 100);
  const onsiteShare = Math.max(0, 100 - remoteShare - hybridShare);

  // Daily velocity chart data (up to 14 days)
  const dayRows = [...s.perDay].slice(-14);
  const maxDayRaw = Math.max(1, ...dayRows.map(([, n]) => n));
  const yCeiling = Math.max(10, Math.ceil(maxDayRaw / 100) * 100);
  const avgDay = dayRows.length ? Math.round(dayRows.reduce((acc, [, n]) => acc + n, 0) / dayRows.length) : 0;
  const peakRow = dayRows.reduce<[string, number]>((best, cur) => (cur[1] > best[1] ? cur : best), dayRows[0] ?? ['', 0]);

  // SVG plot area matches exact 0..1000 x 0..200 box (NO text/circles inside stretched SVG!)
  const svgW = 1000;
  const svgH = 200;
  const dayVals = dayRows.map(([, n]) => n);
  const nDays = Math.max(1, dayVals.length);

  // Exact column-center X coordinate: ((i + 0.5) / N) * 100% — matches flex columns 1:1!
  const pts: [number, number][] = dayVals.map((n, i) => {
    const x = ((i + 0.5) / nDays) * svgW;
    const y = svgH - (Math.min(n, yCeiling) / yCeiling) * svgH;
    return [x, y];
  });
  const mainPath = smoothBezierPath(pts, 2, svgH - 2);
  const areaPath = pts.length
    ? `${mainPath} L${pts[pts.length - 1][0].toFixed(2)},${svgH} L${pts[0][0].toFixed(2)},${svgH} Z`
    : '';

  const yTicks = [yCeiling, Math.round(yCeiling / 2), 0];

  const allCountries = s.byCountry.filter(([c]) => countryName.has(c));
  const topSixCountries = allCountries.slice(0, 6);
  const maxTopSix = Math.max(1, ...topSixCountries.map(([, n]) => n));

  const header = `<header class="mkt-head">
  <div class="mkt-head-copy">
    <div class="mkt-head-top">${newToday(s.new24h)}</div>
    <h1 class="mkt-h1">Global job market, live</h1>
    <p class="mkt-lead">Real-time hiring velocity, work arrangement split, and visa sponsorship density captured directly from employer careers pages every 15 minutes.</p>
  </div>
  <div class="mkt-head-actions">
    <a class="mkt-btn-ghost" href="/jobs/visa-sponsorship">Visa-sponsored roles</a>
    <a class="mkt-btn-solid" href="/">Browse live jobs →</a>
  </div>
</header>`;

  // Row 1: Calm solid architectural 2-card Bento (NO loud neon gradients, bigger crisp text)
  const heroBento = `<section class="viz-bento-top" aria-label="Market pulse overview">
  <article class="viz-card viz-surface mkt-pulse-card">
    <div class="mkt-pulse-top">
      <div>
        <span class="viz-eyebrow-calm">Live market snapshot · ${s.windowDays} days</span>
        <div class="mkt-pulse-big">${fmt(s.total)}</div>
        <p class="mkt-pulse-sub">${fmt(s.companies)} employers hiring across ${allCountries.length} countries${s.updated ? ` · updated ${esc(ago(s.updated))}` : ''}</p>
      </div>
      <div class="mkt-pulse-ring">
        ${crispRing(salaryPct, `${salaryPct}%`)}
        <span class="mkt-ring-cap">Salary listed</span>
      </div>
    </div>
    <div class="mkt-pulse-metrics">
      <div class="mkt-pm">
        <span>Visa sponsorship stated</span>
        <strong>${fmt(s.visa)} <em class="pm-em-green">${visaPct}%</em></strong>
      </div>
      <div class="mkt-pm">
        <span>Remote-eligible</span>
        <strong>${fmt(s.remote)} <em class="pm-em-blue">${remotePct}%</em></strong>
      </div>
      <div class="mkt-pm">
        <span>Salary band published</span>
        <strong>${fmt(s.salary)} <em class="pm-em-ink">${salaryPct}%</em></strong>
      </div>
    </div>
  </article>

  <article class="viz-card viz-navy mkt-bars-card">
    <div class="viz-navy-head">
      <div>
        <span class="viz-eyebrow-dark">Top hiring markets</span>
        <h2 class="viz-navy-title">Open roles vs visa sponsorship</h2>
      </div>
      <div class="viz-mini-leg">
        <span><i class="vl-dot vl-cobalt"></i>Total roles</span>
        <span><i class="vl-dot vl-aqua"></i>Visa stated</span>
      </div>
    </div>
    <div class="viz-grouped-bars" role="img" aria-label="Top hiring markets bar comparison">
      <div class="viz-gb-grid" aria-hidden="true"><i></i><i></i><i></i></div>
      ${
        topSixCountries.length
          ? topSixCountries
              .map(([c, n, v]) => {
                const hTot = Math.max(10, Math.round((n / maxTopSix) * 100));
                const hVisa = v ? Math.max(8, Math.round((v / maxTopSix) * 100)) : 3;
                const label = countryName.get(c) ?? c;
                return `<a class="viz-gb-col" href="/jobs/in/${countrySlug(c)}" title="${esc(label)}: ${fmt(n)} roles, ${fmt(v)} visa-sponsored">
                  <span class="viz-gb-val">${fmt(n)}</span>
                  <span class="viz-gb-pair">
                    <span class="viz-gb-bar viz-gb-total" style="height:${hTot}%"></span>
                    <span class="viz-gb-bar viz-gb-visa" style="height:${hVisa}%"></span>
                  </span>
                  <span class="viz-gb-lbl">${esc(c)}</span>
                </a>`;
              })
              .join('')
          : '<p class="viz-navy-empty">Market bars populate after the next sync.</p>'
      }
    </div>
    <div class="viz-mode-bar-wrap">
      <div class="viz-mode-meta">
        <span>Work mode mix</span>
        <span><b>Remote ${remoteShare}%</b> · <b>Hybrid ${hybridShare}%</b> · On-site ${onsiteShare}%</span>
      </div>
      <div class="viz-mode-track">
        <span class="vm-seg vm-aqua" style="width:${Math.max(remoteShare ? 3 : 0, remoteShare)}%"></span>
        <span class="vm-seg vm-cobalt" style="width:${Math.max(hybridShare ? 3 : 0, hybridShare)}%"></span>
        <span class="vm-seg vm-ice" style="width:${Math.max(onsiteShare ? 3 : 0, onsiteShare)}%"></span>
      </div>
    </div>
  </article>
</section>`;

  // Row 2: Clean straight-line/curve chart with HTML Y-axis ticks & HTML round dots (zero text distortion!)
  const velocityPanel = `<section class="viz-card viz-glass mkt-vel-panel" data-vel-chart data-avg="${avgDay}" data-series='${esc(JSON.stringify(dayRows))}'>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Daily hiring velocity</h2>
      <p class="mkt-panel-sub">Fresh direct-employer roles added per day. Hover or tap any date to inspect.</p>
    </div>
    <div class="mkt-vel-head-r">
      <div class="mkt-seg" role="group" aria-label="Chart range">
        <button type="button" class="mkt-seg-btn" data-vel-range="7">7D</button>
        <button type="button" class="mkt-seg-btn active" data-vel-range="14">14D</button>
      </div>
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
            <span class="mkt-ro-k">Daily average</span>
            <strong class="mkt-ro-v" data-ro-avg>${fmt(avgDay)} / day</strong>
          </div>
          <div class="mkt-ro-item">
            <span class="mkt-ro-k">Vs average</span>
            <strong class="mkt-ro-v mkt-ro-delta" data-ro-delta>${avgDay ? `${peakRow[1] >= avgDay ? '+' : ''}${Math.round(((peakRow[1] - avgDay) / avgDay) * 100)}%` : '—'}</strong>
          </div>
        </div>
        <div class="viz-chart-shell">
          <div class="viz-y-axis" aria-hidden="true" data-wave-yticks>
            ${yTicks.map((v) => `<span>${fmt(v)}</span>`).join('')}
          </div>
          <div class="viz-chart-body">
            <div class="viz-plot-area">
              <div class="viz-h-grid" aria-hidden="true"><i></i><i></i><i></i></div>
              <svg class="viz-wave-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" aria-hidden="true" data-wave-svg>
                <defs>
                  <linearGradient id="waveAreaClean" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#2563eb" stop-opacity="0.16"/>
                    <stop offset="100%" stop-color="#2563eb" stop-opacity="0.0"/>
                  </linearGradient>
                </defs>
                <path data-wave-area d="${areaPath}" fill="url(#waveAreaClean)"/>
                <path data-wave-line d="${mainPath}" fill="none" stroke="#2563eb" stroke-width="2.8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
              </svg>
              <div class="viz-wave-hits" role="list" data-wave-hits>
                ${dayRows
                  .map(([d, n], idx) => {
                    const isPeak = d === peakRow[0];
                    const pctY = Math.max(0, Math.min(100, (Math.min(n, yCeiling) / yCeiling) * 100));
                    return `<button type="button" class="viz-wave-hit${isPeak ? ' is-active' : ''}" role="listitem" data-vel-idx="${idx}" data-date="${esc(d)}" data-val="${n}" aria-label="${esc(d)}: ${fmt(n)} roles">
                      <span class="viz-hit-stem" aria-hidden="true"></span>
                      <span class="viz-hit-dot" style="bottom:${pctY.toFixed(2)}%" aria-hidden="true"></span>
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>
            <div class="viz-x-axis" data-wave-xaxis>
              ${dayRows
                .map(([d], idx) => {
                  const isPeak = d === peakRow[0];
                  return `<span class="viz-x-lbl${isPeak ? ' is-active' : ''}" data-x-idx="${idx}">${esc(d.slice(5))}</span>`;
                })
                .join('')}
            </div>
          </div>
        </div>`
      : '<p class="empty">Daily hiring counts populate automatically after the next 15-minute sync.</p>'
  }
</section>`;

  const maxCountry = Math.max(1, ...allCountries.map(([, n]) => n));
  const countriesPanel = `<section class="viz-card viz-glass mkt-matrix-panel" data-country-matrix>
  <div class="mkt-panel-head mkt-matrix-head">
    <div>
      <h2 class="mkt-panel-title">Country hiring &amp; sponsorship index</h2>
      <p class="mkt-panel-sub">Click any country to browse its live jobs, salary data, and local work visa guide.</p>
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
          <span>Open volume &amp; visa overlay</span>
          <span class="mkt-num-col">Open roles</span>
          <span class="mkt-num-col">Visa roles</span>
          <span class="mkt-num-col">Visa %</span>
        </div>
        <ul class="mkt-matrix-list" data-matrix-list>
          ${allCountries
            .map(([c, n, v], idx) => {
              const totalPct = Math.max(4, Math.round((n / maxCountry) * 100));
              const visaRate = n ? Math.round((v / n) * 100) : 0;
              const label = countryName.get(c) ?? c;
              const guide = guideByCode.get(c);
              return `<li class="mkt-m-row${idx >= 12 ? ' is-extra' : ''}" data-name="${esc(label.toLowerCase())}" data-total="${n}" data-visa="${v}" data-rate="${visaRate}">
                <a class="mkt-m-link" href="/jobs/in/${countrySlug(c)}">
                  <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
                  <span class="mkt-m-country">${circleFlag(c, 30, label)}<strong>${esc(label)}</strong>${guide ? '<span class="mkt-m-guide">Visa guide</span>' : ''}</span>
                  <span class="mkt-m-bar-cell">
                    <span class="mkt-dual-track">
                      <span class="mkt-dual-total" style="width:${totalPct}%">
                        ${v ? `<span class="mkt-dual-visa" style="width:${Math.max(5, visaRate)}%"></span>` : ''}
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

  const topSponsors = s.topVisaCompanies.slice(0, 12);
  const maxSponsor = Math.max(1, ...topSponsors.map(([, v]) => v));
  const sponsorsPanel = `<section class="viz-card viz-glass" data-co-panel>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Top visa-sponsoring employers</h2>
      <p class="mkt-panel-sub">Companies explicitly stating visa sponsorship in active listings.</p>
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

  const topCos = s.topCompanies.slice(0, 12);
  const maxCo = Math.max(1, ...topCos.map(([, n]) => n));
  const companiesPanel = `<section class="viz-card viz-glass" data-co-panel>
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
    title: 'Live International Job Market & Visa Sponsorship Data (2026) | MadeVisa',
    description: `Live hiring data from direct company careers pages: ${fmt(s.new24h)} new roles in 24h across ${allCountries.length} countries, visa sponsorship share (${visaPct}%), remote mix, and top hiring employers.`,
    path: '/job-market',
    active: '/job-market',
    scripts: ['/js/explore.js'],
    jsonLd: marketSeoJsonLd(s),
    body: `<div class="mkt-page">
  ${header}
  ${heroBento}
  ${velocityPanel}
  ${countriesPanel}
  <div class="mkt-co-grid">${sponsorsPanel}${companiesPanel}</div>
  <p class="mkt-footnote">Counts reflect direct listings indexed on MadeVisa over the last ${s.windowDays} days, refreshed every 15 minutes.</p>
</div>`,
  });
}
