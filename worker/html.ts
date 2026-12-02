// HTML building blocks for every page: high-contrast frosted-glass shell, 3D liquid-glass icons,
// multicolored loop logo + custom logotype, animated navigation, and mobile drawer.
// Styles: public/retro.css. Browser scripts: client/*.ts (built into public/js/).

export const SITE = 'https://madevisa.com';
import { BUILD } from './build-id';

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export const fmt = (n: number) => n.toLocaleString('en-US');

export function ago(iso: string | number, now = Date.now()): string {
  const t = typeof iso === 'number' ? iso : Date.parse(iso);
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}

// ---------------------------------------------------------------------------
// 3D Refractive Liquid-Glass Icons (inspired by translucent cobalt crystal style)
// Shared SVG <defs> live once in <body> so every icon stays fast and crisp.
// ---------------------------------------------------------------------------

type IconName = 'jobs' | 'visa' | 'globe' | 'folder' | 'cv' | 'chart' | 'book' | 'info' | 'mail' | 'shield' | 'computer' | 'search' | 'warn' | 'error' | 'ok' | 'doc' | 'help' | 'remote';

const GLASS_DEFS = `<svg class="svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
  <defs>
    <linearGradient id="lg-fill" x1="12%" y1="6%" x2="88%" y2="94%">
      <stop offset="0%" stop-color="#0b2cb1" stop-opacity="0.95"/>
      <stop offset="48%" stop-color="#1951fc" stop-opacity="0.88"/>
      <stop offset="82%" stop-color="#3781fc" stop-opacity="0.72"/>
      <stop offset="100%" stop-color="#cbe9fd" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="lg-rim" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.98"/>
      <stop offset="35%" stop-color="#cbe9fd" stop-opacity="0.96"/>
      <stop offset="70%" stop-color="#1951fc" stop-opacity="0.92"/>
      <stop offset="100%" stop-color="#3781fc" stop-opacity="0.95"/>
    </linearGradient>
    <linearGradient id="lg-sheen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.82"/>
      <stop offset="55%" stop-color="#ffffff" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
    </linearGradient>
    <linearGradient id="lg-ok" x1="10%" y1="8%" x2="90%" y2="92%">
      <stop offset="0%" stop-color="#059669" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#34d399" stop-opacity="0.78"/>
      <stop offset="100%" stop-color="#d1fae5" stop-opacity="0.9"/>
    </linearGradient>
    <linearGradient id="lg-warn" x1="10%" y1="8%" x2="90%" y2="92%">
      <stop offset="0%" stop-color="#d97706" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#fbbf24" stop-opacity="0.82"/>
      <stop offset="100%" stop-color="#fef3c7" stop-opacity="0.92"/>
    </linearGradient>
    <linearGradient id="lg-bad" x1="10%" y1="8%" x2="90%" y2="92%">
      <stop offset="0%" stop-color="#e11d48" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="#fb7185" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#ffe4e6" stop-opacity="0.92"/>
    </linearGradient>
  </defs>
</svg>`;

