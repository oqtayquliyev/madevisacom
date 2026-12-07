import { ago, esc, fmt, layout } from '../html';
import { newest, stats, type Env, type ListRow } from '../db';
import { countryName, countrySlug, guideByCode, newToday, placeOf, shortAgoParts } from '../parts';
import { marketSeoJsonLd } from '../seo';
import { circleFlag, jobCircleFlags } from '../../shared/flags';
import { jobPath } from '../../shared/jobs';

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

/** Deterministic 2-letter employer monogram + subtle glass tint index (0..5). */
function companyInitials(name: string): { letters: string; tone: number } {
  const clean = name.replace(/[^a-zA-Z0-9\s]/g, ' ').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const letters =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : (clean.slice(0, 2) || 'CO').toUpperCase();
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return { letters, tone: hash % 6 };
}

/** Eclipse-inspired crisp glowing gradient progress ring for live salary transparency. */
function glowingRing(pct: number, centerText: string): string {
  const r = 40;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(4, Math.min(100, pct));
  const offset = c * (1 - clamped / 100);
  return `<svg class="mkt-glow-ring" width="104" height="104" viewBox="0 0 104 104" aria-hidden="true">
    <defs>
      <linearGradient id="mktRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#8b5cf6"/>
        <stop offset="52%" stop-color="#2563eb"/>
        <stop offset="100%" stop-color="#06b6d4"/>
      </linearGradient>
    </defs>
    <circle class="mgr-track" cx="52" cy="52" r="${r}" fill="none" stroke-width="8.5"/>
    <circle class="mgr-val" cx="52" cy="52" r="${r}" fill="none" stroke="url(#mktRingGrad)" stroke-width="8.5" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" transform="rotate(-90 52 52)"/>
    <text class="mgr-txt" x="52" y="57" text-anchor="middle">${esc(centerText)}</text>
  </svg>`;
}

/** Top-right Master Box curved concave notch holding a solid black circular badge. */
function masterNotch(val: string, unit: string, ariaLabel: string): string {
  return `<div class="jc-notch mkt-notch" aria-label="${esc(ariaLabel)}" title="${esc(ariaLabel)}"><span class="jc-time-circle"><b>${esc(val)}</b><small>${esc(unit)}</small></span></div>`;
}

/** Promoted job banner in 3 sizes (hero, half, strip) × 4 rich saturated gradients, backed by real live D1 jobs. */
function promotedBanner(
  j: ListRow,
  size: 'hero' | 'half' | 'strip',
  palette: 'violet' | 'magenta' | 'emerald' | 'indigo',
  now: number
): string {
  const href = jobPath(j);
  const isRemote = Boolean(j.remote || j.arrangement === 'remote');
  const cLabel = j.country ? countryName.get(j.country) ?? j.country : '';
  const agoParts = shortAgoParts(j.posted_at, now);
  const co = companyInitials(j.company);
  const hasVisa = j.visa === 'offered';

  if (size === 'strip') {
    return `<article class="promo-banner promo-strip promo-grad-${palette}">
      <span class="promo-orb promo-orb-a" aria-hidden="true"></span>
      <span class="promo-orb promo-orb-b" aria-hidden="true"></span>
      <span class="promo-grain" aria-hidden="true"></span>
      <div class="promo-strip-inner">
        <span class="promo-co-logo" aria-hidden="true">${esc(co.letters)}</span>
        <div class="promo-strip-copy">
          <div class="promo-kicker-row">
            <span class="promo-label">Promoted</span>
            ${hasVisa ? '<span class="promo-visa-tag">VISA SPONSORED</span>' : ''}
            ${isRemote ? '<span class="promo-mode-tag">REMOTE</span>' : ''}
            <span class="promo-co-name">${esc(j.company)}</span>
          </div>
          <h3 class="promo-title"><a href="${esc(href)}">${esc(j.title)}</a></h3>
        </div>
        <div class="promo-strip-loc">${jobCircleFlags(j.country, isRemote, cLabel, 22)}<span>${esc(placeOf(j))}</span></div>
        <a class="promo-cta" href="${esc(href)}">View role →</a>
      </div>
    </article>`;
  }

  return `<article class="promo-banner promo-${size} promo-grad-${palette}">
    <span class="promo-orb promo-orb-a" aria-hidden="true"></span>
    <span class="promo-orb promo-orb-b" aria-hidden="true"></span>
    <span class="promo-grain" aria-hidden="true"></span>
    ${masterNotch(agoParts.val, agoParts.unit, `Posted ${agoParts.full}`)}
    <div class="promo-body">
      <div class="promo-top-row">
        <span class="promo-co-logo" aria-hidden="true">${esc(co.letters)}</span>
        <div class="promo-meta-head">
          <span class="promo-co-name">${esc(j.company)}</span>
          <div class="promo-tags-row">
            <span class="promo-label">Promoted</span>
            ${hasVisa ? '<span class="promo-visa-tag">VISA SPONSORED</span>' : ''}
            ${isRemote ? '<span class="promo-mode-tag">REMOTE</span>' : j.arrangement === 'hybrid' ? '<span class="promo-mode-tag">HYBRID</span>' : ''}
          </div>
        </div>
      </div>
      <h3 class="promo-title"><a href="${esc(href)}">${esc(j.title)}</a></h3>
      <div class="promo-foot">
        <div class="promo-loc">${jobCircleFlags(j.country, isRemote, cLabel, 24)}<span>${esc(placeOf(j))}</span></div>
        <a class="promo-cta" href="${esc(href)}">View role →</a>
      </div>
    </div>
  </article>`;
}

