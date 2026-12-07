import { ago, arrowCircle, button, dialog, esc, layout, SITE } from '../html';
import { job, sameCompany, type Env, type JobRow } from '../db';
import { jobCircleFlags } from '../../shared/flags';
import { jobPath, JOB_ID_RE } from '../../shared/jobs';
import { countryName, countrySlug, guideByCode, isNewJob, jobList, shortAgoParts } from '../parts';

const JD_ICONS = {
  location:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10.5" r="7.5" fill="currentColor" fill-opacity="0.08"/><path d="M12 18v3.2M12 6.8a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4Z"/><circle cx="12" cy="10.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
  mode:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12.5" rx="2.5" fill="currentColor" fill-opacity="0.08"/><path d="M9.5 4.5v12.5M3 10.5h6.5M13.5 9h4M13.5 12.5h2.5M7.5 20.5h9"/></svg>',
  visa:
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="2.8" width="15" height="18.4" rx="2.6" fill="currentColor" fill-opacity="0.08"/><circle cx="12" cy="10" r="3.4"/><path d="M8.8 10h6.4M12 6.6v6.8M8.5 16.8h7"/></svg>',
  briefcase:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 7V5.2A2.2 2.2 0 0 1 10.7 3h2.6a2.2 2.2 0 0 1 2.2 2.2V7"/><rect x="3" y="7" width="18" height="13.5" rx="2.6" fill="currentColor" fill-opacity="0.08"/><path d="M3 13h18M10.5 13v2.4h3V13"/></svg>',
  team:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8.5" y="3.2" width="7" height="5.6" rx="1.6" fill="currentColor" fill-opacity="0.1"/><rect x="3" y="15.2" width="7" height="5.6" rx="1.6" fill="currentColor" fill-opacity="0.08"/><rect x="14" y="15.2" width="7" height="5.6" rx="1.6" fill="currentColor" fill-opacity="0.08"/><path d="M12 8.8v3.2M6.5 15.2v-1.7a1.5 1.5 0 0 1 1.5-1.5h8a1.5 1.5 0 0 1 1.5 1.5v1.7"/></svg>',
  level:
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="14" width="4.2" height="6.5" rx="1.2" fill="currentColor" fill-opacity="0.08"/><rect x="9.9" y="9.5" width="4.2" height="11" rx="1.2" fill="currentColor" fill-opacity="0.08"/><rect x="16.3" y="4.5" width="4.2" height="16" rx="1.2" fill="currentColor" fill-opacity="0.12"/></svg>',
  careers:
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="currentColor" fill-opacity="0.08"/><path d="M3 8.8h18M9.5 14.8l5-5M11 9.8h3.5v3.5"/></svg>',
  copy:
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  company:
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="3.5" width="11" height="17" rx="1.8"/><path d="M15 9.5h3.5A1.5 1.5 0 0 1 20 11v9.5M8 8h3M8 12h3M8 16h3M2.5 20.5h19"/></svg>',
  plane:
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z"/></svg>',
  arrow:
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
};

function toneOf(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return h % 6;
}

type WorkMode = 'remote' | 'hybrid' | 'onsite';

/** Single canonical work-mode resolver so Location & Work Mode tags never contradict each other. */
function resolveWorkMode(j: JobRow): { mode: WorkMode | null; label: string; badge: string; isRemote: boolean } {
  const arr = (j.arrangement ?? '').toLowerCase();
  if (arr === 'remote') return { mode: 'remote', label: 'Remote', badge: 'REMOTE', isRemote: true };
  if (arr === 'hybrid') return { mode: 'hybrid', label: 'Hybrid', badge: 'HYBRID', isRemote: false };
  if (arr === 'onsite' || arr === 'on-site') return { mode: 'onsite', label: 'On-site', badge: 'ON-SITE', isRemote: false };
  if (j.remote) return { mode: 'remote', label: 'Remote', badge: 'REMOTE', isRemote: true };
  return { mode: null, label: '', badge: '', isRemote: false };
}

