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

const CARD_ICONS = {
  new: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>',
  visa: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>',
  remote: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>',
  job: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  arrow: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
};

const TONES = ['t-indigo', 't-sky', 't-amber', 't-mint'] as const;

/** Unnumbered 2-column job cards modeled after clean SaaS tool cards: pastel icon, Space Mono title, 2-line meta, outlined pill CTA & dual circular icon buttons. */
export function jobList(rows: ListRow[], _start = 0, now = Date.now()): string {
  if (!rows.length) return '<p class="empty">No jobs here yet. The list refreshes every day.</p>';
  return `<ul class="joblist">${rows
    .map((j, idx) => {
      const fresh = isNewJob(j.posted_at, now);
      const hasVisa = j.visa === 'offered';
      const isRemote = Boolean(j.remote || j.arrangement === 'remote');
      const tags = badges(j, now);
      const href = jobPath(j);
      const tone = fresh ? 't-rose' : hasVisa ? 't-mint' : isRemote ? 't-sky' : TONES[idx % TONES.length];
      const ico = fresh ? CARD_ICONS.new : hasVisa ? CARD_ICONS.visa : isRemote ? CARD_ICONS.remote : CARD_ICONS.job;
      return `<li class="job-card${fresh ? ' is-new' : ''}${hasVisa ? ' has-visa' : ''}">
  <div class="jc-top">
    <span class="jc-badge-ico ${tone}" aria-hidden="true">${ico}</span>
    <div class="jc-top-r">${tags ? `<div class="jc-tags">${tags}</div>` : ''}<span class="jc-corner" aria-hidden="true">↗</span></div>
  </div>
  <h3 class="jc-title"><a class="jl-t" href="${esc(href)}">${esc(j.title)}</a></h3>
  <p class="jc-desc"><b class="jc-co">${esc(j.company)}</b> · <span class="jc-when">${esc(ago(j.posted_at, now))}</span><br><span class="jc-place">${esc(placeOf(j))}</span></p>
  <div class="jc-actions">
    <a class="jc-pill-btn" href="${esc(href)}">View role</a>
    <div class="jc-ico-group">
      <button type="button" class="jc-ico-btn" data-copy="${esc(href)}" title="Copy job link" aria-label="Copy link for ${esc(j.title)}">${CARD_ICONS.copy}</button>
      <a class="jc-ico-btn" href="${esc(href)}" title="Open role" aria-label="Open ${esc(j.title)}">${CARD_ICONS.arrow}</a>
    </div>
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

/**
 * The highlighted "new in the last 24 hours" box (the site shows this instead of a total).
 * The rising-bars arrow is a decorative icon, not a chart of real numbers.
 */
export function newToday(n: number, label = 'new jobs in the last 24 hours'): string {
  return `<div class="new24"><span class="new24-ico-wrap" aria-hidden="true"><svg class="ico-glass" width="32" height="32" viewBox="0 0 24 24"><path d="M21.4 3.2c.6-.2 1.2.4 1 1l-5.6 16.4c-.3.9-1.5 1-2 .2l-3.4-5.1-5.6-2.4c-.9-.4-.8-1.7.1-2L21.4 3.2Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.35" stroke-linejoin="round"/><path d="M21 3.7 11.3 15.6l-1.5 4.4" fill="none" stroke="#ffffff" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.9"/><path d="M19.8 4.9 6.6 11.7l4.3 1.9 8.9-8.7Z" fill="url(#lg-sheen)"/></svg></span><div><b class="new24-n">+${fmt(n)}</b><span class="new24-l">${esc(label)}</span></div></div>`;
}
