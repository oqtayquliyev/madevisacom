// The jobs board: downloads the whole list once (~250 KB compressed), then filters,
// searches and pages it in the browser — instant, and no database reads per search.

import { jobPath, type BoardList, type BoardRow } from '../shared/jobs';

const PAGE = 50;
const CACHE_KEY = 'mv:jobs';
const CACHE_MS = 10 * 60_000;
const BRAND_EMBLEM = '/assets/aistudio/Multicolored_Twisted_Loop_Emblem_1_ce7a51d1.png';

const board = document.getElementById('board');
const form = document.getElementById('filters') as HTMLFormElement | null;
const searchBtn = form?.querySelector('.btn-search') as HTMLButtonElement | null;
const searchBtnDefaultHtml = searchBtn?.innerHTML ?? '';
const list = document.getElementById('board-list');
const pager = document.getElementById('board-pager');
const count = document.getElementById('board-count');
const countWrap = document.getElementById('board-count-wrap');
const names: Record<string, string> = JSON.parse(document.getElementById('country-names')?.textContent || '{}');

const presetCountry = board?.dataset.country ?? '';
const presetVisa = board?.dataset.visa === '1';
let rows: BoardRow[] = [];
let page = Math.max(1, Number(new URLSearchParams(location.search).get('page')) || 1);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const fmt = (n: number) => n.toLocaleString('en-US');
const norm = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

function ago(sec: number): string {
  const s = Math.max(0, Date.now() / 1000 - sec);
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

function place(r: BoardRow): string {
  const c = r[3] ? names[r[3]] ?? r[3] : '';
  const parts = [r[4] && r[4] !== c ? r[4] : '', c].filter(Boolean);
  if (!parts.length) return r[5] ? 'Remote' : 'Several locations';
  return parts.join(', ') + (r[5] ? ' · remote' : '');
}

async function load(): Promise<BoardRow[]> {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) {
      const c = JSON.parse(raw) as { at: number; data: BoardList };
      if (Date.now() - c.at < CACHE_MS && c.data?.jobs) return c.data.jobs;
    }
  } catch {
    /* private mode / full storage */
  }
  const res = await fetch('/api/jobs.json');
  const data = (await res.json()) as BoardList;
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
  } catch {
    /* too big for this browser's storage — fine */
  }
  return data.jobs ?? [];
}

type Filters = { q: string; country: string; days: number; visa: boolean; remote: boolean; salary: boolean; company: string };

function read(): Filters {
  const f = new FormData(form!);
  return {
    q: String(f.get('q') ?? '').trim(),
    country: presetCountry || String(f.get('country') ?? ''),
    days: Number(f.get('days') || 0),
    visa: presetVisa || f.get('visa') === '1',
    remote: f.get('remote') === '1',
    salary: f.get('salary') === '1',
    company: String(f.get('company') ?? '').trim(),
  };
}

function apply(f: Filters): BoardRow[] {
  const words = norm(f.q).split(/\s+/).filter(Boolean);
  const since = f.days ? Date.now() / 1000 - f.days * 86400 : 0;
  const company = f.company.toLowerCase();
  return rows.filter((r) => {
    if (f.country && r[3] !== f.country) return false;
    if (f.visa && r[6] !== 1) return false;
    if (f.remote && !(r[5] === 1 || r[8] === 'remote')) return false;
    if (f.salary && r[9] !== 1) return false;
    if (since && r[7] < since) return false;
    if (company && r[2].toLowerCase() !== company) return false;
    if (words.length) {
      const hay = norm(`${r[1]} ${r[2]} ${r[4]} ${names[r[3]] ?? ''} ${r[5] ? 'remote' : ''}`);
      for (const w of words) if (!hay.includes(w)) return false;
    }
    return true;
  });
}

function isNew(sec: number): boolean {
  return Date.now() / 1000 - sec < 6 * 3600;
}

function badges(r: BoardRow): string {
  let b = '';
  if (isNew(r[7])) b += '<span class="tag tag-new" title="Posted in the last 6 hours">NEW</span>';
  if (r[6] === 1) b += '<span class="tag tag-visa" title="The ad says the company sponsors visas">VISA</span>';
  if (r[5] === 1 || r[8] === 'remote') b += '<span class="tag tag-remote">REMOTE</span>';
  else if (r[8] === 'hybrid') b += '<span class="tag">HYBRID</span>';
  return b;
}

const CARD_ICONS = {
  new: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 10-12h-7l0-8Z"/></svg>',
  visa: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18"/></svg>',
  remote: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/></svg>',
  job: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  copy: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>',
  arrow: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>',
};
const TONES = ['t-indigo', 't-sky', 't-amber', 't-mint'];