const GLASS_ICONS: Record<IconName, string> = {
  jobs:
    '<path d="M8.5 7V5.2A2.2 2.2 0 0 1 10.7 3h2.6a2.2 2.2 0 0 1 2.2 2.2V7" fill="none" stroke="url(#lg-rim)" stroke-width="2" stroke-linecap="round"/>' +
    '<rect x="2.8" y="6.8" width="18.4" height="13.8" rx="4" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M5 9.2h14c.5 0 .8.4.8.9v1.6c0 .9-3.6 2-7.8 2s-7.8-1.1-7.8-2v-1.6c0-.5.3-.9.8-.9Z" fill="url(#lg-sheen)"/>' +
    '<rect x="10.2" y="12.2" width="3.6" height="2.4" rx="1" fill="#ffffff" fill-opacity="0.9"/>',
  visa:
    '<rect x="4.2" y="2.4" width="15.6" height="19.2" rx="3.8" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<rect x="6" y="4.2" width="12" height="6" rx="2" fill="url(#lg-sheen)"/>' +
    '<circle cx="12" cy="10.2" r="3.4" fill="none" stroke="#ffffff" stroke-width="1.45" stroke-opacity="0.95"/>' +
    '<path d="M8.8 10.2h6.4M12 6.9a4.8 4.8 0 0 1 0 6.6M12 6.9a4.8 4.8 0 0 0 0 6.6" fill="none" stroke="#ffffff" stroke-width="1" stroke-opacity="0.75"/>' +
    '<rect x="8.2" y="16.4" width="7.6" height="1.8" rx="0.9" fill="#ffffff" fill-opacity="0.92"/>',
  globe:
    '<circle cx="12" cy="12" r="9.2" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<ellipse cx="9.6" cy="7.6" rx="4.4" ry="2.6" transform="rotate(-18 9.6 7.6)" fill="url(#lg-sheen)"/>' +
    '<ellipse cx="12" cy="12" rx="4.2" ry="9" fill="none" stroke="#ffffff" stroke-width="1.25" stroke-opacity="0.86"/>' +
    '<path d="M3.4 9.2h17.2M3.4 14.8h17.2" fill="none" stroke="#ffffff" stroke-width="1.25" stroke-opacity="0.82"/>',
  folder:
    '<path d="M3 7.2A2.4 2.4 0 0 1 5.4 4.8h3.7c.7 0 1.4.3 1.8.9l.8 1.1h6.9A2.4 2.4 0 0 1 21 9.2v8.4a2.6 2.6 0 0 1-2.6 2.6H5.6A2.6 2.6 0 0 1 3 17.6V7.2Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<rect x="5" y="9" width="14" height="4" rx="1.6" fill="url(#lg-sheen)"/>',
  cv:
    '<path d="M6.8 2.6h7.4L19 7.4v11.8a2.2 2.2 0 0 1-2.2 2.2H6.8a2.2 2.2 0 0 1-2.2-2.2V4.8a2.2 2.2 0 0 1 2.2-2.2Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M14 2.8v3.6a1.2 1.2 0 0 0 1.2 1.2h3.6" fill="#ffffff" fill-opacity="0.55" stroke="#ffffff" stroke-width="1.1"/>' +
    '<circle cx="9.8" cy="10.4" r="2" fill="#ffffff" fill-opacity="0.92"/>' +
    '<path d="M7.4 15.2h9.2M7.4 18h6.2" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-opacity="0.92"/>',
  chart:
    '<rect x="3.2" y="12.2" width="4.4" height="8.6" rx="1.8" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.35"/>' +
    '<rect x="9.8" y="8" width="4.4" height="12.8" rx="1.8" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.35"/>' +
    '<rect x="16.4" y="3.4" width="4.4" height="17.4" rx="1.8" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.35"/>' +
    '<rect x="17.4" y="4.8" width="1.6" height="6.2" rx="0.8" fill="url(#lg-sheen)"/>',
  book:
    '<path d="M4.2 5.2A2.8 2.8 0 0 1 7 2.4h12.2a1.4 1.4 0 0 1 1.4 1.4v15.4a1.4 1.4 0 0 1-1.4 1.4H7a2.8 2.8 0 0 1-2.8-2.8V5.2Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M6.4 17.6h13.2v2.4H6.8a1.4 1.4 0 0 1 0-2.8Z" fill="#ffffff" fill-opacity="0.85"/>' +
    '<rect x="6.5" y="4.4" width="11.5" height="4.4" rx="1.6" fill="url(#lg-sheen)"/>' +
    '<path d="M8.6 10.6h6.8M8.6 13.4h4.6" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" stroke-opacity="0.9"/>',
  info:
    '<circle cx="12" cy="12" r="9.2" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<ellipse cx="9.8" cy="7.4" rx="4.2" ry="2.2" transform="rotate(-16 9.8 7.4)" fill="url(#lg-sheen)"/>' +
    '<path d="M12 11.2v5.2" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>' +
    '<circle cx="12" cy="7.8" r="1.2" fill="#ffffff"/>',
  mail:
    '<rect x="2.6" y="4.6" width="18.8" height="14.8" rx="3.8" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M4.6 7.4 12 13l7.4-5.6" fill="none" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
  shield:
    '<path d="M12 2.4 4.2 5.6v5.8c0 5.1 3.3 8.4 7.8 10 4.5-1.6 7.8-4.9 7.8-10V5.6L12 2.4Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M8.8 12.2 11 14.4 15.6 9.6" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  computer:
    '<rect x="2.8" y="3.8" width="18.4" height="12.6" rx="3.2" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<rect x="5" y="5.6" width="14" height="4.2" rx="1.6" fill="url(#lg-sheen)"/>' +
    '<path d="M8.5 20.2h7M12 16.6v3.4" stroke="url(#lg-rim)" stroke-width="2" stroke-linecap="round"/>',
  search:
    '<circle cx="10.6" cy="10.6" r="7.2" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.5"/>' +
    '<ellipse cx="8.8" cy="7.4" rx="3.1" ry="1.7" transform="rotate(-24 8.8 7.4)" fill="url(#lg-sheen)"/>' +
    '<path d="m16.2 16.2 4.6 4.6" stroke="url(#lg-rim)" stroke-width="2.6" stroke-linecap="round"/>',
  warn:
    '<path d="M10.4 3.6 2.6 17.6a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.6 3.6a1.9 1.9 0 0 0-3.2 0Z" fill="url(#lg-warn)" stroke="#ffffff" stroke-width="1.35"/>' +
    '<path d="M12 9v4.6" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>' +
    '<circle cx="12" cy="16.8" r="1.2" fill="#ffffff"/>',
  error:
    '<circle cx="12" cy="12" r="9.2" fill="url(#lg-bad)" stroke="#ffffff" stroke-width="1.35"/>' +
    '<path d="m9 9 6 6m0-6-6 6" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round"/>',
  ok:
    '<circle cx="12" cy="12" r="9.2" fill="url(#lg-ok)" stroke="#ffffff" stroke-width="1.35"/>' +
    '<path d="m8.4 12.2 2.4 2.4 4.8-5.2" fill="none" stroke="#ffffff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  doc:
    '<path d="M6.4 2.6h7.6L19 7.6v11.6a2.2 2.2 0 0 1-2.2 2.2H6.4a2.2 2.2 0 0 1-2.2-2.2V4.8a2.2 2.2 0 0 1 2.2-2.2Z" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M14 2.8v3.6a1.2 1.2 0 0 0 1.2 1.2h3.6" fill="#ffffff" fill-opacity="0.55"/>' +
    '<path d="M8 11.6h8M8 15.2h5.8" stroke="#ffffff" stroke-width="1.7" stroke-linecap="round"/>',
  help:
    '<circle cx="12" cy="12" r="9.2" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M9.6 9.6a2.5 2.5 0 0 1 4.9.8c0 1.6-2.4 2-2.4 3.3" fill="none" stroke="#ffffff" stroke-width="1.9" stroke-linecap="round"/>' +
    '<circle cx="12.1" cy="16.9" r="1.15" fill="#ffffff"/>',
  remote:
    '<rect x="3.2" y="4.2" width="17.6" height="11.6" rx="3" fill="url(#lg-fill)" stroke="url(#lg-rim)" stroke-width="1.45"/>' +
    '<path d="M2 19.4h20" stroke="url(#lg-rim)" stroke-width="2.2" stroke-linecap="round"/>',
};

