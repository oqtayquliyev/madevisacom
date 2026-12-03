// Interactive controls for Job Market (/job-market) and Work Visas (/destinations, /destinations/:slug).
// Loaded strictly on those pages so the homepage JS stays lean.

// ---------------------------------------------------------------------------
// 1. Job Market: Interactive Daily Hiring Velocity Chart
// ---------------------------------------------------------------------------
const velChart = document.querySelector<HTMLElement>('[data-vel-chart]');
if (velChart) {
  const avg = Number(velChart.dataset.avg || 0);
  const cols = Array.from(velChart.querySelectorAll<HTMLButtonElement>('.mkt-vel-col'));
  const roDate = velChart.querySelector<HTMLElement>('[data-ro-date]');
  const roVal = velChart.querySelector<HTMLElement>('[data-ro-val]');
  const roDelta = velChart.querySelector<HTMLElement>('[data-ro-delta]');
  const rangeBtns = Array.from(velChart.querySelectorAll<HTMLButtonElement>('[data-vel-range]'));

  const selectCol = (col: HTMLButtonElement) => {
    cols.forEach((c) => c.classList.toggle('is-active', c === col));
    const date = col.dataset.date || '—';
    const val = Number(col.dataset.val || 0);
    if (roDate) roDate.textContent = date;
    if (roVal) roVal.textContent = val.toLocaleString('en-US');
    if (roDelta) {
      if (avg > 0) {
        const pct = Math.round(((val - avg) / avg) * 100);
        roDelta.textContent = `${pct >= 0 ? '+' : ''}${pct}%`;
        roDelta.classList.toggle('is-neg', pct < 0);
      } else {
        roDelta.textContent = '—';
      }
    }
  };

  cols.forEach((col) => {
    col.addEventListener('mouseenter', () => selectCol(col));
    col.addEventListener('focus', () => selectCol(col));
    col.addEventListener('click', () => selectCol(col));
  });

  rangeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const days = Number(btn.dataset.velRange || 14);
      rangeBtns.forEach((b) => b.classList.toggle('active', b === btn));
      const start = Math.max(0, cols.length - days);
      cols.forEach((c, idx) => {
        c.hidden = idx < start;
      });
      const visible = cols.filter((c) => !c.hidden);
      if (visible.length && !visible.some((c) => c.classList.contains('is-active'))) {
        selectCol(visible[visible.length - 1]);
      }
    });
  });
}

// ---------------------------------------------------------------------------
// 2. Job Market: Sortable & Searchable Country Intelligence Matrix
// ---------------------------------------------------------------------------
const matrix = document.querySelector<HTMLElement>('[data-country-matrix]');
if (matrix) {
  const list = matrix.querySelector<HTMLUListElement>('[data-matrix-list]');
  const search = matrix.querySelector<HTMLInputElement>('[data-matrix-search]');
  const sortBtns = Array.from(matrix.querySelectorAll<HTMLButtonElement>('[data-matrix-sort]'));
  const toggleBtn = matrix.querySelector<HTMLButtonElement>('[data-matrix-toggle]');
  const emptyEl = matrix.querySelector<HTMLElement>('[data-matrix-empty]');
  const rows = list ? Array.from(list.querySelectorAll<HTMLLIElement>('.mkt-m-row')) : [];

  let sortBy: 'total' | 'visa' | 'rate' = 'total';
  let expanded = false;

  const paintMatrix = () => {
    if (!list) return;
    const q = (search?.value ?? '').trim().toLowerCase();
    const sorted = [...rows].sort((a, b) => {
      const av = Number(a.dataset[sortBy] || 0);
      const bv = Number(b.dataset[sortBy] || 0);
      if (bv !== av) return bv - av;
      return Number(b.dataset.total || 0) - Number(a.dataset.total || 0);
    });
    const frag = document.createDocumentFragment();
    let visibleCount = 0;
    for (const row of sorted) {
      const match = !q || (row.dataset.name || '').includes(q);
      if (match) {
        visibleCount++;
        const show = Boolean(q) || expanded || visibleCount <= 12;
        row.hidden = !show;
        row.classList.remove('is-extra');
        const idxEl = row.querySelector<HTMLElement>('.mkt-m-idx');
        if (idxEl) idxEl.textContent = String(visibleCount).padStart(2, '0');
      } else {
        row.hidden = true;
      }
      frag.appendChild(row);
    }
    list.appendChild(frag);
    if (emptyEl) emptyEl.hidden = visibleCount > 0;
    if (toggleBtn) {
      toggleBtn.hidden = Boolean(q) || visibleCount <= 12;
      toggleBtn.textContent = expanded ? 'Show top 12 countries' : `Show all ${visibleCount} countries`;
    }
  };

  search?.addEventListener('input', paintMatrix);
  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sortBy = (btn.dataset.matrixSort as 'total' | 'visa' | 'rate') || 'total';
      sortBtns.forEach((b) => b.classList.toggle('active', b === btn));
      paintMatrix();
    });
  });
  toggleBtn?.addEventListener('click', () => {
    expanded = !expanded;
    paintMatrix();
  });
}

