// Global UI interactions: theme toggle, mobile hamburger drawer, frosted liquid-glass dropdowns,
// "Copy link" buttons, and the free-book corner popup.

import { circleFlag, circleWorld } from '../shared/flags';

const THEME_KEY = 'mv:theme';

function syncThemeMeta() {
  const isDark = document.documentElement.dataset.theme === 'dark';
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = isDark ? '#000000' : '#ffffff';
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(isDark));
  });
}

syncThemeMeta();

// ---------------------------------------------------------------------------
// Sticky Navbar Mirror-Blur Glass State on Scroll
// ---------------------------------------------------------------------------
const siteHead = document.querySelector<HTMLElement>('.site-head');
if (siteHead) {
  let scrollTick = false;
  const syncHeadScroll = () => {
    scrollTick = false;
    siteHead.classList.toggle('is-scrolled', window.scrollY > 10);
  };
  syncHeadScroll();
  window.addEventListener(
    'scroll',
    () => {
      if (!scrollTick) {
        scrollTick = true;
        requestAnimationFrame(syncHeadScroll);
      }
    },
    { passive: true }
  );
}

// ---------------------------------------------------------------------------
// Mobile Hamburger Drawer
// ---------------------------------------------------------------------------
const navToggle = document.querySelector<HTMLButtonElement>('[data-nav-toggle]');
const drawer = document.getElementById('mobile-drawer');
const backdrop = document.getElementById('nav-backdrop');
let navOpen = false;

function setDrawer(open: boolean, restoreFocus = false) {
  if (!drawer || !backdrop || !navToggle) return;
  navOpen = open;
  navToggle.setAttribute('aria-expanded', String(open));
  navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  document.documentElement.classList.toggle('nav-open', open);
  document.body.classList.toggle('nav-open', open);
  if (open) {
    drawer.hidden = false;
    backdrop.hidden = false;
    requestAnimationFrame(() => {
      drawer.classList.add('in');
      backdrop.classList.add('in');
      drawer.querySelector<HTMLButtonElement>('[data-nav-close]')?.focus({ preventScroll: true });
    });
  } else {
    drawer.classList.remove('in');
    backdrop.classList.remove('in');
    if (restoreFocus) navToggle.focus({ preventScroll: true });
    setTimeout(() => {
      if (!navOpen) {
        drawer.hidden = true;
        backdrop.hidden = true;
      }
    }, 260);
  }
}

navToggle?.addEventListener('click', () => setDrawer(!navOpen, navOpen));
backdrop?.addEventListener('click', () => setDrawer(false, true));
drawer?.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  if (t.closest('[data-nav-close]')) setDrawer(false, true);
  else if (t.closest('a')) setDrawer(false);
});
window.addEventListener('resize', () => {
  if (navOpen && window.innerWidth > 960) setDrawer(false);
});

// ---------------------------------------------------------------------------
// Custom Frosted Liquid-Glass Dropdowns (enhances native <select> cleanly)
// ---------------------------------------------------------------------------
const openSelects = new Set<() => void>();