export async function market(env: Env): Promise<Response> {
  const now = Date.now();
  const [s, visaFeatured] = await Promise.all([stats(env), newest(env, { visa: true, limit: 4 })]);

  // Top up from real live jobs if fewer than 4 visa-tagged listings exist (never invent data)
  let featuredJobs: ListRow[] = [...visaFeatured];
  if (featuredJobs.length < 4) {
    const more = await newest(env, { limit: 6 });
    const seen = new Set(featuredJobs.map((x) => x.id));
    for (const r of more) {
      if (!seen.has(r.id)) {
        featuredJobs.push(r);
        seen.add(r.id);
      }
      if (featuredJobs.length >= 4) break;
    }
  }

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

  // Daily velocity chart data (up to 14 real days)
  const dayRows = [...s.perDay].slice(-14);
  const maxDayRaw = Math.max(1, ...dayRows.map(([, n]) => n));
  const yCeiling = Math.max(10, Math.ceil(maxDayRaw / 100) * 100);
  const avgDay = dayRows.length ? Math.round(dayRows.reduce((acc, [, n]) => acc + n, 0) / dayRows.length) : 0;
  const peakRow = dayRows.reduce<[string, number]>((best, cur) => (cur[1] > best[1] ? cur : best), dayRows[0] ?? ['', 0]);
  const peakDelta = avgDay ? Math.round(((peakRow[1] - avgDay) / avgDay) * 100) : 0;

  const svgW = 1000;
  const svgH = 210;
  const dayVals = dayRows.map(([, n]) => n);
  const nDays = Math.max(1, dayVals.length);

  const pts: [number, number][] = dayVals.map((n, i) => {
    const x = ((i + 0.5) / nDays) * svgW;
    const y = svgH - (Math.min(n, yCeiling) / yCeiling) * (svgH - 22) - 10;
    return [x, y];
  });
  const mainPath = smoothBezierPath(pts, 10, svgH - 10);
  const areaPath = pts.length
    ? `${mainPath} L${pts[pts.length - 1][0].toFixed(2)},${svgH} L${pts[0][0].toFixed(2)},${svgH} Z`
    : '';
  const yTicks = [yCeiling, Math.round(yCeiling / 2), 0];

  const allCountries = s.byCountry.filter(([c]) => countryName.has(c));
  const topSixCountries = allCountries.slice(0, 6);
  const maxTopSix = Math.max(1, ...topSixCountries.map(([, n]) => n));
  const topMarketCode = topSixCountries[0]?.[0] ?? '—';

  const header = `<header class="mkt-head">
  <div class="mkt-head-copy">
    <div class="mkt-head-top">${newToday(s.new24h)}</div>
    <h1 class="mkt-h1">Global job market, live</h1>
    <p class="mkt-lead">Real-time hiring velocity, work arrangement split, and visa sponsorship density captured directly from employer careers pages every 15 minutes.</p>
  </div>
  <div class="mkt-head-actions">
    <a class="mkt-btn-outline" href="/jobs/visa-sponsorship">Visa-sponsored roles</a>
    <a class="mkt-btn-solid" href="/">Browse live jobs →</a>
  </div>
</header>`;

  // Row 1: Master Box Snapshot (with curved notch + liquid merging circles + glowing ring)
  //      + Frosted Glass Vertical Pill-Bars (Open roles vs visa sponsorship + dark tooltips)
  const heroBento = `<section class="mkt-top-bento" aria-label="Market pulse overview">
  <article class="mkt-master-card tone-2 mkt-pulse-card">
    ${masterNotch(`${s.windowDays}d`, 'live', `Rolling ${s.windowDays}-day live window`)}
    <div class="mkt-pulse-head">
      <div class="mkt-pulse-copy">
        <span class="mkt-kicker">Live market snapshot</span>
        <div class="mkt-pulse-big">${fmt(s.total)}</div>
        <p class="mkt-pulse-sub">${fmt(s.companies)} employers hiring across ${allCountries.length} countries${s.updated ? ` · updated ${esc(ago(s.updated))}` : ''}</p>
      </div>
      <div class="mkt-ring-box" title="${salaryPct}% of listings publish salary bands">
        ${glowingRing(salaryPct, `${salaryPct}%`)}
        <span class="mkt-ring-cap">Salary listed</span>
      </div>
    </div>

    <div class="mkt-liquid-wrap" role="group" aria-label="Live market share breakdown">
      <svg class="mkt-liquid-bridges" viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="liqBridgeA" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="#dbeafe" stop-opacity="0.72"/>
            <stop offset="50%" stop-color="#818cf8" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#6366f1" stop-opacity="0.78"/>
          </linearGradient>
          <linearGradient id="liqBridgeB" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stop-color="#6366f1" stop-opacity="0.78"/>
            <stop offset="50%" stop-color="#60a5fa" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#dbeafe" stop-opacity="0.72"/>
          </linearGradient>
        </defs>
        <path d="M168 58 C192 72, 208 72, 232 58 L232 122 C208 108, 192 108, 168 122 Z" fill="url(#liqBridgeA)"/>
        <path d="M368 58 C392 72, 408 72, 432 58 L432 122 C408 108, 392 108, 368 122 Z" fill="url(#liqBridgeB)"/>
      </svg>
      <a class="mkt-liq-orb mkt-liq-side" href="/jobs/visa-sponsorship">
        <span class="mkt-liq-pct">${visaPct}%</span>
        <strong class="mkt-liq-num">${fmt(s.visa)}</strong>
        <span class="mkt-liq-lbl">Visa stated</span>
      </a>
      <a class="mkt-liq-orb mkt-liq-center" href="/?remote=1">
        <span class="mkt-liq-pct">${remotePct}%</span>
        <strong class="mkt-liq-num">${fmt(s.remote)}</strong>
        <span class="mkt-liq-lbl">Remote-eligible</span>
      </a>
      <a class="mkt-liq-orb mkt-liq-side" href="/">
        <span class="mkt-liq-pct">${salaryPct}%</span>
        <strong class="mkt-liq-num">${fmt(s.salary)}</strong>
        <span class="mkt-liq-lbl">Salary listed</span>
      </a>
    </div>

    <div class="mkt-mode-strip">
      <div class="mkt-mode-meta">
        <span class="mkt-mode-k">Work arrangement</span>
        <span class="mkt-mode-vals">
          <span><i class="mm-dot mm-dot-rem"></i>Remote <b>${remoteShare}%</b></span>
          <span><i class="mm-dot mm-dot-hyb"></i>Hybrid <b>${hybridShare}%</b></span>
          <span><i class="mm-dot mm-dot-ons"></i>On-site <b>${onsiteShare}%</b></span>
        </span>
      </div>
      <div class="mkt-eq-track" role="img" aria-label="Work mode mix: Remote ${remoteShare}%, Hybrid ${hybridShare}%, On-site ${onsiteShare}%">
        <span class="mkt-eq-seg mkt-eq-rem" style="width:${Math.max(remoteShare ? 4 : 0, remoteShare)}%"></span>
        <span class="mkt-eq-seg mkt-eq-hyb" style="width:${Math.max(hybridShare ? 4 : 0, hybridShare)}%"></span>
        <span class="mkt-eq-seg mkt-eq-ons" style="width:${Math.max(onsiteShare ? 4 : 0, onsiteShare)}%"></span>
      </div>
    </div>
  </article>

  <article class="mkt-master-card tone-5 mkt-bars-card">
    ${masterNotch(topMarketCode, '#1 hub', `Top hiring market: ${countryName.get(topMarketCode) ?? topMarketCode}`)}
    <div class="mkt-bars-head">
      <div>
        <span class="mkt-kicker">Top hiring markets</span>
        <h2 class="mkt-card-h">Open roles vs visa sponsorship</h2>
      </div>
      <div class="mkt-bar-legend">
        <span><i class="mbl-sw mbl-sw-total"></i>Total open</span>
        <span><i class="mbl-sw mbl-sw-visa"></i>Visa share</span>
      </div>
    </div>

    ${
      topSixCountries.length
        ? `<div class="mkt-pill-bars" role="list" aria-label="Top hiring markets comparison">
            ${topSixCountries
              .map(([c, n, v], idx) => {
                const hTot = Math.max(16, Math.round((n / maxTopSix) * 100));
                const visaOfTotal = n ? Math.round((v / n) * 100) : 0;
                const hVisaInner = v ? Math.max(12, Math.min(100, visaOfTotal)) : 0;
                const label = countryName.get(c) ?? c;
                return `<a class="mkt-pb-col${idx === 0 ? ' is-featured' : ''}" role="listitem" href="/jobs/in/${countrySlug(c)}" style="--tot:${hTot}%;--visa:${hVisaInner}%" aria-label="${esc(label)}: ${fmt(n)} open roles, ${fmt(v)} visa-sponsored (${visaOfTotal}%)">
                  <span class="mkt-pb-tooltip" role="tooltip">
                    <strong>${esc(label)}</strong>
                    <span>${fmt(n)} open · ${fmt(v)} visa (${visaOfTotal}%)</span>
                  </span>
                  <div class="mkt-pb-stage">
                    <span class="mkt-pb-capsule">
                      <span class="mkt-pb-dot" aria-hidden="true"></span>
                      ${hVisaInner ? '<span class="mkt-pb-visa-layer"></span>' : ''}
                    </span>
                  </div>
                  <div class="mkt-pb-foot">
                    ${circleFlag(c, 26, label)}
                    <strong class="mkt-pb-code">${esc(c)}</strong>
                    <span class="mkt-pb-num">${fmt(n)}</span>
                  </div>
                </a>`;
              })
              .join('')}
          </div>`
        : '<p class="mkt-empty-card">Market bars populate automatically after the next 15-minute sync.</p>'
    }
  </article>
</section>`;

  // Frosted Glass Canvas Stage (pale periwinkle-lavender gradient backdrop with floating frosted glass panels)
  const velocityPanel = `<section class="mkt-trend-card" data-vel-chart data-avg="${avgDay}" data-series='${esc(JSON.stringify(dayRows))}'>
  <div class="mkt-trend-head">
    <div class="mkt-trend-title-wrap">
      <span class="mkt-trend-kicker">Hiring velocity · real daily history</span>
      <h2 class="mkt-trend-h">Daily hiring velocity</h2>
      <div class="mkt-trend-hero-stat">
        <strong class="mkt-trend-big" data-ro-val>${fmt(peakRow[1])}</strong>
        <span class="mkt-trend-unit">roles on <b data-ro-date>${esc(peakRow[0] || '—')}</b></span>
        <span class="mkt-trend-delta" data-ro-delta>${avgDay ? `${peakDelta >= 0 ? '+' : ''}${peakDelta}% vs avg` : '—'}</span>
      </div>
    </div>
    <div class="mkt-trend-tools">
      <div class="mkt-trend-avg">
        <span>Daily average</span>
        <strong data-ro-avg>${fmt(avgDay)} / day</strong>
      </div>
      <div class="mkt-glass-seg" role="group" aria-label="Chart range">
        <button type="button" class="mkt-glass-seg-btn" data-vel-range="7">7D</button>
        <button type="button" class="mkt-glass-seg-btn active" data-vel-range="14">14D</button>
      </div>
    </div>
  </div>
  ${
    dayRows.length
      ? `<div class="mkt-curve-shell">
          <div class="mkt-curve-y" aria-hidden="true" data-wave-yticks>
            ${yTicks.map((v) => `<span>${fmt(v)}</span>`).join('')}
          </div>
          <div class="mkt-curve-body">
            <div class="mkt-curve-plot">
              <div class="mkt-curve-grid" aria-hidden="true"><i></i><i></i><i></i></div>
              <svg class="mkt-curve-svg" viewBox="0 0 ${svgW} ${svgH}" preserveAspectRatio="none" aria-hidden="true" data-wave-svg>
                <defs>
                  <linearGradient id="mktWhiteArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#ffffff" stop-opacity="0.34"/>
                    <stop offset="100%" stop-color="#ffffff" stop-opacity="0.0"/>
                  </linearGradient>
                </defs>
                <path data-wave-area d="${areaPath}" fill="url(#mktWhiteArea)"/>
                <path data-wave-line d="${mainPath}" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
              </svg>
              <div class="mkt-curve-hits" role="list" data-wave-hits>
                ${dayRows
                  .map(([d, n], idx) => {
                    const isPeak = d === peakRow[0];
                    const pctY = Math.max(4, Math.min(96, ((Math.min(n, yCeiling) / yCeiling) * (svgH - 22) + 10) / svgH * 100));
                    return `<button type="button" class="mkt-curve-hit${isPeak ? ' is-active' : ''}" role="listitem" data-vel-idx="${idx}" data-date="${esc(d)}" data-val="${n}" aria-label="${esc(d)}: ${fmt(n)} roles">
                      <span class="mkt-hit-tip" aria-hidden="true">${fmt(n)}</span>
                      <span class="mkt-hit-stem" aria-hidden="true"></span>
                      <span class="mkt-hit-node" style="bottom:${pctY.toFixed(2)}%" aria-hidden="true"></span>
                    </button>`;
                  })
                  .join('')}
              </div>
            </div>
            <div class="mkt-curve-x" data-wave-xaxis>
              ${dayRows
                .map(([d], idx) => {
                  const isPeak = d === peakRow[0];
                  return `<span class="mkt-cx-lbl${isPeak ? ' is-active' : ''}" data-x-idx="${idx}">${esc(d.slice(5))}</span>`;
                })
                .join('')}
            </div>
          </div>
        </div>`
      : '<p class="mkt-trend-empty">Daily hiring counts populate automatically after the next 15-minute sync.</p>'
  }
</section>`;

  const maxCountry = Math.max(1, ...allCountries.map(([, n]) => n));
  const countriesPanel = `<section class="mkt-glass-panel mkt-matrix-panel" data-country-matrix>
  <div class="mkt-panel-head mkt-matrix-head">
    <div>
      <h2 class="mkt-panel-title">Country hiring &amp; sponsorship index</h2>
      <p class="mkt-panel-sub">Translucent bars reflect real open volume; the brighter gradient layer shows stated visa sponsorship. Click any country to browse roles.</p>
    </div>
    <div class="mkt-matrix-tools">
      <div class="mkt-grad-search">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
        <input type="search" placeholder="Filter country…" aria-label="Filter countries" data-matrix-search>
      </div>
      <div class="mkt-frosted-seg" role="group" aria-label="Sort countries">
        <button type="button" class="mkt-fseg-btn active" data-matrix-sort="total">Most roles</button>
        <button type="button" class="mkt-fseg-btn" data-matrix-sort="visa">Most visa</button>
        <button type="button" class="mkt-fseg-btn" data-matrix-sort="rate">Visa %</button>
      </div>
    </div>
  </div>

  ${
    allCountries.length
      ? `<div class="mkt-table-head" aria-hidden="true">
          <span>#</span>
          <span>Country</span>
          <span>Open volume &amp; visa share</span>
          <span class="mkt-num-col">Open roles</span>
          <span class="mkt-num-col">Visa roles</span>
          <span class="mkt-num-col">Visa %</span>
        </div>
        <ul class="mkt-matrix-list" data-matrix-list>
          ${allCountries
            .map(([c, n, v], idx) => {
              const totalPct = Math.max(5, Math.round((n / maxCountry) * 100));
              const visaRate = n ? Math.round((v / n) * 100) : 0;
              const visaInsidePct = v ? Math.max(8, Math.min(100, visaRate)) : 0;
              const label = countryName.get(c) ?? c;
              const guide = guideByCode.get(c);
              return `<li class="mkt-m-row${idx >= 12 ? ' is-extra' : ''}" data-name="${esc(label.toLowerCase())}" data-total="${n}" data-visa="${v}" data-rate="${visaRate}">
                <a class="mkt-m-link" href="/jobs/in/${countrySlug(c)}">
                  <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
                  <span class="mkt-m-country">
                    ${circleFlag(c, 32, label)}
                    <span class="mkt-m-cname">
                      <strong>${esc(label)}</strong>
                      ${guide ? '<small class="mkt-m-guide-txt">Visa guide available</small>' : ''}
                    </span>
                  </span>
                  <span class="mkt-m-bar-cell">
                    <span class="mkt-pill-track" aria-hidden="true">
                      <span class="mkt-pill-total" style="width:${totalPct}%">
                        ${visaInsidePct ? `<span class="mkt-pill-visa" style="width:${visaInsidePct}%"></span>` : ''}
                      </span>
                    </span>
                    <span class="mkt-row-tip" role="tooltip">${esc(label)}: ${fmt(n)} open · ${fmt(v)} visa (${visaRate}%)</span>
                  </span>
                  <strong class="mkt-m-num"><small class="mkt-mob-k">Open</small>${fmt(n)}</strong>
                  <span class="mkt-m-visa"><small class="mkt-mob-k">Visa</small>${v ? fmt(v) : '—'}</span>
                  <span class="mkt-m-rate"><small class="mkt-mob-k">Share</small>${v ? `${visaRate}%` : '—'}</span>
                </a>
              </li>`;
            })
            .join('')}
        </ul>
        <p class="mkt-empty-filter" data-matrix-empty hidden>No countries match your filter. Try a different name or clear the search.</p>
        ${allCountries.length > 12 ? `<div class="mkt-more-bar"><button type="button" class="mkt-btn-outline mkt-more-btn" data-matrix-toggle>Show all ${allCountries.length} countries</button></div>` : ''}`
      : '<p class="mkt-empty-filter">No country totals yet. Data refreshes every 15 minutes.</p>'
  }
</section>`;

  const topSponsors = s.topVisaCompanies.slice(0, 12);
  const maxSponsor = Math.max(1, ...topSponsors.map(([, v]) => v));
  const sponsorsPanel = `<section class="mkt-glass-panel mkt-co-panel" data-co-panel>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Top visa-sponsoring employers</h2>
      <p class="mkt-panel-sub">Companies explicitly stating visa sponsorship in active listings.</p>
    </div>
    <div class="mkt-grad-search mkt-search-sm">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
      <input type="search" placeholder="Find company…" aria-label="Filter sponsoring employers" data-co-search>
    </div>
  </div>
  ${
    topSponsors.length
      ? `<ul class="mkt-co-list" data-co-list>${topSponsors
          .map(([co, v], idx) => {
            const pct = Math.max(8, Math.round((v / maxSponsor) * 100));
            const ini = companyInitials(co);
            return `<li class="mkt-co-row" data-name="${esc(co.toLowerCase())}">
  <a class="mkt-co-link" href="/jobs/visa-sponsorship?company=${encodeURIComponent(co)}">
    <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
    <span class="mkt-co-avatar mkt-av-${ini.tone}" aria-hidden="true">${esc(ini.letters)}</span>
    <strong class="mkt-co-name">${esc(co)}</strong>
    <span class="mkt-co-pill-track" aria-hidden="true"><span class="mkt-co-pill-fill mkt-co-pill-visa" style="width:${pct}%"></span></span>
    <span class="mkt-co-stat"><strong>${fmt(v)}</strong><small>visa</small></span>
  </a>
</li>`;
          })
          .join('')}</ul>
        <p class="mkt-empty-filter" data-co-empty hidden>No sponsoring employers match your filter.</p>`
      : '<p class="mkt-empty-filter">No sponsored employer totals yet.</p>'
  }
</section>`;

  const topCos = s.topCompanies.slice(0, 12);
  const maxCo = Math.max(1, ...topCos.map(([, n]) => n));
  const companiesPanel = `<section class="mkt-glass-panel mkt-co-panel" data-co-panel>
  <div class="mkt-panel-head">
    <div>
      <h2 class="mkt-panel-title">Most active hiring employers</h2>
      <p class="mkt-panel-sub">Highest open-role volume across direct company careers pages.</p>
    </div>
    <div class="mkt-grad-search mkt-search-sm">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/></svg>
      <input type="search" placeholder="Find company…" aria-label="Filter active employers" data-co-search>
    </div>
  </div>
  ${
    topCos.length
      ? `<ul class="mkt-co-list" data-co-list>${topCos
          .map(([co, n, v], idx) => {
            const pct = Math.max(8, Math.round((n / maxCo) * 100));
            const ini = companyInitials(co);
            return `<li class="mkt-co-row" data-name="${esc(co.toLowerCase())}">
  <a class="mkt-co-link" href="/?company=${encodeURIComponent(co)}">
    <span class="mkt-m-idx">${String(idx + 1).padStart(2, '0')}</span>
    <span class="mkt-co-avatar mkt-av-${ini.tone}" aria-hidden="true">${esc(ini.letters)}</span>
    <strong class="mkt-co-name">${esc(co)}</strong>
    <span class="mkt-co-pill-track" aria-hidden="true"><span class="mkt-co-pill-fill mkt-co-pill-open" style="width:${pct}%"></span></span>
    <span class="mkt-co-stat"><strong>${fmt(n)}</strong><small>${v ? `${fmt(v)} visa` : 'open'}</small></span>
  </a>
</li>`;
          })
          .join('')}</ul>
        <p class="mkt-empty-filter" data-co-empty hidden>No employers match your filter.</p>`
      : '<p class="mkt-empty-filter">No company totals yet.</p>'
  }
</section>`;

  // Promoted Job Banners (3 sizes: Full-width hero, 2× Half-width cards, Slim strip — backed by real D1 listings)
  const promoSection = featuredJobs.length
    ? `<section class="mkt-promo-section" aria-label="Featured promoted roles">
  <div class="mkt-promo-head">
    <div>
      <span class="mkt-kicker">Featured spotlights</span>
      <h2 class="mkt-panel-title">Live promoted visa roles</h2>
      <p class="mkt-panel-sub">Real direct-employer roles rendered across our three saturated promoted banner formats: full-width hero, half-width cards, and slim row strip.</p>
    </div>
    <a class="mkt-btn-outline" href="/jobs/visa-sponsorship">All visa roles →</a>
  </div>
  <div class="promo-stack">
    ${promotedBanner(featuredJobs[0], 'hero', 'violet', now)}
    ${
      featuredJobs.length >= 3
        ? `<div class="promo-half-grid">
            ${promotedBanner(featuredJobs[1], 'half', 'magenta', now)}
            ${promotedBanner(featuredJobs[2], 'half', 'emerald', now)}
          </div>`
        : featuredJobs[1]
          ? promotedBanner(featuredJobs[1], 'half', 'magenta', now)
          : ''
    }
    ${featuredJobs[3] ? promotedBanner(featuredJobs[3], 'strip', 'indigo', now) : ''}
  </div>
</section>`
    : '';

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
  <div class="mkt-glass-stage">
    ${velocityPanel}
    ${countriesPanel}
    <div class="mkt-co-grid">${sponsorsPanel}${companiesPanel}</div>
  </div>
  ${promoSection}
  <p class="mkt-footnote">Counts reflect direct listings indexed on MadeVisa over the last ${s.windowDays} days, refreshed every 15 minutes.</p>
</div>`,
  });
}