// ---------------------------------------------------------------------------
// 3. Job Market: Employer Panel Quick Search
// ---------------------------------------------------------------------------
document.querySelectorAll<HTMLElement>('[data-co-panel]').forEach((panel) => {
  const input = panel.querySelector<HTMLInputElement>('[data-co-search]');
  const items = Array.from(panel.querySelectorAll<HTMLLIElement>('.mkt-co-row'));
  input?.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    items.forEach((li) => {
      li.hidden = Boolean(q) && !(li.dataset.name || '').includes(q);
    });
  });
});

// ---------------------------------------------------------------------------
// 4. Work Visas: Interactive Residency & Citizenship Timeline Sort
// ---------------------------------------------------------------------------
const tlPanel = document.querySelector<HTMLElement>('[data-wv-timeline]');
if (tlPanel) {
  const tlList = tlPanel.querySelector<HTMLUListElement>('[data-tl-list]');
  const tlBtns = Array.from(tlPanel.querySelectorAll<HTMLButtonElement>('[data-tl-sort]'));
  const tlRows = tlList ? Array.from(tlList.querySelectorAll<HTMLLIElement>('.wv-tl-row')) : [];

  tlBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!tlList) return;
      const mode = btn.dataset.tlSort || 'pr';
      tlBtns.forEach((b) => b.classList.toggle('active', b === btn));
      const sorted = [...tlRows].sort((a, b) => {
        if (mode === 'jobs') return Number(b.dataset.jobs || 0) - Number(a.dataset.jobs || 0);
        if (mode === 'cit') return Number(a.dataset.cit || 99) - Number(b.dataset.cit || 99);
        return Number(a.dataset.pr || 99) - Number(b.dataset.pr || 99);
      });
      const frag = document.createDocumentFragment();
      sorted.forEach((r) => frag.appendChild(r));
      tlList.appendChild(frag);
    });
  });
}