function enhanceSelect(sel: HTMLSelectElement) {
  if (sel.dataset.glassEnhanced) return;
  sel.dataset.glassEnhanced = '1';

  const isFlagSelect = sel.dataset.flagSelect === '1';
  const isCompact = isFlagSelect || sel.dataset.compactSelect === '1';

  const wrap = document.createElement('div');
  wrap.className = `glass-select${isCompact ? ' glass-select-compact' : ''}${isFlagSelect ? ' glass-select-flag' : ''}`;
  sel.parentNode?.insertBefore(wrap, sel);
  wrap.appendChild(sel);
  sel.classList.add('sr-only');
  sel.tabIndex = -1;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'glass-select-btn';
  btn.disabled = sel.disabled;
  btn.setAttribute('aria-haspopup', 'listbox');
  btn.setAttribute('aria-expanded', 'false');
  const labelSpan = document.createElement('span');
  labelSpan.className = 'glass-select-label';
  const chev = document.createElement('span');
  chev.className = 'glass-select-chev';
  chev.setAttribute('aria-hidden', 'true');
  chev.innerHTML =
    '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  btn.appendChild(labelSpan);
  btn.appendChild(chev);

  const menu = document.createElement('div');
  menu.className = 'glass-select-menu';
  menu.hidden = true;

  const hasSearch = sel.options.length > 8;
  let searchInput: HTMLInputElement | null = null;
  if (hasSearch) {
    searchInput = document.createElement('input');
    searchInput.type = 'search';
    searchInput.className = 'glass-select-search';
    searchInput.placeholder = 'Search country…';
    searchInput.setAttribute('aria-label', 'Filter options');
    menu.appendChild(searchInput);
  }

  const list = document.createElement('ul');
  list.className = 'glass-select-list';
  list.setAttribute('role', 'listbox');
  menu.appendChild(list);
  wrap.appendChild(btn);
  wrap.appendChild(menu);

  let isOpen = false;
  let hiIndex = -1;
  let visibleItems: HTMLLIElement[] = [];

  function syncLabel() {
    const chosen = sel.options[sel.selectedIndex];
    if (isFlagSelect) {
      const code = chosen?.value ?? '';
      const fullLabel = chosen?.textContent ?? 'All countries';
      btn.title = fullLabel;
      btn.setAttribute('aria-label', `Country: ${fullLabel}`);
      if (code) {
        const flagHtml = circleFlag(code, 28, fullLabel) || circleWorld(28, fullLabel);
        labelSpan.innerHTML = `${flagHtml}<span class="gs-code">${code}</span>`;
      } else {
        labelSpan.innerHTML = circleWorld(28, 'All countries');
      }
      return;
    }
    labelSpan.textContent = chosen ? chosen.textContent : '';
  }

  function buildList(filter = '') {
    list.innerHTML = '';
    visibleItems = [];
    const needle = filter.trim().toLowerCase();
    for (let i = 0; i < sel.options.length; i++) {
      const opt = sel.options[i];
      const text = opt.textContent ?? '';
      if (needle && !text.toLowerCase().includes(needle)) continue;
      const li = document.createElement('li');
      li.className = 'glass-opt';
      li.setAttribute('role', 'option');
      li.dataset.index = String(i);
      const selected = i === sel.selectedIndex;
      li.setAttribute('aria-selected', String(selected));
      const main = document.createElement('span');
      main.className = 'glass-opt-main';
      if (isFlagSelect) {
        const iconSpan = document.createElement('span');
        iconSpan.className = 'glass-opt-flag';
        iconSpan.innerHTML = opt.value ? circleFlag(opt.value, 22, text) || circleWorld(22, text) : circleWorld(22, 'All countries');
        main.appendChild(iconSpan);
      }
      const txt = document.createElement('span');
      txt.textContent = text;
      main.appendChild(txt);
      const chk = document.createElement('span');
      chk.className = 'glass-opt-chk';
      chk.setAttribute('aria-hidden', 'true');
      chk.textContent = '✓';
      li.appendChild(main);
      li.appendChild(chk);
      li.addEventListener('click', () => choose(i));
      list.appendChild(li);
      visibleItems.push(li);
    }
    if (!visibleItems.length) {
      const empty = document.createElement('li');
      empty.className = 'glass-opt-empty';
      empty.textContent = 'No matches';
      list.appendChild(empty);
    }
    hiIndex = visibleItems.findIndex((li) => li.getAttribute('aria-selected') === 'true');
    paintHighlight();
  }

  function paintHighlight() {
    visibleItems.forEach((li, idx) => li.classList.toggle('hi', idx === hiIndex));
    if (hiIndex >= 0 && visibleItems[hiIndex]) {
      visibleItems[hiIndex].scrollIntoView({ block: 'nearest' });
    }
  }

  function choose(optionIndex: number) {
    if (sel.selectedIndex !== optionIndex) {
      sel.selectedIndex = optionIndex;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    }
    syncLabel();
    close();
    btn.focus();
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    wrap.classList.remove('open');
    btn.setAttribute('aria-expanded', 'false');
    menu.classList.remove('in');
    openSelects.delete(close);
    setTimeout(() => {
      if (!isOpen) menu.hidden = true;
    }, 180);
  }

  function open() {
    if (isOpen || sel.disabled) return;
    for (const fn of [...openSelects]) fn();
    isOpen = true;
    if (searchInput) searchInput.value = '';
    buildList('');
    wrap.classList.add('open');
    btn.setAttribute('aria-expanded', 'true');
    menu.hidden = false;
    openSelects.add(close);
    requestAnimationFrame(() => {
      menu.classList.add('in');
      if (searchInput) searchInput.focus();
    });
  }

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isOpen) close();
    else open();
  });

  searchInput?.addEventListener('input', () => buildList(searchInput!.value));

  wrap.addEventListener('keydown', (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === ' ' || e.key === 'Enter') {
        if (document.activeElement === btn) {
          e.preventDefault();
          open();
        }
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      btn.focus();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visibleItems.length) {
        hiIndex = (hiIndex + 1) % visibleItems.length;
        paintHighlight();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visibleItems.length) {
        hiIndex = (hiIndex - 1 + visibleItems.length) % visibleItems.length;
        paintHighlight();
      }
    } else if (e.key === 'Enter' && hiIndex >= 0 && visibleItems[hiIndex]) {
      e.preventDefault();
      choose(Number(visibleItems[hiIndex].dataset.index));
    }
  });

  sel.addEventListener('change', syncLabel);
  syncLabel();
}

