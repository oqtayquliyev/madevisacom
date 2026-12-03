// The jobs board: downloads the whole list once (~250 KB compressed), then filters,
// searches and pages it in the browser — instant, and no database reads per search.

import { jobCircleFlags } from '../shared/flags';
import { jobPath, type BoardList, type BoardRow } from '../shared/jobs';

type VisaRouteBrief = {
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

const PAGE = 30;
const CACHE_KEY = 'mv:jobs';
const CACHE_MS = 10 * 60_000;

const board = document.getElementById('board');
const form = document.getElementById('filters') as HTMLFormElement | null;
const syncEl = document.getElementById('board-sync');
const list = document.getElementById('board-list');
const pager = document.getElementById('board-pager');
const count = document.getElementById('board-count');
const countWrap = document.getElementById('board-count-wrap');
const names: Record<string, string> = JSON.parse(document.getElementById('country-names')?.textContent || '{}');
const visaRoutes: Record<string, VisaRouteBrief> = JSON.parse(document.getElementById('visa-routes-data')?.textContent || '{}');

const presetCountry = board?.dataset.country ?? '';
const presetVisa = board?.dataset.visa === '1';
const isVisaStrip = board?.dataset.layout === 'visa-strip';
let rows: BoardRow[] = [];
let page = Math.max(1, Number(new URLSearchParams(location.search).get('page')) || 1);

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const fmt = (n: number) => n.toLocaleString('en-US');
const norm = (s: string) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();

function place(r: BoardRow): string {
  const c = r[3] ? names[r[3]] ?? r[3] : '';
  const parts = [r[4] && r[4] !== c ? r[4] : '', c].filter(Boolean);
  if (!parts.length) return r[5] ? 'Remote' : 'Several locations';
  return parts.join(', ') + (r[5] ? ' · remote' : '');
}

const scheduleIdle = (fn: () => void, timeout = 2000) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number };
  if (typeof w.requestIdleCallback === 'function') w.requestIdleCallback(fn, { timeout });
  else window.setTimeout(fn, 900);
};

let loadingPromise: Promise<BoardRow[]> | null = null;
let loaded = false;
let searchHay: string[] | null = null;

function load(): Promise<BoardRow[]> {
  if (loaded) return Promise.resolve(rows);
  if (loadingPromise) return loadingPromise;
  loadingPromise = (async () => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) {
        const c = JSON.parse(raw) as { at: number; data: BoardList };
        if (Date.now() - c.at < CACHE_MS && c.data?.jobs) {
          rows = c.data.jobs;
          searchHay = null;
          loaded = true;
          return rows;
        }
      }
    } catch {
      /* private mode / full storage */
    }
    const res = await fetch('/api/jobs.json');
    const data = (await res.json()) as BoardList;
    rows = data.jobs ?? [];
    searchHay = null;
    loaded = true;
    scheduleIdle(() => {
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), data }));
      } catch {
        /* too big for this browser's storage — fine */
      }
    }, 4000);
    return rows;
  })().finally(() => {
    loadingPromise = null;
  });
  return loadingPromise;
}

