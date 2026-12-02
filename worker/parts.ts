// Pieces several pages share: country names, the Winamp-style job "playlist", job facts.

import { allCountries } from '../fetcher/lib/countries';
import { visaGuides } from '../content/visa/index';
import { jobPath, slugify } from '../shared/jobs';
import { ago, esc, fmt, icon } from './html';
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

export function placeOf(j: { city: string | null; country: string | null; remote: number }): string {
  const c = j.country ? countryName.get(j.country) ?? j.country : '';
  const parts = [j.city && j.city !== c ? j.city : '', c].filter(Boolean);
  if (!parts.length) return j.remote ? 'Remote' : 'Several locations';
  return parts.join(', ') + (j.remote ? ' · remote' : '');
}

/** Badges after a job title. */
export const NEW_HOURS = 6;

export function companyMonogram(name: string): string {
  const words = name.trim().split(/[\s&/.-]+/).filter(Boolean);
  if (!words.length) return 'MV';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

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

/** Unnumbered boxed job cards inspired by modern job boards. New jobs (< 6h) carry a red outline. */
export function jobList(rows: ListRow[], _start = 0, now = Date.now()): string {
  if (!rows.length) return '<p class="empty">No jobs here yet. The list refreshes every day.</p>';
  return `<ul class="joblist">${rows
    .map((j) => {
      const fresh = isNewJob(j.posted_at, now);
      const tags = badges(j, now);
      return `<li class="job-card${fresh ? ' is-new' : ''}">
  <div class="jc-top">
    <span class="jc-mono" aria-hidden="true">${esc(companyMonogram(j.company))}</span>
    <div class="jc-co-wrap"><span class="jc-co">${esc(j.company)}</span><span class="jc-when">${esc(ago(j.posted_at, now))}</span></div>
    ${tags ? `<div class="jc-tags">${tags}</div>` : ''}
  </div>
  <h3 class="jc-title"><a class="jl-t" href="${esc(jobPath(j))}">${esc(j.title)}</a></h3>
  <div class="jc-foot"><span class="jc-place">${esc(placeOf(j))}</span><span class="jc-go" aria-hidden="true">View role →</span></div>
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

/**
 * The highlighted "new in the last 24 hours" box (the site shows this instead of a total).
 * The rising-bars arrow is a decorative icon, not a chart of real numbers.
 */
export function newToday(n: number, label = 'new jobs in the last 24 hours'): string {
  return `<div class="new24"><span class="new24-ico-wrap" aria-hidden="true"><svg class="ico-glass" width="32" height="32" viewBox="0 0 24 24"><path d="M21.4 3.2c.6-.2 1.2.4 1 1l-5.6 16.4c-.3.9-1.5 1-2 .2l-3.4-5.1-5.6-2.4c-.9-.4-.8-1.7.1-2L21.4 3.2Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.35" stroke-linejoin="round"/><path d="M21 3.7 11.3 15.6l-1.5 4.4" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.9"/><path d="M19.8 4.9 6.6 11.7l4.3 1.9 8.9-8.7Z" fill="url(#lg-sheen)"/></svg></span><div><b class="new24-n">+${fmt(n)}</b><span class="new24-l">${esc(label)}</span></div></div>`;
}