document.querySelectorAll('select').forEach((el) => enhanceSelect(el as unknown as HTMLSelectElement));

// ---------------------------------------------------------------------------
// Global Click & Keyboard Handlers
// ---------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;

  if (!target.closest('.glass-select')) {
    for (const fn of [...openSelects]) fn();
  }

  const themeBtn = target.closest<HTMLElement>('[data-theme-toggle]');
  if (themeBtn) {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* private mode */
    }
    syncThemeMeta();
    return;
  }

  const copy = target.closest<HTMLElement>('[data-copy]');
  if (copy) {
    const raw = copy.dataset.copy ?? location.href;
    const text = raw.startsWith('/') ? `${location.origin}${raw}` : raw;
    navigator.clipboard?.writeText(text).then(() => {
      if (copy.classList.contains('jc-ico-btn')) {
        const prev = copy.innerHTML;
        copy.classList.add('copied');
        copy.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>';
        setTimeout(() => {
          copy.classList.remove('copied');
          copy.innerHTML = prev;
        }, 1500);
      } else if (copy.querySelector('svg')) {
        const prev = copy.innerHTML;
        copy.classList.add('copied');
        copy.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg><span>Copied!</span>';
        setTimeout(() => {
          copy.classList.remove('copied');
          copy.innerHTML = prev;
        }, 1500);
      } else {
        const before = copy.textContent;
        copy.textContent = 'Copied!';
        setTimeout(() => (copy.textContent = before), 1500);
      }
    });
    return;
  }

  // Full job box clickability (ignores nested buttons/links and active text selection)
  const card = target.closest<HTMLElement>('.job-card[data-href], .visa-strip-card[data-href]');
  if (card && !target.closest('a, button, input, select, label')) {
    const sel = window.getSelection?.()?.toString();
    if (sel) return;
    const href = card.dataset.href;
    if (href) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) {
        const a = document.createElement('a');
        a.href = href;
        a.target = '_blank';
        a.rel = 'noopener';
        a.click();
      } else {
        location.href = href;
      }
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && navOpen) setDrawer(false, true);
});

// ---------------------------------------------------------------------------
// Free-Book Corner Popup
// ---------------------------------------------------------------------------
const pop = document.getElementById('book-pop');
const POP_KEY = 'mv:book-pop';
const hiddenUntil = () => {
  try {
    return Number(localStorage.getItem(POP_KEY) || 0);
  } catch {
    return 0;
  }
};
const hideFor = (days: number) => {
  try {
    localStorage.setItem(POP_KEY, String(Date.now() + days * 86_400_000));
  } catch {
    /* private mode */
  }
};
if (pop && Date.now() > hiddenUntil()) {
  setTimeout(() => {
    pop.hidden = false;
    requestAnimationFrame(() => pop.classList.add('in'));
  }, 10000);
  pop.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-pop-close]')) {
      pop.hidden = true;
      hideFor(7);
    } else if (t.closest('[data-pop-done]')) {
      hideFor(30);
      setTimeout(() => (pop.hidden = true), 300);
    }
  });
}

// ---------------------------------------------------------------------------
// Lightweight Scroll-Reveal & Viewport-Gated Card Animations (zero layout thrash)
// ---------------------------------------------------------------------------
const REVEAL_SEL = '.job-card, .visa-strip-card, .dest-card, .route-card, .kpi-card, .market-panel, .cv-pillar, .book-chap, .review-card, .spread-frame, .explorer a, .market-grid > .box, .jd-article, .jd-visa-strip, .jd-apply-footer, .guide-side > .box, .apply-bottom, .route';
const ANIM_CARD_SEL = '.job-card, .visa-strip-card';
const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

