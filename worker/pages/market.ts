import { ago, esc, fmt, icon, layout } from '../html';
import { stats, type Env } from '../db';
import { countryName, countrySlug, newToday } from '../parts';
import { circleFlag } from '../../shared/flags';

export async function market(env: Env): Promise<Response> {
  const s = await stats(env);
  const share = (n: number) => (s.total ? Math.round((n / s.total) * 100) : 0);

  const visaPct = share(s.visa);
  const remotePct = share(s.remote);
  const salaryPct = share(s.salary);
  const noVisaPct = share(s.notVisa);

  const hero = `<section class="page-hero market-hero">
  <div class="page-hero-grid">
    <div class="page-hero-copy">
      <div class="hero-top-stat">${newToday(s.new24h)}</div>
      <h1 class="page-hero-h1">Live international job market &amp; sponsorship signals</h1>
      <p class="page-hero-lead">Real-time breakdown of direct company careers listings from the last ${s.windowDays} days — tracking which countries and employers actively state visa sponsorship, remote work, and salary ranges.${s.updated ? ` Updated ${esc(ago(s.updated))}.` : ''}</p>
      <div class="market-hero-actions">
        <a class="jc-pill-btn" href="/">Browse live roles</a>
        <a class="btn" href="/jobs/visa-sponsorship">Visa-sponsored corridor →</a>
      </div>
    </div>
    <div class="page-hero-visual">
      <img src="/assets/3d/hero_job_market.jpg" alt="3D architectural ascending frosted glass and brushed titanium data columns" width="960" height="540" referrerpolicy="no-referrer">
    </div>
  </div>
</section>`;

  const kpis = `<section class="kpi-strip market-kpis" aria-label="Listing signals">
  <div class="kpi-card">
    <span class="kpi-label">Visa sponsorship stated</span>
    <strong class="kpi-num">${visaPct}%</strong>
    <div class="kpi-bar"><span style="width:${Math.max(4, visaPct)}%"></span></div>
    <span class="kpi-sub">${fmt(s.visa)} roles explicitly state visa support</span>
  </div>
  <div class="kpi-card">
    <span class="kpi-label">Remote work offered</span>
    <strong class="kpi-num">${remotePct}%</strong>
    <div class="kpi-bar kpi-bar-remote"><span style="width:${Math.max(4, remotePct)}%"></span></div>
    <span class="kpi-sub">${fmt(s.remote)} remote-eligible international openings</span>
  </div>
  <div class="kpi-card">
    <span class="kpi-label">Salary shown in ad</span>
    <strong class="kpi-num">${salaryPct}%</strong>
    <div class="kpi-bar kpi-bar-accent"><span style="width:${Math.max(4, salaryPct)}%"></span></div>
    <span class="kpi-sub">${fmt(s.salary)} listings include compensation</span>
  </div>
  <div class="kpi-card">
    <span class="kpi-label">Local work right required</span>
    <strong class="kpi-num">${noVisaPct}%</strong>
    <div class="kpi-bar kpi-bar-muted"><span style="width:${Math.max(4, noVisaPct)}%"></span></div>
    <span class="kpi-sub">Most other ads don’t state visa status either way</span>
  </div>
</section>`;

  const dayRows = [...s.perDay].slice(-14);
  const maxDay = Math.max(1, ...dayRows.map(([, n]) => n));
  const velocityChart = dayRows.length
    ? `<section class="market-panel vel-panel">
  <div class="mp-head">
    <div>
      <h2 class="mp-title">Daily hiring velocity</h2>
      <p class="mp-sub">Fresh listings captured directly from company careers pages over the last ${dayRows.length} days.</p>
    </div>
    <span class="mp-meta">${fmt(s.total)} roles in ${s.windowDays}-day window</span>
  </div>
  <div class="vel-bars" role="list">
    ${dayRows
      .map(([d, n]) => {
        const h = Math.max(8, Math.round((n / maxDay) * 100));
        const shortDate = d.slice(5);
        return `<div class="vel-col" role="listitem" title="${esc(d)}: ${fmt(n)} jobs">
      <span class="vel-val">${fmt(n)}</span>
      <div class="vel-track"><div class="vel-fill" style="height:${h}%"></div></div>
      <span class="vel-day">${esc(shortDate)}</span>
    </div>`;
      })
      .join('')}
  </div>
</section>`
    : '';

  const topCountries = s.byCountry.slice(0, 20);
  const maxCountry = Math.max(1, ...topCountries.map(([, n]) => n));
  const countriesPanel = `<section class="market-panel">
  <div class="mp-head">
    <div>
      <h2 class="mp-title">Top hiring countries</h2>
      <p class="mp-sub">Open roles &amp; visa sponsorship share by destination.</p>
    </div>
  </div>
  ${
    topCountries.length
      ? `<ul class="rank-list">${topCountries
          .map(([c, n, v], idx) => {
            const pct = Math.max(4, Math.round((n / maxCountry) * 100));
            const label = countryName.get(c) ?? c;
            return `<li class="rank-row">
  <a class="rank-link" href="/jobs/in/${countrySlug(c)}">
    <span class="rank-idx">${String(idx + 1).padStart(2, '0')}</span>
    ${circleFlag(c, 24, label)}
    <span class="rank-name">${esc(label)}</span>
    <span class="rank-bar-wrap"><span class="rank-bar" style="width:${pct}%"></span></span>
    <strong class="rank-n">${fmt(n)}</strong>
    <span class="rank-extra">${v ? `${fmt(v)} visa (${Math.round((v / n) * 100)}%)` : '—'}</span>
  </a>
</li>`;
          })
          .join('')}</ul>`
      : '<p class="empty">No country counts yet. Data refreshes every 15 minutes.</p>'
  }
</section>`;

  const topSponsors = s.topVisaCompanies.slice(0, 15);
  const maxSponsor = Math.max(1, ...topSponsors.map(([, v]) => v));
  const sponsorsPanel = `<section class="market-panel">
  <div class="mp-head">
    <div>
      <h2 class="mp-title">Most visa-sponsored roles</h2>
      <p class="mp-sub">Employers actively stating sponsorship in their ads.</p>
    </div>
  </div>
  ${
    topSponsors.length
      ? `<ul class="rank-list">${topSponsors
          .map(([co, v], idx) => {
            const pct = Math.max(6, Math.round((v / maxSponsor) * 100));
            return `<li class="rank-row">
  <a class="rank-link" href="/jobs/visa-sponsorship?company=${encodeURIComponent(co)}">
    <span class="rank-idx">${String(idx + 1).padStart(2, '0')}</span>
    <span class="rank-name">${esc(co)}</span>
    <span class="rank-bar-wrap"><span class="rank-bar rank-bar-visa" style="width:${pct}%"></span></span>
    <strong class="rank-n">${fmt(v)}</strong>
    <span class="rank-extra">visa roles</span>
  </a>
</li>`;
          })
          .join('')}</ul>`
      : '<p class="empty">No sponsored employer totals yet.</p>'
  }
</section>`;

  const topCos = s.topCompanies.slice(0, 15);
  const maxCo = Math.max(1, ...topCos.map(([, n]) => n));
  const companiesPanel = `<section class="market-panel">
  <div class="mp-head">
    <div>
      <h2 class="mp-title">Companies hiring most</h2>
      <p class="mp-sub">Highest open-role volume across all direct boards.</p>
    </div>
  </div>
  ${
    topCos.length
      ? `<ul class="rank-list">${topCos
          .map(([co, n, v], idx) => {
            const pct = Math.max(6, Math.round((n / maxCo) * 100));
            return `<li class="rank-row">
  <a class="rank-link" href="/?company=${encodeURIComponent(co)}">
    <span class="rank-idx">${String(idx + 1).padStart(2, '0')}</span>
    <span class="rank-name">${esc(co)}</span>
    <span class="rank-bar-wrap"><span class="rank-bar" style="width:${pct}%"></span></span>
    <strong class="rank-n">${fmt(n)}</strong>
    <span class="rank-extra">${v ? `${fmt(v)} visa` : '—'}</span>
  </a>
</li>`;
          })
          .join('')}</ul>`
      : '<p class="empty">No company totals yet.</p>'
  }
</section>`;

  return layout({
    title: 'Job market, live — jobs abroad and visa sponsorship by country | MadeVisa',
    description: `Jobs from company careers pages: ${fmt(s.new24h)} new in the last 24 hours, which countries and companies hire most, how many state visa sponsorship (${visaPct}%), remote share and salary transparency. Updated every 15 minutes.`,
    path: '/job-market',
    active: '/job-market',
    body: `<div class="market-page">${hero}${kpis}${velocityChart}<div class="market-boards">${countriesPanel}<div class="market-boards-col">${sponsorsPanel}${companiesPanel}</div></div><p class="small center market-note">${icon('info')} Counts describe direct listings indexed on MadeVisa in the last ${s.windowDays} days, not an entire national economy.</p></div>`,
  });
}
