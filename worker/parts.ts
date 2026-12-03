// Shared building blocks: country names, standard 2-column job cards, horizontal visa-route strips, and live stat badges.

import { allCountries } from '../fetcher/lib/countries';
import { REQUIREMENT_LABEL, ROUTE_KIND_LABEL, visaGuides } from '../content/visa/index';
import { jobCircleFlags } from '../shared/flags';
import { jobPath, slugify } from '../shared/jobs';
import { esc, fmt, icon } from './html';
import type { ListRow } from './db';

export const countryName = new Map(allCountries.map((c) => [c.code, c.name]));
countryName.set('GB', 'United Kingdom');
countryName.set('US', 'United States');
export const countryBySlug = new Map(allCountries.map((c) => [slugify(c.name), c.code]));
countryBySlug.set('united-kingdom', 'GB');
countryBySlug.set('uk', 'GB');
countryBySlug.set('united-states', 'US');
countryBySlug.set('usa', 'US');
export const countrySlug = (code: string) => slugify(countryName.get(code) ?? code);
export const guideByCode = new Map(visaGuides.map((g) => [g.code, g]));

export type VisaRouteBrief = {
  slug: string;
  country: string;
  visaName: string;
  kind: string;
  validity: string;
  prText: string;
  reqs: string[];
  leadsToPR: boolean;
  routeCount: number;
};

/** Compact route summary per country code for Visa Jobs horizontal route strips (server & client). */
export const visaRouteBriefs: Record<string, VisaRouteBrief> = Object.fromEntries(
  visaGuides.map((g) => {
    const primary = g.routes.find((r) => r.kind === 'work' && r.leadsToPR) ?? g.routes[0];
    const prText =
      g.prYears === null
        ? 'Varies by route'
        : g.prYears === 0
          ? 'PR on arrival (select routes)'
          : `PR in ~${g.prYears} yrs`;
    return [
      g.code,
      {
        slug: g.slug,
        country: g.name,
        visaName: primary?.name ?? 'Work permit',
        kind: primary ? (ROUTE_KIND_LABEL[primary.kind] ?? primary.kind) : 'Work permit',
        validity: primary?.validity ?? 'Employer-tied',
        prText,
        reqs: (primary?.requires ?? []).slice(0, 2).map((k) => REQUIREMENT_LABEL[k] ?? k),
        leadsToPR: Boolean(primary?.leadsToPR),
        routeCount: g.routes.length,
      },
    ];
  })
);

export function placeOf(j: { city: string | null; country: string | null; remote: number }): string {
  const c = j.country ? countryName.get(j.country) ?? j.country : '';
  const parts = [j.city && j.city !== c ? j.city : '', c].filter(Boolean);
  if (!parts.length) return j.remote ? 'Remote' : 'Several locations';
  return parts.join(', ') + (j.remote ? ' · remote' : '');
}

/** Badges after a job title. */
export const NEW_HOURS = 6;

export function isNewJob(postedAt?: string, now = Date.now()): boolean {
  return Boolean(postedAt && now - Date.parse(postedAt) < NEW_HOURS * 3600_000);
}

export function badges(j: { visa: string | null; remote: number; arrangement?: string | null; posted_at?: string }, now = Date.now()): string {
  const b: string[] = [];
  if (isNewJob(j.posted_at, now)) b.push('<span class="tag tag-new" title="Posted in the last 6 hours">NEW</span>');
  if (j.visa === 'offered') b.push('<span class="tag tag-visa" title="The ad says the company sponsors visas">VISA</span>');
  if (j.remote || j.arrangement === 'remote') b.push('<span class="tag tag-remote">REMOTE</span>');
  else if (j.arrangement === 'hybrid') b.push('<span class="tag">HYBRID</span>');
  return b.join('');
}

const COPY_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

/** Compact timing for the top-right solid black circle badge (e.g., 45m / ago, 3h / ago, 2d / ago). */
export function shortAgoParts(iso: string | number, now = Date.now()): { val: string; unit: string; full: string } {
  const t = typeof iso === 'number' ? iso : Date.parse(iso);
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 3600) {
    const m = Math.max(1, Math.round(s / 60));
    return { val: `${m}m`, unit: 'ago', full: `${m} min ago` };
  }
  if (s < 86400) {
    const h = Math.round(s / 3600);
    return { val: `${h}h`, unit: 'ago', full: `${h} h ago` };
  }
  const d = Math.max(1, Math.round(s / 86400));
  return { val: `${d}d`, unit: 'ago', full: d === 1 ? '1 day ago' : `${d} days ago` };
}

function notchBadge(iso: string | number, now = Date.now()): string {
  const t = shortAgoParts(iso, now);
  return `<div class="jc-notch" aria-label="Posted ${esc(t.full)}" title="Posted ${esc(t.full)}"><span class="jc-time-circle"><b>${esc(t.val)}</b><small>${esc(t.unit)}</small></span></div>`;
}