function cleanLocation(j: JobRow, cLabel: string, isRemote: boolean): string {
  const city = j.city && j.city.toLowerCase() !== cLabel.toLowerCase() ? j.city : '';
  const parts = [city, cLabel].filter(Boolean);
  if (parts.length) return parts.join(', ');
  if (j.location && !/^remote$/i.test(j.location.trim())) return j.location.trim();
  return isRemote ? 'Location flexible' : 'Multiple locations';
}

type ParsedSalary = {
  raw: string;
  canToggle: boolean;
  yearlyText: string;
  monthlyText: string;
  currencyNote: string;
  defaultPeriod: 'yearly' | 'monthly';
};

/** Parse real employer-stated salary strings for the Yearly / Monthly (before tax) switch without inventing numbers. */
function parseSalary(raw: string): ParsedSalary {
  const cleaned = raw.trim();
  const lower = cleaned.toLowerCase();
  // Never divide hourly/daily/weekly rates into bogus yearly or monthly figures.
  if (/(\/\s*h(ou)?r|\bper\s+hour\b|\bhourly\b|\/\s*day|\bper\s+day\b|\bdaily\b|\/\s*wk|\bweekly\b)/i.test(lower)) {
    return { raw: cleaned, canToggle: false, yearlyText: cleaned, monthlyText: cleaned, currencyNote: 'Employer stated', defaultPeriod: 'yearly' };
  }

  const isMonthly = /(\/\s*mo(nth)?\b|\bper\s+month\b|\bmonthly\b)/i.test(lower);

  // Detect currency symbol or ISO code from the actual string.
  let prefix = '';
  let suffix = '';
  if (cleaned.includes('€') || /\bEUR\b/i.test(cleaned)) {
    prefix = '€';
    if (/\bEUR\b/i.test(cleaned)) suffix = ' EUR';
  } else if (cleaned.includes('£') || /\bGBP\b/i.test(cleaned)) {
    prefix = '£';
  } else if (/\bCAD\b|CA\$/i.test(cleaned)) {
    prefix = 'CA$';
  } else if (/\bAUD\b|A\$/i.test(cleaned)) {
    prefix = 'A$';
  } else if (/\bSGD\b|S\$/i.test(cleaned)) {
    prefix = 'S$';
  } else if (/\bCHF\b/i.test(cleaned)) {
    prefix = 'CHF ';
  } else if (/\bSEK\b/i.test(cleaned)) {
    suffix = ' SEK';
  } else if (/\bJPY\b|¥/i.test(cleaned)) {
    prefix = '¥';
  } else if (cleaned.includes('$') || /\bUSD\b/i.test(cleaned)) {
    prefix = '$';
    if (/\bUSD\b/i.test(cleaned)) suffix = ' USD';
  }

  // Extract 1 or 2 monetary amounts (supports 90.400, 143,100, 120k, 95.5k).
  const matches = cleaned.match(/\d{1,3}(?:[.,]\d{3})+|\d+(?:\.\d+)?\s*[kK]\b|\d{4,7}/g) ?? [];
  const nums: number[] = [];
  for (const m of matches.slice(0, 2)) {
    const t = m.trim();
    if (/[kK]$/.test(t)) {
      const n = parseFloat(t.slice(0, -1)) * 1000;
      if (Number.isFinite(n)) nums.push(n);
    } else if (/^\d{1,3}(?:\.\d{3})+$/.test(t)) {
      nums.push(Number(t.replace(/\./g, '')));
    } else if (/^\d{1,3}(?:,\d{3})+$/.test(t)) {
      nums.push(Number(t.replace(/,/g, '')));
    } else {
      const n = Number(t.replace(/[^\d.]/g, ''));
      if (Number.isFinite(n)) nums.push(n);
    }
  }

  if (!nums.length) {
    return { raw: cleaned, canToggle: false, yearlyText: cleaned, monthlyText: cleaned, currencyNote: 'Employer stated', defaultPeriod: 'yearly' };
  }

  const yearlyNums = isMonthly ? nums.map((n) => Math.round(n * 12)) : nums.map((n) => Math.round(n));
  const minVal = Math.min(...yearlyNums);
  const maxVal = Math.max(...yearlyNums);

  // Sanity guard so non-annual numbers (e.g. equity shares or tiny typos) fall back to raw display.
  if (minVal < 6000 || maxVal > 2_000_000 || (!prefix && !suffix)) {
    return { raw: cleaned, canToggle: false, yearlyText: cleaned, monthlyText: cleaned, currencyNote: 'Employer stated', defaultPeriod: 'yearly' };
  }

  const fmtAmt = (n: number) => `${prefix}${Math.round(n).toLocaleString('en-US')}${suffix}`;
  const monthlyNums = isMonthly ? nums.map((n) => Math.round(n)) : yearlyNums.map((n) => Math.round(n / 12));

  const yearlyText = yearlyNums.length >= 2 && yearlyNums[0] !== yearlyNums[1] ? `${fmtAmt(yearlyNums[0])} – ${fmtAmt(yearlyNums[1])}` : fmtAmt(yearlyNums[0]);
  const monthlyText =
    monthlyNums.length >= 2 && monthlyNums[0] !== monthlyNums[1] ? `${fmtAmt(monthlyNums[0])} – ${fmtAmt(monthlyNums[1])}` : fmtAmt(monthlyNums[0]);

  return {
    raw: cleaned,
    canToggle: true,
    yearlyText,
    monthlyText,
    currencyNote: 'Before tax · Employer stated',
    defaultPeriod: isMonthly ? 'monthly' : 'yearly',
  };
}