function render() {
  if (!form || !list || !pager) return;
  const f = read();
  const found = apply(f);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  page = Math.min(page, pages);
  const start = (page - 1) * PAGE;
  const slice = found.slice(start, start + PAGE);
  // The total isn't shown; the number appears only for a search or filter.
  const filtered = Boolean(f.q || (!presetCountry && f.country) || f.days || (!presetVisa && f.visa) || f.remote || f.salary || f.company);
  if (count) count.textContent = fmt(found.length);
  if (countWrap) countWrap.hidden = !filtered;

  list.innerHTML = slice.length
    ? `<ul class="joblist">${slice
        .map((r, idx) => {
          const href = jobPath({ id: r[0], title: r[1], company: r[2] });
          const fresh = isNew(r[7]);
          const hasVisa = r[6] === 1;
          const isRemote = r[5] === 1 || r[8] === 'remote';
          const tags = badges(r);
          const tone = fresh ? 't-rose' : hasVisa ? 't-mint' : isRemote ? 't-sky' : TONES[idx % TONES.length];
          const ico = fresh ? CARD_ICONS.new : hasVisa ? CARD_ICONS.visa : isRemote ? CARD_ICONS.remote : CARD_ICONS.job;
          return `<li class="job-card${fresh ? ' is-new' : ''}${hasVisa ? ' has-visa' : ''}">
  <div class="jc-top">
    <span class="jc-badge-ico ${tone}" aria-hidden="true">${ico}</span>
    <div class="jc-top-r">${tags ? `<div class="jc-tags">${tags}</div>` : ''}<span class="jc-corner" aria-hidden="true">↗</span></div>
  </div>
  <h3 class="jc-title"><a class="jl-t" href="${esc(href)}">${esc(r[1])}</a></h3>
  <p class="jc-desc"><b class="jc-co">${esc(r[2])}</b> · <span class="jc-when">${ago(r[7])}</span><br><span class="jc-place">${esc(place(r))}</span></p>
  <div class="jc-actions">
    <a class="jc-pill-btn" href="${esc(href)}">View role</a>
    <div class="jc-ico-group">
      <button type="button" class="jc-ico-btn" data-copy="${esc(href)}" title="Copy job link" aria-label="Copy link for ${esc(r[1])}">${CARD_ICONS.copy}</button>
      <a class="jc-ico-btn" href="${esc(href)}" title="Open role" aria-label="Open ${esc(r[1])}">${CARD_ICONS.arrow}</a>
    </div>
  </div>
</li>`;
        })
        .join('')}</ul>`
    : `<p class="empty">No jobs match. Try fewer words, another country, or untick a filter.</p>`;

  const btn = (label: string, to: number, off: boolean) =>
    `<button type="button" class="btn" data-page="${to}"${off ? ' disabled' : ''}>${label}</button>`;
  pager.innerHTML = `${btn('« Previous', page - 1, page === 1)}<span>${found.length ? `Page ${page}` : 'No jobs'}</span>${btn('Next »', page + 1, page === pages)}`;

  // Keep the address in step, so a search can be shared or bookmarked.
  const q = new URLSearchParams();
  if (f.q) q.set('q', f.q);
  if (!presetCountry && f.country) q.set('country', f.country);
  if (f.days) q.set('days', String(f.days));
  if (!presetVisa && f.visa) q.set('visa', '1');
  if (f.remote) q.set('remote', '1');
  if (f.salary) q.set('salary', '1');
  if (f.company) q.set('company', f.company);
  if (page > 1) q.set('page', String(page));
  const qs = q.toString();
  history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}`);
}

if (board && form && list && pager) {
  let timer = 0;
  const again = () => {
    page = 1;
    clearTimeout(timer);
    timer = window.setTimeout(render, 120);
  };
  form.addEventListener('input', again);
  form.addEventListener('change', again);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    page = 1;
    render();
  });
  pager.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-page]');
    if (!b || b.disabled) return;
    page = Number(b.dataset.page);
    render();
    board.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  const setLoading = (busy: boolean) => {
    if (!searchBtn) return;
    if (busy) {
      searchBtn.setAttribute('aria-busy', 'true');
      searchBtn.innerHTML = `<span>Syncing…</span><span class="btn-arrow btn-arrow-load" aria-hidden="true"><img class="mv-loader" src="${BRAND_EMBLEM}" width="20" height="20" alt="" referrerpolicy="no-referrer"></span>`;
    } else {
      searchBtn.removeAttribute('aria-busy');
      searchBtn.innerHTML = searchBtnDefaultHtml;
    }
  };
  setLoading(true);
  load()
    .then((r) => {
      rows = r;
      if (rows.length) render();
    })
    .catch(() => {
      /* the server-rendered list stays */
    })
    .finally(() => setLoading(false));
}