// ---------------------------------------------------------------------------
// 5. Work Visas Hub: Live Search, Region Tabs, Mobility Toggles & Sort
// ---------------------------------------------------------------------------
const explorer = document.querySelector<HTMLElement>('[data-wv-explorer]');
if (explorer) {
  const grid = explorer.querySelector<HTMLElement>('[data-wv-grid]');
  const search = explorer.querySelector<HTMLInputElement>('[data-wv-search]');
  const regionBtns = Array.from(explorer.querySelectorAll<HTMLButtonElement>('[data-wv-region]'));
  const flagBtns = Array.from(explorer.querySelectorAll<HTMLButtonElement>('[data-wv-flag]'));
  const sortBtns = Array.from(explorer.querySelectorAll<HTMLButtonElement>('[data-wv-sort]'));
  const resetBtns = Array.from(explorer.querySelectorAll<HTMLButtonElement>('[data-wv-reset]'));
  const statusEl = explorer.querySelector<HTMLElement>('[data-wv-status]');
  const emptyEl = explorer.querySelector<HTMLElement>('[data-wv-empty]');
  const cards = grid ? Array.from(grid.querySelectorAll<HTMLAnchorElement>('.wv-card')) : [];

  let activeRegion = 'all';
  let sortMode: 'jobs' | 'pr' | 'name' = 'jobs';
  const activeFlags = new Set<string>();

  const paintExplorer = () => {
    if (!grid) return;
    const q = (search?.value ?? '').trim().toLowerCase();
    const sorted = [...cards].sort((a, b) => {
      if (sortMode === 'pr') {
        const diff = Number(a.dataset.pr || 99) - Number(b.dataset.pr || 99);
        if (diff !== 0) return diff;
      } else if (sortMode === 'name') {
        return (a.dataset.name || '').localeCompare(b.dataset.name || '');
      }
      return Number(b.dataset.jobs || 0) - Number(a.dataset.jobs || 0) || (a.dataset.name || '').localeCompare(b.dataset.name || '');
    });

    const frag = document.createDocumentFragment();
    let shown = 0;
    for (const card of sorted) {
      let ok = true;
      if (activeRegion !== 'all' && card.dataset.region !== activeRegion) ok = false;
      if (ok && q && !(card.dataset.hay || '').includes(q)) ok = false;
      if (ok) {
        for (const fl of activeFlags) {
          if (card.dataset[fl] !== '1') {
            ok = false;
            break;
          }
        }
      }
      card.hidden = !ok;
      if (ok) shown++;
      frag.appendChild(card);
    }
    grid.appendChild(frag);
    const hasFilter = Boolean(q || activeRegion !== 'all' || activeFlags.size);
    if (statusEl) {
      statusEl.innerHTML = `Showing <strong>${shown}</strong> of ${cards.length} destinations`;
    }
    resetBtns.forEach((b) => {
      if (b.closest('.wv-count-row')) b.hidden = !hasFilter;
    });
    if (emptyEl) emptyEl.hidden = shown > 0;
  };

  search?.addEventListener('input', paintExplorer);
  regionBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      activeRegion = btn.dataset.wvRegion || 'all';
      regionBtns.forEach((b) => b.classList.toggle('active', b === btn));
      paintExplorer();
    });
  });
  flagBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const fl = btn.dataset.wvFlag || '';
      if (!fl) return;
      if (activeFlags.has(fl)) activeFlags.delete(fl);
      else activeFlags.add(fl);
      btn.classList.toggle('active', activeFlags.has(fl));
      paintExplorer();
    });
  });
  sortBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      sortMode = (btn.dataset.wvSort as 'jobs' | 'pr' | 'name') || 'jobs';
      sortBtns.forEach((b) => b.classList.toggle('active', b === btn));
      paintExplorer();
    });
  });
  resetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (search) search.value = '';
      activeRegion = 'all';
      activeFlags.clear();
      regionBtns.forEach((b) => b.classList.toggle('active', b.dataset.wvRegion === 'all'));
      flagBtns.forEach((b) => b.classList.remove('active'));
      paintExplorer();
    });
  });
}

// ---------------------------------------------------------------------------
// 6. Work Visas Detail: Interactive Route Category Tabs
// ---------------------------------------------------------------------------
const routesWrap = document.querySelector<HTMLElement>('[data-wv-routes]');
if (routesWrap) {
  const tabs = Array.from(routesWrap.querySelectorAll<HTMLButtonElement>('[data-route-filter]'));
  const cards = Array.from(routesWrap.querySelectorAll<HTMLElement>('.wv-route-card'));
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const kind = tab.dataset.routeFilter || 'all';
      tabs.forEach((t) => t.classList.toggle('active', t === tab));
      cards.forEach((card) => {
        card.hidden = kind !== 'all' && card.dataset.routeKind !== kind;
      });
    });
  });
}
