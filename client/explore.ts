// Interactive controls for Job Market (/job-market) and Work Visas (/destinations, /destinations/:slug).
// Loaded strictly on those pages so the homepage JS stays lean.

// ---------------------------------------------------------------------------
// 1. Job Market: Interactive Frosted Velocity Curve (HTML axes & glowing nodes)
// ---------------------------------------------------------------------------
const velChart = document.querySelector<HTMLElement>('[data-vel-chart]');
if (velChart) {
  const rawSeries: [string, number][] = (() => {
    try {
      return JSON.parse(velChart.dataset.series || '[]');
    } catch {
      return [];
    }
  })();

  const roDate = velChart.querySelector<HTMLElement>('[data-ro-date]');
  const roVal = velChart.querySelector<HTMLElement>('[data-ro-val]');
  const roAvg = velChart.querySelector<HTMLElement>('[data-ro-avg]');
  const roDelta = velChart.querySelector<HTMLElement>('[data-ro-delta]');
  const rangeBtns = Array.from(velChart.querySelectorAll<HTMLButtonElement>('[data-vel-range]'));
  const waveLine = velChart.querySelector<SVGPathElement>('[data-wave-line]');
  const waveArea = velChart.querySelector<SVGPathElement>('[data-wave-area]');
  const yTicksWrap = velChart.querySelector<HTMLElement>('[data-wave-yticks]');
  const hitsWrap = velChart.querySelector<HTMLElement>('[data-wave-hits]');
  const xAxisWrap = velChart.querySelector<HTMLElement>('[data-wave-xaxis]');

  const smoothBezier = (pts: [number, number][], minY: number, maxY: number): string => {
    if (!pts.length) return '';
    if (pts.length === 1) return `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
    const clamp = (v: number) => Math.max(minY, Math.min(maxY, v));
    let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = clamp(p1[1] + (p2[1] - p0[1]) / 6);
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = clamp(p2[1] - (p3[1] - p1[1]) / 6);
      d += ` C${c1x.toFixed(2)},${c1y.toFixed(2)} ${c2x.toFixed(2)},${c2y.toFixed(2)} ${p2[0].toFixed(2)},${p2[1].toFixed(2)}`;
    }
    return d;
  };

  let curSlice: [string, number][] = rawSeries;
  let curAvg = Number(velChart.dataset.avg || 0);

  const selectIndex = (idx: number) => {
    const item = curSlice[idx];
    if (!item) return;
    const [date, val] = item;
    hitsWrap?.querySelectorAll<HTMLButtonElement>('.mkt-curve-hit').forEach((b, i) => b.classList.toggle('is-active', i === idx));
    xAxisWrap?.querySelectorAll<HTMLElement>('.mkt-cx-lbl').forEach((l, i) => l.classList.toggle('is-active', i === idx));
    if (roDate) roDate.textContent = date;
    if (roVal) roVal.textContent = val.toLocaleString('en-US');
    if (roAvg) roAvg.textContent = `${curAvg.toLocaleString('en-US')} / day`;
    if (roDelta) {
      if (curAvg > 0) {
        const pct = Math.round(((val - curAvg) / curAvg) * 100);
        roDelta.textContent = `${pct >= 0 ? '+' : ''}${pct}% vs avg`;
        roDelta.classList.toggle('is-neg', pct < 0);
      } else {
        roDelta.textContent = '—';
      }
    }
  };

  const bindHits = () => {
    hitsWrap?.querySelectorAll<HTMLButtonElement>('.mkt-curve-hit').forEach((btn, idx) => {
      btn.addEventListener('mouseenter', () => selectIndex(idx));
      btn.addEventListener('focus', () => selectIndex(idx));
      btn.addEventListener('click', () => selectIndex(idx));
    });
  };

  const renderRange = (days: number) => {
    if (!rawSeries.length) return;
    curSlice = rawSeries.slice(-days);
    const vals = curSlice.map(([, n]) => n);
    curAvg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0;
    const maxRaw = Math.max(1, ...vals);
    const yCeil = Math.max(10, Math.ceil(maxRaw / 100) * 100);
    const svgW = 1000;
    const svgH = 210;
    const nDays = Math.max(1, vals.length);

    const pts: [number, number][] = vals.map((n, i) => {
      const x = ((i + 0.5) / nDays) * svgW;
      const y = svgH - (Math.min(n, yCeil) / yCeil) * (svgH - 22) - 10;
      return [x, y];
    });

    const lp = smoothBezier(pts, 10, svgH - 10);
    if (waveLine) waveLine.setAttribute('d', lp);
    if (waveArea && pts.length) {
      waveArea.setAttribute('d', `${lp} L${pts[pts.length - 1][0].toFixed(2)},${svgH} L${pts[0][0].toFixed(2)},${svgH} Z`);
    }
    if (yTicksWrap) {
      yTicksWrap.innerHTML = [yCeil, Math.round(yCeil / 2), 0].map((v) => `<span>${v.toLocaleString('en-US')}</span>`).join('');
    }

    const peakIdx = vals.reduce((best, n, i) => (n > vals[best] ? i : best), 0);
    if (hitsWrap) {
      hitsWrap.innerHTML = curSlice
        .map(([d, n], i) => {
          const pctY = Math.max(4, Math.min(96, (((Math.min(n, yCeil) / yCeil) * (svgH - 22) + 10) / svgH) * 100));
          return `<button type="button" class="mkt-curve-hit${i === peakIdx ? ' is-active' : ''}" role="listitem" data-vel-idx="${i}" data-date="${d}" data-val="${n}" aria-label="${d}: ${n.toLocaleString('en-US')} roles"><span class="mkt-hit-tip" aria-hidden="true">${n.toLocaleString('en-US')}</span><span class="mkt-hit-stem" aria-hidden="true"></span><span class="mkt-hit-node" style="bottom:${pctY.toFixed(2)}%" aria-hidden="true"></span></button>`;
        })
        .join('');
      bindHits();
    }
    if (xAxisWrap) {
      xAxisWrap.innerHTML = curSlice
        .map(([d], i) => `<span class="mkt-cx-lbl${i === peakIdx ? ' is-active' : ''}" data-x-idx="${i}">${d.slice(5)}</span>`)
        .join('');
    }
    selectIndex(peakIdx);
  };

  bindHits();
  rangeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const days = Number(btn.dataset.velRange || 14);
      rangeBtns.forEach((b) => b.classList.toggle('active', b === btn));
      renderRange(days);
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
// 3. Job Market: Employer Panel Quick Search with Empty State
// ---------------------------------------------------------------------------
document.querySelectorAll<HTMLElement>('[data-co-panel]').forEach((panel) => {
  const input = panel.querySelector<HTMLInputElement>('[data-co-search]');
  const items = Array.from(panel.querySelectorAll<HTMLLIElement>('.mkt-co-row'));
  const emptyEl = panel.querySelector<HTMLElement>('[data-co-empty]');
  input?.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((li) => {
      const hide = Boolean(q) && !(li.dataset.name || '').includes(q);
      li.hidden = hide;
      if (!hide) shown++;
    });
    if (emptyEl) emptyEl.hidden = shown > 0;
  });
});

// ---------------------------------------------------------------------------
// 4. Work Visas: Interactive Residency & Citizenship Timeline Sort + Orbital Inspector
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
      tlPanel.dataset.tlMode = mode;
      tlBtns.forEach((b) => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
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

const mobCard = document.querySelector<HTMLElement>('[data-mob-card]');
if (mobCard) {
  const spokes = Array.from(mobCard.querySelectorAll<SVGGElement>('[data-mob-spoke]'));
  const numEl = mobCard.querySelector<HTMLElement>('[data-orb-num]');
  const lblEl = mobCard.querySelector<HTMLElement>('[data-orb-lbl]');
  const pillEl = mobCard.querySelector<HTMLElement>('[data-orb-pill]');
  const hintEl = mobCard.querySelector<HTMLElement>('[data-orb-hint]');
  const focusRows = Array.from(mobCard.querySelectorAll<HTMLElement>('[data-orb-focus]'));

  const baseNum = numEl?.textContent ?? '';
  const baseLbl = lblEl?.textContent ?? '';
  const basePill = pillEl?.textContent ?? '';
  const baseHint = hintEl?.textContent ?? '';

  const resetOrb = () => {
    spokes.forEach((s) => s.classList.remove('is-active'));
    if (numEl) numEl.textContent = baseNum;
    if (lblEl) lblEl.textContent = baseLbl;
    if (pillEl) pillEl.textContent = basePill;
    if (hintEl) hintEl.textContent = baseHint;
  };

  spokes.forEach((spoke) => {
    const activate = () => {
      spokes.forEach((s) => s.classList.toggle('is-active', s === spoke));
      const routes = spoke.dataset.routes || '';
      const country = spoke.dataset.country || '';
      const pr = spoke.dataset.pr || '';
      if (numEl) numEl.textContent = routes;
      if (lblEl) lblEl.textContent = country;
      if (pillEl) pillEl.textContent = `PR ${pr}`;
      if (hintEl) hintEl.textContent = `${country} · ${routes} official routes · PR ${pr} — click ray to open guide`;
    };
    spoke.addEventListener('mouseenter', activate);
    spoke.addEventListener('focus', activate);
    spoke.addEventListener('click', () => {
      const href = spoke.dataset.href;
      if (href) location.href = href;
    });
    spoke.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const href = spoke.dataset.href;
        if (href) location.href = href;
      }
    });
  });

  mobCard.querySelector('[data-mob-orbital]')?.addEventListener('mouseleave', resetOrb);

  focusRows.forEach((row) => {
    const key = row.dataset.orbFocus;
    if (!key) return;
    row.addEventListener('mouseenter', () => mobCard.setAttribute('data-orb-hi', key));
    row.addEventListener('mouseleave', () => mobCard.removeAttribute('data-orb-hi'));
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