export function icon(name: IconName, size = 20, label = ''): string {
  return `<svg class="ico ico-glass" width="${size}" height="${size}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}>${GLASS_ICONS[name]}</svg>`;
}
export type { IconName };

/** Liquid-glass paper-plane / arrow inside glossy cobalt CTA buttons. */
export const arrowCircle = () =>
  `<span class="btn-arrow" aria-hidden="true"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg></span>`;

// ---------------------------------------------------------------------------
// High-contrast frosted glass cards & dialog sections
// ---------------------------------------------------------------------------

type WinOpts = { icon?: IconName; cls?: string; id?: string; status?: string[]; toolbar?: string; inactive?: boolean; heading?: 'h1' | 'h2' | 'div' };

export function win(title: string, body: string, o: WinOpts = {}): string {
  const H = o.heading ?? 'h2';
  const tone = o.inactive ? ' grey' : '';
  const status = o.status?.length ? `<p class="box-foot">${o.status.join(' &nbsp;·&nbsp; ')}</p>` : '';
  return `<section class="box${tone} ${o.cls ?? ''}"${o.id ? ` id="${o.id}"` : ''}><${H} class="box-h"><span>${o.icon ? icon(o.icon, 20) : ''}${title}</span></${H}>
${o.toolbar ? `<div class="box-bar">${o.toolbar}</div>` : ''}<div class="box-b">${body}</div>${status}</section>`;
}

export function dialog(title: string, ico: IconName, text: string, buttons = '', cls = ''): string {
  return `<section class="box note ${cls}"><h2 class="box-h"><span>${title}</span></h2><div class="box-b"><div class="msg">${icon(ico, 28)}<div>${text}</div></div>${buttons ? `<div class="dialog-buttons">${buttons}</div>` : ''}</div></section>`;
}

export const button = (label: string, href: string, cls = '') => `<a class="btn ${cls}" href="${esc(href)}">${label}</a>`;

export function numbers(items: [value: number | string, label: string][]): string {
  return `<table class="numbers"><tr>${items
    .map(([v, l]) => `<td><b>${typeof v === 'number' ? fmt(v) : esc(v)}</b><span>${esc(l)}</span></td>`)
    .join('')}</tr></table>`;
}