type FreshnessInfo = {
  tier: 'hot' | 'warm' | 'steady' | 'cool';
  pct: number;
  label: string;
  detail: string;
};

/** Feature 4: Freshness ring computed strictly from real posted_at timestamp. */
function freshnessOf(postedAt: string, now = Date.now()): FreshnessInfo {
  const ms = Math.max(0, now - Date.parse(postedAt));
  const hours = ms / 3_600_000;
  if (hours < 6) return { tier: 'hot', pct: 96, label: 'Just landed', detail: 'Posted under 6 hours ago' };
  if (hours < 24) return { tier: 'hot', pct: 86, label: 'Fresh today', detail: 'Posted in the last 24 hours' };
  if (hours < 72) return { tier: 'warm', pct: 68, label: 'Active window', detail: 'Posted within the last 3 days' };
  if (hours < 168) return { tier: 'steady', pct: 48, label: 'Open this week', detail: 'Checked live every 15 minutes' };
  return { tier: 'cool', pct: 28, label: 'Still open', detail: 'Verified live on careers page' };
}

/** /jobs/<company>/<title>-<id> and the old one-part form /jobs/<slug>-<id>. */
export async function jobPage(env: Env, url: URL, lastSegment: string): Promise<Response> {
  const id = lastSegment.split('-').pop() ?? '';
  const j = JOB_ID_RE.test(id) ? await job(env, id) : null;
  if (!j) return closed(env, url);
  const canonical = jobPath(j);
  if (decodeURIComponent(url.pathname) !== canonical) return Response.redirect(`${url.origin}${canonical}`, 301);

  const now = Date.now();
  const guide = j.country ? guideByCode.get(j.country) : undefined;
  const cLabel = j.country ? countryName.get(j.country) ?? j.country : '';
  const fresh = isNewJob(j.posted_at, now);
  const work = resolveWorkMode(j);
  const place = cleanLocation(j, cLabel, work.isRemote);
  const timing = shortAgoParts(j.posted_at, now);
  const freshness = freshnessOf(j.posted_at, now);
  const tone = toneOf(j.id || j.title);

  const host = (() => {
    try {
      return new URL(j.url).hostname.replace(/^www\./, '');
    } catch {
      return 'company site';
    }
  })();

  const routeCode = j.country ? j.country.toUpperCase() : work.isRemote ? 'REM' : 'INT';
  const postedDate = j.posted_at ? j.posted_at.slice(0, 10) : '';

  // Consistent, non-contradictory hero tags
  const heroTags: string[] = [];
  if (fresh) heroTags.push('<span class="tag tag-new" title="Posted in the last 6 hours">NEW</span>');
  if (j.visa === 'offered') heroTags.push('<span class="tag tag-visa" title="The ad says the company sponsors visas">VISA SPONSORSHIP</span>');
  if (work.badge) {
    const modeCls = work.mode === 'remote' ? ' tag-remote' : '';
    heroTags.push(`<span class="tag${modeCls}">${esc(work.badge)}</span>`);
  }

  const applyBtn = (where: string, extraCls = '') =>
    `<a class="btn-apply jd-apply-btn ${extraCls}" href="${esc(j.url)}" target="_blank" rel="noopener nofollow" data-apply="${where}"><span class="btn-apply-text"><span>Apply directly</span><small>on ${esc(host)}</small></span>${arrowCircle()}</a>`;

  const crumbs = `<nav class="job-crumbs jd-crumbs" aria-label="Breadcrumb">
    <a href="/">← All jobs</a>
    ${cLabel && j.country ? `<span aria-hidden="true">/</span><a href="/jobs/in/${countrySlug(j.country)}">${esc(cLabel)}</a>` : ''}
    <span aria-hidden="true">/</span>
    <a href="/?company=${encodeURIComponent(j.company)}">${esc(j.company)}</a>
  </nav>`;

  // Feature 2: One-time passport visa ink stamp (only when sponsorship is explicitly offered)
  const visaStamp =
    j.visa === 'offered'
      ? `<div class="jd-visa-stamp" role="img" aria-label="Visa sponsorship stated on employer listing">
          <div class="jd-stamp-ring">
            <span class="jd-stamp-top">VISA SPONSORSHIP</span>
            <strong class="jd-stamp-mid">${esc(routeCode)} · OFFERED</strong>
            <span class="jd-stamp-bot">STATED BY EMPLOYER</span>
          </div>
        </div>`
      : '';

  // Feature 1: Concept 1 — First-Class Boarding Pass Ticket Hero with Tear-Off Apply Stub
  const boardingPassHero = `<section class="jd-bp tone-${tone}${fresh ? ' is-new' : ''}" data-bp-ticket>
    <div class="jc-notch jd-notch" aria-label="Posted ${esc(timing.full)}" title="Posted ${esc(timing.full)}">
      <span class="jc-time-circle jd-time-circle jd-fresh-halo-${freshness.tier}"><b>${esc(timing.val)}</b><small>${esc(timing.unit)}</small></span>
    </div>

    <div class="jd-bp-grid">
      <div class="jd-bp-main">
        <div class="jd-bp-kicker-row">
          <span class="jd-bp-route">
            ${JD_ICONS.plane}
            <span>BOARDING PASS</span>
            <span class="jd-bp-sep" aria-hidden="true">·</span>
            <strong>${esc(routeCode)}</strong>
          </span>
          ${heroTags.length ? `<span class="jd-tags">${heroTags.join('')}</span>` : ''}
        </div>

        <div class="jd-bp-identity">
          <a class="jd-company-link" href="/?company=${encodeURIComponent(j.company)}">${esc(j.company)}</a>
          <span class="jd-loc-inline">${jobCircleFlags(j.country, work.isRemote, cLabel, 24)}<span>${esc(place)}</span></span>
        </div>

        <h1 class="jd-title">${esc(j.title)}</h1>

        <div class="jd-bp-strip">
          <div class="jd-bp-field">
            <span class="jd-bp-fk">Destination</span>
            <strong class="jd-bp-fv">${esc(place)}</strong>
          </div>
          ${
            work.label
              ? `<div class="jd-bp-field">
            <span class="jd-bp-fk">Work mode</span>
            <strong class="jd-bp-fv">${esc(work.label)}</strong>
          </div>`
              : ''
          }
          <div class="jd-bp-field">
            <span class="jd-bp-fk">Posted</span>
            <strong class="jd-bp-fv">${esc(ago(j.posted_at, now))}</strong>
          </div>
          <div class="jd-bp-field jd-bp-field-host">
            <span class="jd-bp-fk">Careers page</span>
            <strong class="jd-bp-fv jd-host-val" title="${esc(host)}">${esc(host)}</strong>
          </div>
        </div>

        ${visaStamp}
      </div>

      <div class="jd-bp-perf" aria-hidden="true">
        <span class="jd-perf-cut jd-perf-top"></span>
        <span class="jd-perf-line"></span>
        <span class="jd-perf-cut jd-perf-bot"></span>
      </div>

      <div class="jd-bp-stub" data-bp-stub>
        <div class="jd-stub-top">
          <span class="jd-stub-k">TEAR-OFF APPLY STUB</span>
          <span class="jd-stub-host" title="${esc(host)}">${JD_ICONS.careers}<span>${esc(host)}</span></span>
        </div>

        <div class="jd-stub-cta">
          <a class="btn-apply jd-apply-btn jd-tear-btn" href="${esc(j.url)}" target="_blank" rel="noopener nofollow" data-apply="boarding-stub" data-tear-trigger>
            <span class="btn-apply-text">
              <span>Apply directly</span>
              <small>Tear stub · opens ${esc(host)}</small>
            </span>
            ${arrowCircle()}
          </a>
        </div>

        <div class="jd-stub-sec">
          <button class="jd-sec-btn" type="button" data-copy="${esc(SITE + canonical)}">${JD_ICONS.copy}<span>Copy link</span></button>
          <a class="jd-sec-btn" href="/?company=${encodeURIComponent(j.company)}">${JD_ICONS.company}<span>More at ${esc(j.company)}</span></a>
        </div>

        <div class="jd-stub-barcode" aria-hidden="true">
          <div class="jd-bars"></div>
          <span>DIRECT EMPLOYER · ${esc(postedDate || 'LIVE')}</span>
        </div>
      </div>
    </div>
  </section>`;

  // Feature 3: Salary Orb (ONLY rendered when real salary exists on the job listing)
  const parsedSalary = j.salary ? parseSalary(j.salary) : null;
  const salaryOrbCard = parsedSalary
    ? `<section class="jd-spot-card jd-orb-card" aria-label="Compensation">
        <div class="jd-spot-head">
          <span class="jd-spot-k">Compensation</span>
          ${
            parsedSalary.canToggle
              ? `<div class="jd-period-switch" role="group" aria-label="Salary period" data-salary-switch>
                  <button type="button" class="jd-ps-btn${parsedSalary.defaultPeriod === 'yearly' ? ' on' : ''}" data-period="yearly" aria-pressed="${parsedSalary.defaultPeriod === 'yearly'}">Yearly</button>
                  <button type="button" class="jd-ps-btn${parsedSalary.defaultPeriod === 'monthly' ? ' on' : ''}" data-period="monthly" aria-pressed="${parsedSalary.defaultPeriod === 'monthly'}">Monthly</button>
                </div>`
              : ''
          }
        </div>
        <div class="jd-orb-stage">
          <div class="jd-orb-blob tone-${tone}" aria-hidden="true"></div>
          <div class="jd-orb-readout">
            <strong class="jd-orb-amount" data-salary-value data-yearly="${esc(parsedSalary.yearlyText)}" data-monthly="${esc(parsedSalary.monthlyText)}">${esc(
              parsedSalary.defaultPeriod === 'monthly' ? parsedSalary.monthlyText : parsedSalary.yearlyText
            )}</strong>
            <span class="jd-orb-sub" data-salary-sub data-yearly-sub="Per year · Before tax" data-monthly-sub="Per month · Before tax (est. ÷ 12)">${
              parsedSalary.canToggle ? (parsedSalary.defaultPeriod === 'monthly' ? 'Per month · Before tax' : 'Per year · Before tax') : 'Before tax · Employer stated'
            }</span>
          </div>
        </div>
        <p class="jd-spot-foot">Listed directly by ${esc(j.company)} as “${esc(parsedSalary.raw)}”.</p>
      </section>`
    : '';

  // Spotlight Visa Card (ONLY rendered when employer stated visa sponsorship or right-to-work)
  const visaSpotCard =
    j.visa === 'offered' || j.visa === 'not_offered'
      ? `<section class="jd-spot-card jd-visa-card${j.visa === 'offered' ? ' is-offered' : ' is-restricted'}" aria-label="Visa sponsorship">
          <div class="jd-spot-head">
            <span class="jd-spot-k">${j.visa === 'offered' ? 'Visa sponsorship' : 'Work authorization'}</span>
            <span class="jd-visa-pill">${j.visa === 'offered' ? 'Stated on listing' : 'Required locally'}</span>
          </div>
          <div class="jd-visa-body">
            <span class="jd-visa-ico" aria-hidden="true">${JD_ICONS.visa}</span>
            <div>
              <strong class="jd-visa-title">${j.visa === 'offered' ? 'Sponsorship offered' : 'Existing right to work required'}</strong>
              <p class="jd-visa-copy">${
                j.visa === 'offered'
                  ? `${esc(j.company)} states visa sponsorship or relocation support in this listing. Final eligibility always depends on national immigration rules — never guaranteed.`
                  : `The listing asks candidates to hold existing work authorization${cLabel ? ` in ${esc(cLabel)}` : ''}. Confirm details directly with ${esc(j.company)}.`
              }</p>
            </div>
          </div>
          ${
            guide
              ? `<a class="jd-spot-link" href="/destinations/${esc(guide.slug)}">Read ${esc(guide.name)} work visa guide ${JD_ICONS.arrow}</a>`
              : `<p class="jd-spot-foot">Source: employer job ad on ${esc(host)}.</p>`
          }
        </section>`
      : '';

  const spotlightCount = (salaryOrbCard ? 1 : 0) + (visaSpotCard ? 1 : 0);
  const spotlightRow =
    spotlightCount > 0
      ? `<div class="jd-spotlight${spotlightCount === 1 ? ' jd-spotlight-single' : ''}">${salaryOrbCard}${visaSpotCard}</div>`
      : '';

  // Secondary metadata luggage tags (only concrete real facts; Careers page lives cleanly in hero & sticky card)
  const secondaryFacts: { icon: string; label: string; value: string }[] = [];
  if (j.location && j.location.trim().toLowerCase() !== place.toLowerCase()) {
    secondaryFacts.push({ icon: JD_ICONS.location, label: 'Office / Region', value: j.location.trim() });
  }
  if (j.employment) secondaryFacts.push({ icon: JD_ICONS.briefcase, label: 'Contract', value: j.employment });
  if (j.experience) secondaryFacts.push({ icon: JD_ICONS.level, label: 'Level', value: j.experience });
  if (j.department) secondaryFacts.push({ icon: JD_ICONS.team, label: 'Team', value: j.department });

  const manifestStrip = secondaryFacts.length
    ? `<section class="jd-manifest" aria-label="Role details">
        ${secondaryFacts
          .map(
            (f) => `<div class="jd-fact">
          <span class="jd-fact-ico" aria-hidden="true">${f.icon}</span>
          <div class="jd-fact-txt">
            <span class="jd-fact-k">${esc(f.label)}</span>
            <strong class="jd-fact-v">${esc(f.value)}</strong>
          </div>
        </div>`
          )
          .join('')}
      </section>`
    : '';

  const rawDesc = j.description
    ? j.description.replace(/<a /g, '<a rel="nofollow noopener" target="_blank" ')
    : `<p>The full job description is hosted directly on <b>${esc(j.company)}</b>’s careers page. Click <b>Apply directly</b> to read every detail and apply.</p>`;

  const descSection = `<article class="jd-article">
    <header class="jd-article-head">
      <h2>Role description</h2>
      <span class="jd-article-date">Posted ${esc(ago(j.posted_at, now))}${postedDate ? ` · ${esc(postedDate)}` : ''}</span>
    </header>
    <div class="jd-prose notepad" id="job-desc">${rawDesc}</div>
    <footer class="jd-apply-footer tone-${tone}">
      <div class="jd-apply-footer-copy">
        <span class="jd-footer-kicker">Direct company application</span>
        <h3>Apply for ${esc(j.title)} at ${esc(j.company)}</h3>
      </div>
      <div class="jd-apply-footer-actions">
        ${applyBtn('bottom')}
      </div>
    </footer>
  </article>`;

  const visaStrip = guide
    ? `<a class="jd-visa-strip" href="/destinations/${esc(guide.slug)}">
      <div class="jd-visa-strip-l">
        ${jobCircleFlags(guide.code, false, guide.name, 36)}
        <div>
          <strong>Relocating to ${esc(guide.name)}?</strong>
          <span>${esc(guide.blurb)}</span>
        </div>
      </div>
      <span class="jd-visa-strip-go">Explore ${esc(guide.name)} work visas ${JD_ICONS.arrow}</span>
    </a>`
    : '';

  // Feature 4: Sticky Side Panel with Freshness Ring + Flight Summary + Quick Actions
  const ringR = 25;
  const ringC = Number((2 * Math.PI * ringR).toFixed(2));
  const ringOffset = Number((ringC * (1 - freshness.pct / 100)).toFixed(2));

  const primaryGuideRoute = guide?.routes.find((r) => r.kind === 'work') ?? guide?.routes[0];

  const stickySide = `<aside class="jd-side" aria-label="Role summary and direct apply">
    <div class="jd-flight-card">
      <div class="jd-fresh-block jd-fresh-${freshness.tier}">
        <div class="jd-fresh-ring" aria-hidden="true">
          <svg width="62" height="62" viewBox="0 0 62 62">
            <circle class="jd-fr-track" cx="31" cy="31" r="${ringR}" fill="none" stroke-width="4.5"/>
            <circle class="jd-fr-arc" cx="31" cy="31" r="${ringR}" fill="none" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="${ringC}" stroke-dashoffset="${ringOffset}" transform="rotate(-90 31 31)"/>
          </svg>
          <span class="jd-fr-val"><b>${esc(timing.val)}</b><small>${esc(timing.unit)}</small></span>
        </div>
        <div class="jd-fresh-copy">
          <span class="jd-fresh-k">Listing freshness</span>
          <strong>${esc(freshness.label)}</strong>
          <span>${esc(freshness.detail)}</span>
        </div>
      </div>

      <dl class="jd-side-dl">
        <div><dt>Company</dt><dd><a href="/?company=${encodeURIComponent(j.company)}">${esc(j.company)}</a></dd></div>
        <div><dt>Destination</dt><dd>${esc(place)}</dd></div>
        ${work.label ? `<div><dt>Work mode</dt><dd>${esc(work.label)}</dd></div>` : ''}
        ${j.visa === 'offered' ? `<div><dt>Visa</dt><dd class="jd-side-visa-ok">Sponsorship stated</dd></div>` : j.visa === 'not_offered' ? `<div><dt>Visa</dt><dd>Local right to work</dd></div>` : ''}
        ${parsedSalary ? `<div><dt>Compensation</dt><dd>${esc(parsedSalary.defaultPeriod === 'monthly' ? parsedSalary.monthlyText : parsedSalary.yearlyText)}</dd></div>` : ''}
        <div><dt>Careers page</dt><dd class="jd-host-cell" title="${esc(host)}"><a href="${esc(j.url)}" target="_blank" rel="noopener nofollow">${esc(host)}</a></dd></div>
      </dl>

      <div class="jd-side-actions">
        ${applyBtn('side', 'jd-side-apply')}
        <div class="jd-side-sec-row">
          <button class="jd-sec-btn" type="button" data-copy="${esc(SITE + canonical)}">${JD_ICONS.copy}<span>Copy link</span></button>
          <a class="jd-sec-btn" href="/?company=${encodeURIComponent(j.company)}">${JD_ICONS.company}<span>All roles</span></a>
        </div>
      </div>
    </div>

    ${
      guide && primaryGuideRoute
        ? `<div class="jd-side-guide">
            <div class="jd-sg-head">
              ${jobCircleFlags(guide.code, false, guide.name, 28)}
              <div>
                <span class="jd-sg-k">Country visa guide</span>
                <strong>${esc(guide.name)}</strong>
              </div>
            </div>
            <p class="jd-sg-route">Common route: <b>${esc(primaryGuideRoute.name)}</b></p>
            <p class="jd-sg-note">Guide overview only — verify official government criteria and employer eligibility.</p>
            <a class="jd-sg-link" href="/destinations/${esc(guide.slug)}">Open ${esc(guide.name)} visa guide ${JD_ICONS.arrow}</a>
          </div>`
        : ''
    }
  </aside>`;

  const others = await sameCompany(env, j.company, j.id, 6);
  const similar = others.length
    ? `<section class="jd-more-section">
      <div class="dest-region-head">
        <h2 class="dest-region-h">More open roles at ${esc(j.company)}</h2>
        <span class="dest-region-n">${others.length} open</span>
      </div>
      ${jobList(others)}
    </section>`
    : '';

  const mobileApplyBar = `<div class="mobile-apply-bar" role="region" aria-label="Apply for this role">
  <div class="mab-info">
    <strong class="mab-title">${esc(j.title)}</strong>
    <span class="mab-co">${esc(j.company)} · ${esc(host)}</span>
  </div>
  <a class="btn-apply mab-btn" href="${esc(j.url)}" target="_blank" rel="noopener nofollow" data-apply="mobile-sticky"><span>Apply now</span>${arrowCircle()}</a>
</div>`;

  const ld = jobPostingLd(j, canonical, work.isRemote);
  const crumbsLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Jobs abroad', item: `${SITE}/` },
      ...(cLabel && j.country
        ? [{ '@type': 'ListItem', position: 2, name: `Jobs in ${cLabel}`, item: `${SITE}/jobs/in/${countrySlug(j.country)}` }]
        : []),
      { '@type': 'ListItem', position: cLabel && j.country ? 3 : 2, name: `${j.title} at ${j.company}`, item: `${SITE}${canonical}` },
    ],
  };

  return layout({
    title: `${j.title} at ${j.company} — ${place} | MadeVisa`,
    description: `${j.title} at ${j.company}, ${place}.${j.visa === 'offered' ? ' Visa sponsorship stated.' : ''} Posted ${ago(j.posted_at, now)}. Read the role description and apply directly on the company’s site.`,
    path: canonical,
    active: '/',
    scripts: ['/js/job.js'],
    body: `<div class="jd-page">
      ${crumbs}
      ${boardingPassHero}
      <div class="jd-layout">
        <div class="jd-main">
          ${spotlightRow}
          ${manifestStrip}
          ${descSection}
          ${visaStrip}
        </div>
        ${stickySide}
      </div>
      ${similar}
    </div>${mobileApplyBar}`,
    jsonLd: [ld, crumbsLd],
  });
}

