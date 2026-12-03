import { ago, esc, fmt, layout } from '../html';
import { stats, type Env } from '../db';
import { countryName, countrySlug, guideByCode, newToday } from '../parts';
import { marketSeoJsonLd } from '../seo';
import { circleFlag } from '../../shared/flags';

/** Convert [x,y] points into a smooth cubic Bezier SVG path (Catmull-Rom tension). */
function smoothBezierPath(pts: [number, number][]): string {
  if (!pts.length) return '';
  if (pts.length === 1) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/** Dual-ring luminous concentric SVG gauge inspired by high-craft glass analytics. */
function dualConcentricRing(outerPct: number, innerPct: number, centerText: string): string {
  const r1 = 44;
  const r2 = 31;
  const c1 = 2 * Math.PI * r1;
  const c2 = 2 * Math.PI * r2;
  const o1 = c1 * (1 - Math.max(4, Math.min(100, outerPct)) / 100);
  const o2 = c2 * (1 - Math.max(4, Math.min(100, innerPct)) / 100);
  return `<svg class="viz-dual-ring" width="114" height="114" viewBox="0 0 114 114" aria-hidden="true">
    <defs>
      <linearGradient id="ringOuterG" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffffff"/>
        <stop offset="100%" stop-color="#7df9e4"/>
      </linearGradient>
      <linearGradient id="ringInnerG" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#bfdbfe"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <circle cx="57" cy="57" r="${r1}" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="8"/>
    <circle cx="57" cy="57" r="${r1}" fill="none" stroke="url(#ringOuterG)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${c1.toFixed(1)}" stroke-dashoffset="${o1.toFixed(1)}" transform="rotate(-90 57 57)"/>
    <circle cx="57" cy="57" r="${r2}" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="6.5"/>
    <circle cx="57" cy="57" r="${r2}" fill="none" stroke="url(#ringInnerG)" stroke-width="6.5" stroke-linecap="round" stroke-dasharray="${c2.toFixed(1)}" stroke-dashoffset="${o2.toFixed(1)}" transform="rotate(-90 57 57)"/>
    <text x="57" y="61" text-anchor="middle" fill="#ffffff" font-size="18" font-weight="800" font-family="Plus Jakarta Sans, sans-serif">${esc(centerText)}</text>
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
  // Nice rounded Y-axis ceiling
  const yCeiling = Math.max(10, Math.ceil(maxDayRaw / 100) * 100);
  const avgDay = dayRows.length ? Math.round(dayRows.reduce((acc, [, n]) => acc + n, 0) / dayRows.length) : 0;
  const peakRow = dayRows.reduce<[string, number]>((best, cur) => (cur[1] > best[1] ? cur : best), dayRows[0] ?? ['', 0]);

  const svgW = 680;
  const svgH = 210;
  const padL = 44;
  const padR = 18;
  const padT = 18;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toXY = (vals: number[]): [number, number][] =>
    vals.map((n, i) => {
      const x = vals.length <= 1 ? padL + plotW / 2 : padL + (i / (vals.length - 1)) * plotW;
      const y = padT + plotH - (Math.min(n, yCeiling) / yCeiling) * plotH;
      return [x, y];
    });

  // 3-day trailing average curve for luminous dual-wave chart aesthetic
  const dayVals = dayRows.map(([, n]) => n);
  const maVals = dayVals.map((_, i) => {
    const start = Math.max(0, i - 2);
    const slice = dayVals.slice(start, i + 1);
    return Math.round(slice.reduce((a, b) => a + b, 0) / slice.length);
  });

  const pts = toXY(dayVals);
  const maPts = toXY(maVals);
  const mainPath = smoothBezierPath(pts);
  const maPath = smoothBezierPath(maPts);
  const areaPath = pts.length
    ? `${mainPath} L${pts[pts.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)} L${pts[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} Z`
    : '';
  const maAreaPath = maPts.length
    ? `${maPath} L${maPts[maPts.length - 1][0].toFixed(1)},${(padT + plotH).toFixed(1)} L${maPts[0][0].toFixed(1)},${(padT + plotH).toFixed(1)} Z`
    : '';

  const yTicks = [0, Math.round(yCeiling / 2), yCeiling];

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

  // Row 1: Asymmetric 2-card Luminous Hero (Left: Gradient Pulse Tile, Right: Midnight Navy Top-6 Grouped Bars + Work Mode)
  const heroBento = `<section class="viz-bento-top" aria-label="Market pulse overview">
  <article class="viz-card viz-hero-grad mkt-pulse-card">
    <div class="mkt-pulse-top">
      <div>
        <span class="viz-eyebrow">Live market snapshot · ${s.windowDays}d window</span>
        <div class="mkt-pulse-big">${fmt(s.total)}</div>
        <p class="mkt-pulse-sub">${fmt(s.companies)} employers hiring across ${allCountries.length} countries${s.updated ? ` · updated ${esc(ago(s.updated))}` : ''}</p>
      </div>
      <div class="mkt-pulse-ring">
        ${dualConcentricRing(salaryPct, remotePct, `${salaryPct}%`)}
        <span class="mkt-ring-cap">salary · remote</span>
      </div>
    </div>
    <div class="mkt-pulse-metrics">
      <div class="mkt-pm">
        <span>Visa sponsorship stated</span>
        <strong>${fmt(s.visa)} <em>${visaPct}%</em></strong>
      </div>
      <div class="mkt-pm">
        <span>Remote-eligible</span>
        <strong>${fmt(s.remote)} <em>${remotePct}%</em></strong>
      </div>
      <div class="mkt-pm">
        <span>Salary band published</span>
        <strong>${fmt(s.salary)} <em>${salaryPct}%</em></strong>
      </div>
    </div>
  </article>

  <article class="viz-card viz-navy mkt-bars-card">
    <div class="viz-navy-head">
      <div>
        <span class="viz-eyebrow-dark">Top hiring markets</span>
        <h2 class="viz-navy-title">Demand vs visa sponsorship</h2>
      </div>
      <div class="viz-mini-leg">
        <span><i class="vl-dot vl-cobalt"></i>Total</span>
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

  // Row 2: Full-width Frosted Luminous Multi-Curve Velocity Area Chart (NO black boxes!)
  const velocityPanel = `<section class="viz-card viz-glass mkt-vel-panel" data-vel-chart data-avg="${avgDay}" data-series='${esc(JSON.stringify(dayRows))}'>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Daily hiring velocity</h2>
      <p class="mkt-panel-sub">New direct-employer roles indexed per day against the 3-day moving trend. Hover or tap any day to inspect.</p>
    </div>
    <div class="mkt-vel-head-r">
      <div class="viz-curve-leg">
        <span><i class="vl-line vl-line-cobalt"></i>Daily roles</span>
        <span><i class="vl-line vl-line-aqua"></i>3-day trend</span>
      </div>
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
        <div class="viz-wave-stage">
          <svg class="viz-wave-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" aria-hidden="true" data-wave-svg>
            <defs>
              <linearGradient id="waveAreaCobalt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#2563eb" stop-opacity="0.32"/>
                <stop offset="65%" stop-color="#38bdf8" stop-opacity="0.10"/>
                <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.0"/>
              </linearGradient>
              <linearGradient id="waveAreaAqua" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stop-color="#14b8a6" stop-opacity="0.16"/>
                <stop offset="100%" stop-color="#14b8a6" stop-opacity="0.0"/>
              </linearGradient>
            </defs>
            ${yTicks
              .map((val) => {
                const y = padT + plotH - (val / yCeiling) * plotH;
                return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${svgW - padR}" y2="${y.toFixed(1)}" class="viz-grid-line"/>
                <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" class="viz-axis-lbl">${fmt(val)}</text>`;
              })
              .join('')}
            <path data-wave-ma-area d="${maAreaPath}" fill="url(#waveAreaAqua)"/>
            <path data-wave-area d="${areaPath}" fill="url(#waveAreaCobalt)"/>
            <path data-wave-ma-line d="${maPath}" fill="none" stroke="#14d4ba" stroke-width="2" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
            <path data-wave-line d="${mainPath}" fill="none" stroke="#2563eb" stroke-width="2.8" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
            <g data-wave-dots>
              ${pts
                .map(
                  ([x, y], i) =>
                    `<circle class="viz-wave-dot${dayRows[i][0] === peakRow[0] ? ' is-active' : ''}" data-dot-idx="${i}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${dayRows[i][0] === peakRow[0] ? '5.5' : '3.2'}"/>`
                )
                .join('')}
            </g>
          </svg>
          <div class="viz-wave-hits" role="list" data-wave-hits>
            ${dayRows
              .map(([d, n], idx) => {
                const isPeak = d === peakRow[0];
                const shortDate = d.slice(5);
                return `<button type="button" class="viz-wave-hit${isPeak ? ' is-active' : ''}" role="listitem" data-vel-idx="${idx}" data-date="${esc(d)}" data-val="${n}" aria-label="${esc(d)}: ${fmt(n)} roles">
                  <span class="viz-hit-stem" aria-hidden="true"></span>
                  <span class="viz-hit-day">${esc(shortDate)}</span>
                </button>`;
              })
              .join('')}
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
                  <span class="mkt-m-country">${circleFlag(c, 28, label)}<strong>${esc(label)}</strong>${guide ? '<span class="mkt-m-guide">Visa guide</span>' : ''}</span>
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