if (!reduceMotion && 'IntersectionObserver' in window) {
  const revealIo = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('mv-in');
        revealIo.unobserve(entry.target);
      }
    },
    { rootMargin: '0px 0px -16px 0px', threshold: 0.02 }
  );

  // Only run infinite shimmer animations on job cards currently inside the viewport
  const visIo = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        entry.target.classList.toggle('in-view', entry.isIntersecting);
      }
    },
    { rootMargin: '60px 0px', threshold: 0.01 }
  );

  const wireReveals = () => {
    const els = document.querySelectorAll<HTMLElement>(REVEAL_SEL);
    els.forEach((el, idx) => {
      if (el.dataset.mvRevealWired) return;
      el.dataset.mvRevealWired = '1';
      // Keep the first 6 cards immediately visible with zero layout reads so initial paint & LCP stay instant
      if (idx >= 6) {
        el.classList.add('mv-reveal');
        revealIo.observe(el);
      }
    });
    document.querySelectorAll<HTMLElement>(ANIM_CARD_SEL).forEach((card) => {
      if (card.dataset.mvVisWired) return;
      card.dataset.mvVisWired = '1';
      visIo.observe(card);
    });
  };

  wireReveals();
  document.addEventListener('mv:rendered', wireReveals);
} else {
  document.querySelectorAll<HTMLElement>(ANIM_CARD_SEL).forEach((card) => card.classList.add('in-view'));
}

// ---------------------------------------------------------------------------
// Interactive 3D Pointer Tilt & Depth Parallax for Lineart Illustrations
// ---------------------------------------------------------------------------
if (!reduceMotion) {
  document.querySelectorAll<HTMLElement>('[data-art3d]').forEach((card) => {
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let mx = 50;
    let my = 50;

    const paint = () => {
      raf = 0;
      card.style.setProperty('--rx', `${tx.toFixed(2)}deg`);
      card.style.setProperty('--ry', `${ty.toFixed(2)}deg`);
      card.style.setProperty('--mx', `${mx.toFixed(1)}%`);
      card.style.setProperty('--my', `${my.toFixed(1)}%`);
    };

    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const nx = (e.clientX - r.left) / r.width;
      const ny = (e.clientY - r.top) / r.height;
      mx = nx * 100;
      my = ny * 100;
      ty = (nx - 0.5) * 18;
      tx = (0.5 - ny) * 14;
      card.classList.add('is-active');
      if (!raf) raf = requestAnimationFrame(paint);
    });

    card.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      mx = 50;
      my = 50;
      card.classList.remove('is-active');
      if (!raf) raf = requestAnimationFrame(paint);
    });
  });
}

// ---------------------------------------------------------------------------
// Dynamic & Interactive Green Counter Roll Animation (.new24-n)
// ---------------------------------------------------------------------------
function animateCounter(el: HTMLElement, target: number, from = 0) {
  el.dataset.countUp = String(target);
  if (reduceMotion) {
    el.textContent = `+${target.toLocaleString('en-US')}`;
    return;
  }
  const start = performance.now();
  const dur = Math.min(900, Math.max(380, Math.abs(target - from) * 18));
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    const cur = Math.round(from + (target - from) * eased);
    el.textContent = `+${cur.toLocaleString('en-US')}`;
    if (t < 1) requestAnimationFrame(step);
    else {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
  };
  requestAnimationFrame(step);
}

document.querySelectorAll<HTMLElement>('[data-count-up]').forEach((el) => {
  const n = Number(el.dataset.countUp || 0);
  if (n > 0) animateCounter(el, n, 0);
  const pill = el.closest<HTMLElement>('[data-live-counter]');
  const triggerInteractive = () => {
    const cur = Number(el.dataset.countUp || 0);
    if (cur > 0) animateCounter(el, cur, Math.max(0, cur - Math.min(cur, 18)));
    else {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
  };
  pill?.addEventListener('mouseenter', triggerInteractive);
  pill?.addEventListener('click', triggerInteractive);
});

document.addEventListener('mv:count-update', (e) => {
  const val = (e as CustomEvent<{ value: number }>).detail?.value;
  if (typeof val !== 'number') return;
  document.querySelectorAll<HTMLElement>('[data-count-up]').forEach((el) => {
    const prev = Number(el.dataset.countUp || 0);
    if (val !== prev) animateCounter(el, val, prev);
  });
});