function getSearchHay(): string[] {
  if (searchHay && searchHay.length === rows.length) return searchHay;
  searchHay = rows.map((r) => {
    const route = r[3] ? visaRoutes[r[3]]?.visaName ?? '' : '';
    return norm(`${r[1]} ${r[2]} ${r[4]} ${names[r[3]] ?? ''} ${r[5] ? 'remote' : ''} ${route}`);
  });
  return searchHay;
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
  const words = f.q ? norm(f.q).split(/\s+/).filter(Boolean) : [];
  const hay = words.length ? getSearchHay() : null;
  const since = f.days ? Date.now() / 1000 - f.days * 86400 : 0;
  const company = f.company.toLowerCase();
  const out: BoardRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (f.country && r[3] !== f.country) continue;
    if (f.visa && r[6] !== 1) continue;
    if (f.remote && !(r[5] === 1 || r[8] === 'remote')) continue;
    if (f.salary && r[9] !== 1) continue;
    if (since && r[7] < since) continue;
    if (company && r[2].toLowerCase() !== company) continue;
    if (hay) {
      const h = hay[i];
      let ok = true;
      for (let w = 0; w < words.length; w++) {
        if (!h.includes(words[w])) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }
    out.push(r);
  }
  return out;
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

const COPY_ICON =
  '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>';

function shortAgoParts(sec: number): { val: string; unit: string; full: string } {
  const s = Math.max(0, Math.round(Date.now() / 1000 - sec));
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

function notchBadge(sec: number): string {
  const t = shortAgoParts(sec);
  return `<div class="jc-notch" aria-label="Posted ${esc(t.full)}" title="Posted ${esc(t.full)}"><span class="jc-time-circle"><b>${esc(t.val)}</b><small>${esc(t.unit)}</small></span></div>`;
}

function renderCard(r: BoardRow, idx: number): string {
  const href = jobPath({ id: r[0], title: r[1], company: r[2] });
  const fresh = isNew(r[7]);
  const hasVisa = r[6] === 1;
  const isRemote = r[5] === 1 || r[8] === 'remote';
  const tags = badges(r);
  const cLabel = r[3] ? names[r[3]] ?? r[3] : '';

  if (isVisaStrip) {
    const brief = r[3] ? visaRoutes[r[3]] : undefined;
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
  ${notchBadge(r[7])}
  <div class="vs-role">
    <div class="vs-role-top">
      ${tags ? `<div class="jc-tags vs-tags">${tags}</div>` : ''}
      <h3 class="jc-title vs-title"><a class="jl-t" href="${esc(href)}">${esc(r[1])}</a></h3>
    </div>
    <p class="jc-company"><b class="jc-co">${esc(r[2])}</b></p>
    <p class="jc-loc">${jobCircleFlags(r[3], isRemote, cLabel, 24)}<span class="jc-place">${esc(place(r))}</span></p>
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
    <button type="button" class="jc-ico-btn" data-copy="${esc(href)}" title="Copy job link" aria-label="Copy link for ${esc(r[1])}">${COPY_ICON}</button>
  </div>
</li>`;
  }

  return `<li class="job-card tone-${idx % 6}${fresh ? ' is-new' : ''}${hasVisa ? ' has-visa' : ''}" data-href="${esc(href)}">
  ${notchBadge(r[7])}
  <div class="jc-head">
    ${tags ? `<div class="jc-tags">${tags}</div>` : ''}
    <h3 class="jc-title"><a class="jl-t" href="${esc(href)}">${esc(r[1])}</a></h3>
  </div>
  <div class="jc-meta">
    <p class="jc-company"><b class="jc-co">${esc(r[2])}</b></p>
    <p class="jc-loc">${jobCircleFlags(r[3], isRemote, cLabel, 24)}<span class="jc-place">${esc(place(r))}</span></p>
  </div>
  <div class="jc-actions">
    <a class="jc-pill-btn" href="${esc(href)}">View role</a>
    <button type="button" class="jc-ico-btn" data-copy="${esc(href)}" title="Copy job link" aria-label="Copy link for ${esc(r[1])}">${COPY_ICON}</button>
  </div>
</li>`;
}

function syncCorridorButtons(activeCode: string) {
  document.querySelectorAll<HTMLButtonElement>('[data-corridor]').forEach((btn) => {
    btn.classList.toggle('active', (btn.dataset.corridor ?? '') === activeCode);
  });
}

function render() {
  if (!form || !list || !pager) return;
  const f = read();
  syncCorridorButtons(f.country);
  const found = apply(f);
  const pages = Math.max(1, Math.ceil(found.length / PAGE));
  page = Math.min(page, pages);
  const start = (page - 1) * PAGE;
  const slice = found.slice(start, start + PAGE);
  const filtered = Boolean(f.q || (!presetCountry && f.country) || f.days || (!presetVisa && f.visa) || f.remote || f.salary || f.company);
  if (count) count.textContent = fmt(found.length);
  if (countWrap) countWrap.hidden = !filtered;

  const listCls = isVisaStrip ? 'visa-list' : 'joblist';
  list.innerHTML = slice.length
    ? `<ul class="${listCls}">${slice.map((r, idx) => renderCard(r, idx)).join('')}</ul>`
    : `<p class="empty">No jobs match. Try fewer words, another country, or untick a filter.</p>`;

  document.dispatchEvent(new CustomEvent('mv:rendered'));

  const btn = (label: string, to: number, off: boolean) =>
    `<button type="button" class="btn" data-page="${to}"${off ? ' disabled' : ''}>${label}</button>`;
  pager.innerHTML = `${btn('« Previous', page - 1, page === 1)}<span>${found.length ? `Page ${page}` : 'No jobs'}</span>${btn('Next »', page + 1, page === pages)}`;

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
  let userInteracted = false;

  const setLoading = (busy: boolean) => {
    if (syncEl) syncEl.hidden = !busy;
  };

  const syncFreshCounter = () => {
    if (!rows.length) return;
    const dayCutoff = Date.now() / 1000 - 86400;
    const freshCount = isVisaStrip
      ? rows.filter((x) => x[6] === 1).length
      : rows.filter((x) => x[7] >= dayCutoff).length;
    document.dispatchEvent(new CustomEvent('mv:count-update', { detail: { value: freshCount } }));
  };

  const ensureLoadedAndRender = (showSpinner = true) => {
    if (loaded) {
      render();
      return;
    }
    if (showSpinner) setLoading(true);
    load()
      .then(() => {
        syncFreshCounter();
        render();
      })
      .catch(() => {
        /* the server-rendered list stays */
      })
      .finally(() => setLoading(false));
  };

  const again = () => {
    userInteracted = true;
    page = 1;
    clearTimeout(timer);
    timer = window.setTimeout(() => ensureLoadedAndRender(true), 120);
  };

  // Warm the dataset as soon as the user focuses/hovers the filter bar
  const warm = () => {
    if (!loaded && !loadingPromise) {
      load()
        .then(() => syncFreshCounter())
        .catch(() => {});
    }
  };
  form.addEventListener('focusin', warm, { once: true, passive: true });
  form.addEventListener('pointerdown', warm, { once: true, passive: true });

  form.addEventListener('input', again);
  form.addEventListener('change', again);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    userInteracted = true;
    page = 1;
    ensureLoadedAndRender(true);
  });

  // Wire corridor quick-filter buttons on Visa Jobs page
  board.addEventListener('click', (e) => {
    const cBtn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-corridor]');
    if (!cBtn) return;
    userInteracted = true;
    const code = cBtn.dataset.corridor ?? '';
    const sel = form.querySelector('#f-country') as unknown as HTMLSelectElement | null;
    if (sel) {
      const idx = Array.from(sel.options).findIndex((o) => o.value === code);
      sel.selectedIndex = idx >= 0 ? idx : 0;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    syncCorridorButtons(code);
    page = 1;
    ensureLoadedAndRender(true);
  });

  pager.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-page]');
    if (!b || b.disabled) return;
    userInteracted = true;
    page = Number(b.dataset.page);
    ensureLoadedAndRender(true);
    board.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  const initFilters = read();
  const needsClientFilter = Boolean(initFilters.q || initFilters.days || initFilters.salary || initFilters.company || page > 1);
  if (needsClientFilter) {
    ensureLoadedAndRender(true);
  } else {
    // Keep the server-rendered cards untouched for instant first paint; prefetch JSON silently during idle time.
    scheduleIdle(() => {
      load()
        .then(() => {
          syncFreshCounter();
          if (userInteracted) return;
          const found = apply(read());
          const pages = Math.max(1, Math.ceil(found.length / PAGE));
          const btn = (label: string, to: number, off: boolean) =>
            `<button type="button" class="btn" data-page="${to}"${off ? ' disabled' : ''}>${label}</button>`;
          if (found.length) {
            pager.innerHTML = `${btn('« Previous', 0, true)}<span>Page 1</span>${btn('Next »', 2, pages <= 1)}`;
          }
        })
        .catch(() => {
          /* SSR list stays */
        });
    }, 2400);
  }
}