/** Unnumbered 2-column job cards with BP-inspired top-right cutout notch, solid black timing circle, varied dreamy gradient tones, prominent position title, company below, inline flag/remote icon, and bold View role CTA. */
export function jobList(rows: ListRow[], _start = 0, now = Date.now()): string {
  if (!rows.length) return '<p class="empty">No jobs here yet. The list refreshes every day.</p>';
  return `<ul class="joblist">${rows
    .map((j, idx) => {
      const fresh = isNewJob(j.posted_at, now);
      const hasVisa = j.visa === 'offered';
      const isRemote = Boolean(j.remote || j.arrangement === 'remote');
      const tags = badges(j, now);
      const href = jobPath(j);
      const cLabel = j.country ? countryName.get(j.country) ?? j.country : '';
      return `<li class="job-card tone-${idx % 6}${fresh ? ' is-new' : ''}${hasVisa ? ' has-visa' : ''}" data-href="${esc(href)}">
  ${notchBadge(j.posted_at, now)}
  <div class="jc-head">
    ${tags ? `<div class="jc-tags">${tags}</div>` : ''}
    <h3 class="jc-title"><a class="jl-t" href="${esc(href)}">${esc(j.title)}</a></h3>
  </div>
  <div class="jc-meta">
    <p class="jc-company"><b class="jc-co">${esc(j.company)}</b></p>
    <p class="jc-loc">${jobCircleFlags(j.country, isRemote, cLabel, 24)}<span class="jc-place">${esc(placeOf(j))}</span></p>
  </div>
  <div class="jc-actions">
    <a class="jc-pill-btn" href="${esc(href)}">View role</a>
    <button type="button" class="jc-ico-btn" data-copy="${esc(href)}" title="Copy job link" aria-label="Copy link for ${esc(j.title)}">${COPY_ICON}</button>
  </div>
</li>`;
    })
    .join('')}</ul>`;
}

/** Distinct horizontal relocation-corridor strips exclusively for /jobs/visa-sponsorship showing role + needed visa + relocation route with top-right notched timing circle. */
export function visaJobList(rows: ListRow[], now = Date.now()): string {
  if (!rows.length) return '<p class="empty">No visa-sponsored roles here yet. The list refreshes every 15 minutes.</p>';
  return `<ul class="visa-list">${rows
    .map((j, idx) => {
      const fresh = isNewJob(j.posted_at, now);
      const isRemote = Boolean(j.remote || j.arrangement === 'remote');
      const tags = badges(j, now);
      const href = jobPath(j);
      const cLabel = j.country ? countryName.get(j.country) ?? j.country : '';
      const brief = j.country ? visaRouteBriefs[j.country] : undefined;
      const neededVisa = brief ? brief.visaName : isRemote ? 'Remote / Digital Nomad or EOR' : 'Employer-sponsored work permit';
      const routeMeta = brief
        ? `${brief.prText} · ${brief.validity}`
        : isRemote
          ? 'Location-flexible sponsorship · Verify tax residency'
          : 'Confirm national work permit requirements with employer';
      const reqLine = brief && brief.reqs.length ? brief.reqs.join(' · ') : 'Direct sponsorship stated in listing';
      const routeHref = brief ? `/destinations/${brief.slug}` : '/destinations';
      const routeLinkLabel = brief ? `${brief.country} visa guide (${brief.routeCount} routes) →` : 'Explore 21 country visa guides →';

      return `<li class="visa-strip-card tone-${idx % 6}${fresh ? ' is-new' : ''}" data-href="${esc(href)}">
  ${notchBadge(j.posted_at, now)}
  <div class="vs-role">
    <div class="vs-role-top">
      ${tags ? `<div class="jc-tags vs-tags">${tags}</div>` : ''}
      <h3 class="jc-title vs-title"><a class="jl-t" href="${esc(href)}">${esc(j.title)}</a></h3>
    </div>
    <p class="jc-company"><b class="jc-co">${esc(j.company)}</b></p>
    <p class="jc-loc">${jobCircleFlags(j.country, isRemote, cLabel, 24)}<span class="jc-place">${esc(placeOf(j))}</span></p>
  </div>
  <div class="vs-route-panel">
    <div class="vs-route-row">
      <span class="vs-k">Needed visa</span>
      <strong class="vs-visa-name">${esc(neededVisa)}</strong>
    </div>
    <div class="vs-route-row">
      <span class="vs-k">Relocation route</span>
      <span class="vs-route-val">${esc(routeMeta)}</span>
    </div>
    <p class="vs-route-reqs">${esc(reqLine)}</p>
    <a class="vs-guide-link" href="${esc(routeHref)}">${esc(routeLinkLabel)}</a>
  </div>
  <div class="vs-actions">
    <a class="jc-pill-btn vs-cta" href="${esc(href)}">View role</a>
    <button type="button" class="jc-ico-btn" data-copy="${esc(href)}" title="Copy job link" aria-label="Copy link for ${esc(j.title)}">${COPY_ICON}</button>
  </div>
</li>`;
    })
    .join('')}</ul>`;
}

export function countryOptions(byCountry: [string, number, number][], selected = ''): string {
  return [
    '<option value="">All countries</option>',
    ...byCountry
      .filter(([c]) => countryName.has(c))
      .sort((a, b) => countryName.get(a[0])!.localeCompare(countryName.get(b[0])!))
      .map(([c, n]) => `<option value="${c}"${c === selected ? ' selected' : ''}>${esc(countryName.get(c))} (${fmt(n)})</option>`),
  ].join('');
}

export const visaWord = (v: string | null) =>
  v === 'offered'
    ? `${icon('ok')} <span><b>Offered</b> — the ad says the company sponsors or supports visas.</span>`
    : v === 'not_offered'
      ? `${icon('error')} <span><b>Not offered</b> — the ad asks for an existing right to work.</span>`
      : `${icon('help')} <span><b>Not stated</b> — the ad doesn’t say. Ask the company before applying.</span>`;

/** Single-line dynamic & interactive 24-hour counter with green animated number. */
export function newToday(n: number, label = 'new jobs in the last 24 hours'): string {
  return `<div class="new24" data-live-counter tabindex="0" title="Updated every 15 minutes"><span class="new24-ico-wrap" aria-hidden="true"><svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2 11 13"/><path d="m22 2-7 20-4-9-9-4 20-7Z"/></svg></span><b class="new24-n" data-count-up="${n}">+${fmt(n)}</b><span class="new24-l">${esc(label)}</span></div>`;
}