function jobPostingLd(j: JobRow, path: string, isRemote: boolean) {
  const plain = (j.description ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const ld: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'JobPosting',
    title: j.title,
    description: j.description || plain || j.title,
    identifier: { '@type': 'PropertyValue', name: j.company, value: j.id },
    datePosted: j.posted_at,
    validThrough: new Date(Date.parse(j.posted_at) + 45 * 86_400_000).toISOString(),
    hiringOrganization: { '@type': 'Organization', name: j.company },
    url: `${SITE}${path}`,
    directApply: true,
  };
  if (j.country || j.city) {
    ld.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', ...(j.city ? { addressLocality: j.city } : {}), ...(j.country ? { addressCountry: j.country } : {}) } };
  }
  if (isRemote) {
    ld.jobLocationType = 'TELECOMMUTE';
    if (j.country) ld.applicantLocationRequirements = { '@type': 'Country', name: countryName.get(j.country) ?? j.country };
  }
  if (j.employment) {
    const map: Record<string, string> = { 'Full time': 'FULL_TIME', 'Part time': 'PART_TIME', Internship: 'INTERN', 'Contract / Freelance': 'CONTRACTOR' };
    if (map[j.employment]) ld.employmentType = map[j.employment];
  }
  return ld;
}

/** A job that has closed (or an old link from before November 2026). 410 tells search engines it's gone. */
export async function closed(_env: Env, url: URL): Promise<Response> {
  const guess = decodeURIComponent(url.pathname.split('/')[2] ?? '').replace(/-/g, ' ');
  const body = `<div class="center-col">${dialog(
    'Job not found',
    'error',
    `<h1 class="dialog-h1">This job has closed</h1><p>The company took this job down, or it’s an old link. MadeVisa only keeps jobs that are still on the company’s page and were posted in the last two weeks.</p>`,
    `${guess && url.pathname.split('/').length > 3 ? button(`Jobs at “${esc(guess)}”`, `/?q=${encodeURIComponent(guess)}`) : ''}${button('Browse fresh jobs', '/', 'btn-default')}`
  )}</div>`;
  return layout({ title: 'This job has closed | MadeVisa', description: 'This job is no longer available.', path: url.pathname, body, noindex: true, status: 410, active: '/' });
}