// ---------------------------------------------------------------------------
// Page shell: Multicolored loop emblem + "madevisa" DM Sans logotype, animated icon nav,
// theme toggle, mobile hamburger drawer, aligned creative footer
// ---------------------------------------------------------------------------

export const NAV: { href: string; label: string; icon: IconName; short: string }[] = [
  { href: '/', label: 'Browse jobs abroad', icon: 'jobs', short: 'Jobs' },
  { href: '/jobs/visa-sponsorship', label: 'Jobs that state visa sponsorship', icon: 'visa', short: 'Visa jobs' },
  { href: '/destinations', label: 'Work visas by country', icon: 'globe', short: 'Work visas' },
  { href: '/cv-match', label: 'CV match', icon: 'cv', short: 'CV match' },
  { href: '/job-market', label: 'The job market, live', icon: 'chart', short: 'Job market' },
  { href: '/book', label: 'Free career guide book', icon: 'book', short: 'Book' },
];
const COMPANY_LINKS: { href: string; label: string }[] = [
  { href: '/about', label: 'About MadeVisa' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/editorial-policy', label: 'Editorial policy' },
  { href: '/contact', label: 'Contact' },
];
const LEGAL_LINKS: { href: string; label: string }[] = [
  { href: '/privacy', label: 'Privacy policy' },
  { href: '/terms', label: 'Terms of use' },
  { href: '/cookies', label: 'Cookies' },
  { href: '/disclaimer', label: 'Disclaimer' },
];

export type Page = {
  title: string;
  description: string;
  path: string;
  body: string;
  active?: string;
  noindex?: boolean;
  jsonLd?: unknown[];
  scripts?: string[];
  image?: string;
  status?: number;
};

export const BRAND_EMBLEM = '/assets/aistudio/Multicolored_Twisted_Loop_Emblem_1_ce7a51d1.png';

/** The book on Gumroad (free, pay what you want). ?wanted=true opens the checkout straight away. */
export const BOOK_URL = 'https://madevisa.gumroad.com/l/book?wanted=true';
export const BOOK_TITLE = 'How to Survive in the 2026–2027 Job Market';

const THEME_INIT = `<script>try{const t=localStorage.getItem('mv:theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme:dark)').matches))document.documentElement.dataset.theme='dark';}catch{}</script>`;

export function layout(p: Page): Response {
  const canonical = `${SITE}${p.path}`;
  const img = p.image ?? `${SITE}/og-logo.png`;
  const ld = (p.jsonLd ?? []).map((d) => `<script type="application/ld+json">${JSON.stringify(d).replace(/</g, '\\u003c')}</script>`).join('');
  const nav = NAV.map(
    (n) => `<a class="nav-link${p.active === n.href ? ' on' : ''}" href="${n.href}"${p.active === n.href ? ' aria-current="page"' : ''}>${icon(n.icon, 19)}<span>${n.short}</span></a>`
  ).join('');
  const mobileNav = NAV.map(
    (n, i) => `<a class="drawer-link${p.active === n.href ? ' on' : ''}" href="${n.href}" style="--i:${i}"${p.active === n.href ? ' aria-current="page"' : ''}><span class="drawer-ico">${icon(n.icon, 22)}</span><span class="drawer-text"><b>${n.short}</b><small>${esc(n.label)}</small></span><span class="drawer-chev" aria-hidden="true">→</span></a>`
  ).join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${esc(canonical)}">
${p.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta property="og:type" content="website"><meta property="og:site_name" content="MadeVisa">
<meta property="og:title" content="${esc(p.title)}"><meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${esc(canonical)}"><meta property="og:image" content="${esc(img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#f8f9fa">
<link rel="icon" href="/favicon.ico?v=${BUILD}" sizes="any">
<link rel="icon" href="/favicon.png?v=${BUILD}" type="image/png">
<link rel="shortcut icon" href="/favicon.png?v=${BUILD}" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${BUILD}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400..800;1,9..40,400..700&family=JetBrains+Mono:wght@400;500;600&display=swap">
${THEME_INIT}
<link rel="stylesheet" href="/retro.css?v=${BUILD}">
${ld}
</head>
<body>
${GLASS_DEFS}
<a class="skip" href="#main">Skip to content</a>
<header class="site-head">
  <div class="head-inner">
    <a class="logo" href="/" aria-label="madevisa home">
      <span class="logo-emblem"><img src="${BRAND_EMBLEM}" alt="" width="36" height="36" referrerpolicy="no-referrer"></span>
      <span class="logo-word">madevisa</span>
    </a>
    <nav class="site-nav" aria-label="Main">${nav}</nav>
    <div class="head-actions">
      <button type="button" class="theme-btn" data-theme-toggle aria-label="Toggle dark mode" title="Toggle light or dark mode">
        <svg class="ico ico-moon" width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.35 14.9A8.5 8.5 0 0 1 9.1 3.65a.75.75 0 0 0-.96-.96A9.75 9.75 0 1 0 21.31 15.86a.75.75 0 0 0-.96-.96Z"/></svg>
        <svg class="ico ico-sun" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l1.41 1.41"/></svg>
      </button>
      <button type="button" class="menu-btn" data-nav-toggle aria-label="Open menu" aria-expanded="false" aria-controls="mobile-drawer">
        <span class="ham" aria-hidden="true"><i></i><i></i><i></i></span>
      </button>
    </div>
  </div>
</header>
<div class="nav-backdrop" id="nav-backdrop" hidden></div>
<aside class="mobile-drawer" id="mobile-drawer" hidden aria-label="Mobile navigation">
  <div class="drawer-head">
    <span class="drawer-title">Menu</span>
    <button type="button" class="pop-x" data-nav-close aria-label="Close menu">×</button>
  </div>
  <nav class="drawer-nav" aria-label="Mobile">${mobileNav}</nav>
</aside>
<main id="main" class="page">${p.body}</main>
<footer class="site-foot">
  <div class="foot-inner">
    <div class="foot-grid">
      <div class="foot-brand-col">
        <a class="foot-logo" href="/" aria-label="madevisa home">
          <img src="${BRAND_EMBLEM}" alt="" width="34" height="34" referrerpolicy="no-referrer">
          <span class="foot-word">madevisa</span>
        </a>
        <p class="foot-headline">Skip the recruiter maze.<br>Apply straight at the source.</p>
        <p class="foot-note">Listings come directly from employers’ own careers pages, checked every 15 minutes. MadeVisa does not issue visas, act as an immigration adviser, or guarantee a job or visa.</p>
      </div>
      <div class="foot-col">
        <h3 class="foot-col-h">Explore</h3>
        <ul class="foot-list">${NAV.map((n) => `<li><a href="${n.href}">${esc(n.short)}</a></li>`).join('')}</ul>
      </div>
      <div class="foot-col">
        <h3 class="foot-col-h">MadeVisa</h3>
        <ul class="foot-list">${COMPANY_LINKS.map((m) => `<li><a href="${m.href}">${esc(m.label)}</a></li>`).join('')}</ul>
      </div>
      <div class="foot-col">
        <h3 class="foot-col-h">Legal</h3>
        <ul class="foot-list">${LEGAL_LINKS.map((m) => `<li><a href="${m.href}">${esc(m.label)}</a></li>`).join('')}</ul>
      </div>
    </div>
    <div class="foot-bottom">
      <p class="foot-rights">© 2026 MadeVisa · Direct Careers Pages · Refreshed Every 15 min</p>
      <p class="foot-signoff">Pack light. Apply direct.</p>
    </div>
  </div>
</footer>
${p.path === '/book' ? '' : bookPopup()}
<script src="/js/ui.js?v=${BUILD}" defer></script>
${(p.scripts ?? []).map((s) => `<script src="${s}?v=${BUILD}" defer></script>`).join('')}
</body>
</html>`;
  return new Response(html, {
    status: p.status ?? 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': p.noindex ? 'no-store' : 'public, max-age=120' },
  });
}

/** Floating high-contrast frosted corner card offering the free book. */
function bookPopup(): string {
  return `<aside class="book-pop" id="book-pop" hidden aria-label="Free book">
<section class="box"><h2 class="box-h"><span>${icon('book', 18)} Free PDF book</span><button type="button" class="pop-x" aria-label="Close" data-pop-close>×</button></h2>
<div class="box-b"><a href="/book" class="pop-cover"><img src="/book-cover.webp" alt="" width="74" height="104" loading="lazy"></a><div>
<p class="pop-title">${esc(BOOK_TITLE)}</p>
<p class="small">How AI is changing 40+ industries — and how to adapt with remote work, freelancing and your own product.</p>
<a class="btn btn-primary btn-pop" href="${BOOK_URL}" target="_blank" rel="noopener" data-pop-done>Download free PDF</a>
<p class="tiny">Free on Gumroad. Pay what you want to support MadeVisa.</p>
</div></div></section></aside>`;
}
