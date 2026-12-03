// Shared crisp circular vector country flags + circular Remote badge
// used identically by both server-rendered job cards (worker/parts.ts) and client filtering (client/board.ts).

const escAttr = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const h3 = (a: string, b: string, c: string) =>
  `<rect width="24" height="8" fill="${a}"/><rect y="8" width="24" height="8" fill="${b}"/><rect y="16" width="24" height="8" fill="${c}"/>`;

const h2 = (a: string, b: string) =>
  `<rect width="24" height="12" fill="${a}"/><rect y="12" width="24" height="12" fill="${b}"/>`;

const v3 = (a: string, b: string, c: string) =>
  `<rect width="8" height="24" fill="${a}"/><rect x="8" width="8" height="24" fill="${b}"/><rect x="16" width="8" height="24" fill="${c}"/>`;

const nordic = (bg: string, cross: string, inner?: string) =>
  `<rect width="24" height="24" fill="${bg}"/><rect x="7" width="4" height="24" fill="${cross}"/><rect y="10" width="24" height="4" fill="${cross}"/>` +
  (inner ? `<rect x="8.1" width="1.8" height="24" fill="${inner}"/><rect y="11.1" width="24" height="1.8" fill="${inner}"/>` : '');

function star(cx: number, cy: number, r: number, fill = '#ffffff'): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.42;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

const UNION_JACK = `<rect width="24" height="24" fill="#012169"/>
<path d="M0 0L24 24M24 0L0 24" stroke="#ffffff" stroke-width="4.4"/>
<path d="M0 0L24 24M24 0L0 24" stroke="#c8102e" stroke-width="1.8"/>
<path d="M12 0V24M0 12H24" stroke="#ffffff" stroke-width="6.2"/>
<path d="M12 0V24M0 12H24" stroke="#c8102e" stroke-width="3.6"/>`;

const US_STRIPES = Array.from({ length: 13 }, (_, i) => {
  const y = (i * 24) / 13;
  return `<rect y="${y.toFixed(2)}" width="24" height="2" fill="${i % 2 === 0 ? '#b22234' : '#ffffff'}"/>`;
}).join('');

/** Centered 24×24 flag artwork clipped to a clean circle. */
const CIRCLE_FLAGS: Record<string, string> = {
  DE: h3('#111317', '#dd0000', '#ffce00'),
  AT: h3('#ed2939', '#ffffff', '#ed2939'),
  NL: h3('#ae1c28', '#ffffff', '#21468b'),
  LU: h3('#ed2939', '#ffffff', '#00a1de'),
  EE: h3('#0072ce', '#111317', '#ffffff'),
  HU: h3('#ce2939', '#ffffff', '#477050'),
  BG: h3('#ffffff', '#00966e', '#d62612'),
  LT: h3('#fdb913', '#006a44', '#c1272d'),
  LV: `<rect width="24" height="24" fill="#9e3039"/><rect y="9.6" width="24" height="4.8" fill="#ffffff"/>`,
  UA: h2('#0057b7', '#ffd700'),
  PL: h2('#ffffff', '#dc143c'),
  ID: h2('#ce1126', '#ffffff'),
  FR: v3('#0055a4', '#ffffff', '#ef4135'),
  BE: v3('#111317', '#fdda24', '#ef3340'),
  IT: v3('#009246', '#ffffff', '#ce2b37'),
  IE: v3('#169b62', '#ffffff', '#ff883e'),
  RO: v3('#002b7f', '#fcd116', '#ce1126'),
  MX: `${v3('#006847', '#ffffff', '#ce1126')}<circle cx="12" cy="12" r="2.1" fill="#8b5a2b"/>`,
  DK: nordic('#c8102e', '#ffffff'),
  SE: nordic('#006aa7', '#fecc00'),
  FI: nordic('#ffffff', '#003580'),
  NO: nordic('#ba0c2f', '#ffffff', '#00205b'),
  IS: nordic('#02529c', '#ffffff', '#dc1e35'),
  CH: `<rect width="24" height="24" fill="#d52b1e"/><rect x="9.6" y="5" width="4.8" height="14" rx="0.6" fill="#ffffff"/><rect x="5" y="9.6" width="14" height="4.8" rx="0.6" fill="#ffffff"/>`,
  ES: `<rect width="24" height="24" fill="#aa151b"/><rect y="6" width="24" height="12" fill="#f1bf00"/><rect x="6.2" y="8.8" width="3.4" height="5.6" rx="1.4" fill="#aa151b"/><rect x="7.1" y="9.9" width="1.6" height="2.2" rx="0.4" fill="#f1bf00"/>`,
  PT: `<rect width="9.6" height="24" fill="#046a38"/><rect x="9.6" width="14.4" height="24" fill="#da291c"/><circle cx="9.6" cy="12" r="4" fill="none" stroke="#ffdf00" stroke-width="1.3"/><rect x="8.1" y="10.1" width="3" height="3.8" rx="1.2" fill="#da291c" stroke="#ffdf00" stroke-width="0.6"/><rect x="8.8" y="10.9" width="1.6" height="2.1" rx="0.6" fill="#ffffff"/>`,
  JP: `<rect width="24" height="24" fill="#ffffff"/><circle cx="12" cy="12" r="5.6" fill="#bc002d"/>`,
  CA: `<rect width="24" height="24" fill="#ffffff"/><rect width="5.8" height="24" fill="#d80621"/><rect x="18.2" width="5.8" height="24" fill="#d80621"/><path d="M12 5.4l1.1 2.5 1.8-.6-.7 2.9 2-.8-.4 1.5 1.6.7-2.8 1.9.5 1.3-2.5-.3v3.1h-1.2v-3.1l-2.5.3.5-1.3-2.8-1.9 1.6-.7-.4-1.5 2 .8-.7-2.9 1.8.6Z" fill="#d80621"/>`,
  US: `${US_STRIPES}<rect width="12.5" height="12.9" fill="#2c3566"/>${star(3.2, 3.2, 1.05)}${star(6.6, 3.2, 1.05)}${star(10, 3.2, 1.05)}${star(4.9, 6.4, 1.05)}${star(8.3, 6.4, 1.05)}${star(3.2, 9.6, 1.05)}${star(6.6, 9.6, 1.05)}${star(10, 9.6, 1.05)}`,
  GB: UNION_JACK,
  AU: `<rect width="24" height="24" fill="#012169"/><g transform="scale(0.52)">${UNION_JACK}</g>${star(6.4, 17.6, 2.1)}${star(18.2, 6.2, 1.3)}${star(15.2, 11.4, 1.3)}${star(20.6, 10.6, 1.2)}${star(18.2, 18.2, 1.4)}`,
  NZ: `<rect width="24" height="24" fill="#012169"/><g transform="scale(0.52)">${UNION_JACK}</g>${star(17.8, 6.4, 1.4, '#cc142b')}${star(15.2, 11.5, 1.3, '#cc142b')}${star(20.4, 10.8, 1.2, '#cc142b')}${star(17.8, 17.8, 1.5, '#cc142b')}`,
  SG: `<rect width="24" height="12" fill="#ee2536"/><rect y="12" width="24" height="12" fill="#ffffff"/><circle cx="7.4" cy="6.6" r="3.4" fill="#ffffff"/><circle cx="8.8" cy="6.6" r="2.8" fill="#ee2536"/>${star(10.8, 4.7, 0.85)}${star(12.8, 6.1, 0.85)}${star(12, 8.3, 0.85)}${star(9.6, 8.3, 0.85)}${star(8.8, 6.1, 0.85)}`,
  AE: `<rect x="7" width="17" height="8" fill="#00732f"/><rect x="7" y="8" width="17" height="8" fill="#ffffff"/><rect x="7" y="16" width="17" height="8" fill="#111317"/><rect width="7" height="24" fill="#e11d2a"/>`,
  CY: `<rect width="24" height="24" fill="#ffffff"/><path d="M5.8 13.2c1-1.9 3.6-3 6.2-2.8 2.1.1 3.9-1 6-2.4l.8.7c-1.5 1.6-3 3-2.8 4-1.6.6-3.7 1.5-5.7 1.9-1.8.4-3.6-.2-4.5-1.4Z" fill="#d57800"/><path d="M8.4 16.5c1.5 1.2 3 1.5 4 1 1 .5 2.5.2 4-1" fill="none" stroke="#4e6b3a" stroke-width="1.3" stroke-linecap="round"/>`,
  CZ: `<rect width="24" height="12" fill="#ffffff"/><rect y="12" width="24" height="12" fill="#d7141a"/><polygon points="0,0 12.5,12 0,24" fill="#11457e"/>`,
  SK: `${h3('#ffffff', '#0b4ea2', '#ee1c25')}<rect x="5" y="7.5" width="4.4" height="6.2" rx="2" fill="#ee1c25" stroke="#ffffff" stroke-width="0.7"/><path d="M7.2 8.7v3.6M6 10h2.4M5.8 11.4h2.8" stroke="#ffffff" stroke-width="0.7"/>`,
  SI: `${h3('#ffffff', '#005da4', '#ed1c24')}<rect x="5" y="5.5" width="3.8" height="4.6" rx="1.6" fill="#005da4" stroke="#ffffff" stroke-width="0.6"/>`,
  HR: `${h3('#ff0000', '#ffffff', '#171796')}<rect x="9.6" y="8.2" width="4.8" height="5.8" rx="1.6" fill="#ff0000" stroke="#ffffff" stroke-width="0.6"/>`,
  GR: `<rect width="24" height="24" fill="#0d5eaf"/><rect y="2.7" width="24" height="2.6" fill="#ffffff"/><rect y="8" width="24" height="2.6" fill="#ffffff"/><rect y="13.3" width="24" height="2.6" fill="#ffffff"/><rect y="18.6" width="24" height="2.6" fill="#ffffff"/><rect width="11" height="11" fill="#0d5eaf"/><rect x="4.3" width="2.4" height="11" fill="#ffffff"/><rect y="4.3" width="11" height="2.4" fill="#ffffff"/>`,
  MT: `<rect width="12" height="24" fill="#ffffff"/><rect x="12" width="12" height="24" fill="#cf142b"/><path d="M5.5 6.2v3.6M3.7 8h3.6" stroke="#9ca3af" stroke-width="1.3"/>`,
  TR: `<rect width="24" height="24" fill="#e30a17"/><circle cx="10.2" cy="12" r="4.8" fill="#ffffff"/><circle cx="11.5" cy="12" r="3.8" fill="#e30a17"/>${star(15.6, 12, 1.9)}`,
  IN: `${h3('#ff9933', '#ffffff', '#138808')}<circle cx="12" cy="12" r="2.7" fill="none" stroke="#000080" stroke-width="0.9"/><circle cx="12" cy="12" r="0.7" fill="#000080"/>`,
  KR: `<rect width="24" height="24" fill="#ffffff"/><path d="M7.2 12a4.8 4.8 0 0 1 9.6 0 2.4 2.4 0 0 1-4.8 0 2.4 2.4 0 0 0-4.8 0Z" fill="#cd2e3a"/><path d="M16.8 12a4.8 4.8 0 0 1-9.6 0 2.4 2.4 0 0 1 4.8 0 2.4 2.4 0 0 0 4.8 0Z" fill="#0047a0"/>`,
  BR: `<rect width="24" height="24" fill="#009c3b"/><polygon points="12,3.4 21.4,12 12,20.6 2.6,12" fill="#ffdf00"/><circle cx="12" cy="12" r="4.2" fill="#002776"/><path d="M8.1 11.2c2.5-.9 5.3-.5 7.8.9" fill="none" stroke="#ffffff" stroke-width="1"/>`,
  IL: `<rect width="24" height="24" fill="#ffffff"/><rect y="3.2" width="24" height="2.4" fill="#0038b8"/><rect y="18.4" width="24" height="2.4" fill="#0038b8"/><polygon points="12,8.2 15.3,13.9 8.7,13.9" fill="none" stroke="#0038b8" stroke-width="1"/><polygon points="12,15.8 15.3,10.1 8.7,10.1" fill="none" stroke="#0038b8" stroke-width="1"/>`,
  AZ: `${h3('#00b5e2', '#ef3340', '#509e2f')}<circle cx="11.2" cy="12" r="2.6" fill="#ffffff"/><circle cx="12.1" cy="12" r="2.1" fill="#ef3340"/>${star(14.5, 12, 1.1)}`,
  GE: `<rect width="24" height="24" fill="#ffffff"/><rect x="10.2" width="3.6" height="24" fill="#ff0000"/><rect y="10.2" width="24" height="3.6" fill="#ff0000"/><path d="M5.5 4.2v3.6M3.7 6h3.6M18.5 4.2v3.6M16.7 6h3.6M5.5 16.2v3.6M3.7 18h3.6M18.5 16.2v3.6M16.7 18h3.6" stroke="#ff0000" stroke-width="1.3"/>`,
  ZA: `<rect width="24" height="12" fill="#e03c31"/><rect y="12" width="24" height="12" fill="#001489"/><path d="M0 0L11 12L0 24M11 12H24" fill="none" stroke="#ffffff" stroke-width="5.6"/><path d="M0 0L11 12L0 24M11 12H24" fill="none" stroke="#007749" stroke-width="3.4"/><polygon points="0,4.5 7.2,12 0,19.5" fill="#111317" stroke="#ffb81c" stroke-width="1.4"/>`,
  AR: `${h3('#74acdf', '#ffffff', '#74acdf')}<circle cx="12" cy="12" r="2.2" fill="#f6b40e"/>`,
  CO: `<rect width="24" height="12" fill="#fcd116"/><rect y="12" width="24" height="6" fill="#003893"/><rect y="18" width="24" height="6" fill="#ce1126"/>`,
  CL: `<rect width="24" height="12" fill="#ffffff"/><rect y="12" width="24" height="12" fill="#d52b1e"/><rect width="12" height="12" fill="#0039a6"/>${star(6, 6, 2.4)}`,
  HK: `<rect width="24" height="24" fill="#de2910"/><circle cx="12" cy="12" r="4.2" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-dasharray="2.4 2.2"/>`,
  TW: `<rect width="24" height="24" fill="#fe0000"/><rect width="12" height="12" fill="#000095"/><circle cx="6.2" cy="6.2" r="2.6" fill="#ffffff"/>`,
  MY: `${US_STRIPES}<rect width="12.5" height="12.9" fill="#010066"/><circle cx="5.4" cy="6.5" r="3" fill="#ffcc00"/><circle cx="6.6" cy="6.5" r="2.5" fill="#010066"/>${star(9.2, 6.5, 1.5, '#ffcc00')}`,
  PH: `<rect width="24" height="12" fill="#0038a8"/><rect y="12" width="24" height="12" fill="#ce1126"/><polygon points="0,0 11.5,12 0,24" fill="#ffffff"/><circle cx="4.5" cy="12" r="2.1" fill="#fcd116"/>`,
  VN: `<rect width="24" height="24" fill="#da251d"/>${star(12, 12, 5.2, '#ffff00')}`,
  TH: `<rect width="24" height="24" fill="#a51931"/><rect y="4" width="24" height="16" fill="#f4f5f8"/><rect y="8" width="24" height="8" fill="#2d2a4a"/>`,
  QA: `<rect width="24" height="24" fill="#8d1b3d"/><polygon points="0,0 8,0 10.2,2.4 8,4.8 10.2,7.2 8,9.6 10.2,12 8,14.4 10.2,16.8 8,19.2 10.2,21.6 8,24 0,24" fill="#ffffff"/>`,
  SA: `<rect width="24" height="24" fill="#006c35"/><path d="M6.5 10.8h11M7.5 14.5h9" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/>`,
  RS: h3('#c6363c', '#0c4076', '#ffffff'),
};

/** Crisp circular vector country flag SVG. Falls back to a clean neutral country code circle for unlisted territories. */
export function circleFlag(code: string | null | undefined, size = 40, label = ''): string {
  const cc = (code ?? '').toUpperCase().trim();
  const art = CIRCLE_FLAGS[cc];
  if (art) {
    return `<svg class="cflag" width="${size}" height="${size}" viewBox="0 0 24 24" ${label ? `role="img" aria-label="${escAttr(label)}" title="${escAttr(label)}"` : 'aria-hidden="true"'}>${art}<circle cx="12" cy="12" r="11.45" fill="none" stroke="rgba(10,14,26,0.14)" stroke-width="1.1"/></svg>`;
  }
  if (cc.length === 2) {
    return `<span class="cflag cflag-code" style="width:${size}px;height:${size}px" ${label ? `title="${escAttr(label)}"` : ''} aria-hidden="true">${escAttr(cc)}</span>`;
  }
  return '';
}

/** Distinctive custom orbital-planet Remote icon (tilted orbital ring + stylized world + signal beacon). */
export function circleRemote(size = 26): string {
  return `<span class="cflag cflag-remote" style="width:${size}px;height:${size}px" title="Remote role" aria-label="Remote role"><svg width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" aria-hidden="true"><circle cx="14" cy="14" r="13.5" fill="currentColor" fill-opacity="0.12"/><circle cx="14" cy="14" r="7.4" fill="currentColor" fill-opacity="0.16" stroke="currentColor" stroke-width="1.65"/><path d="M9.6 11.4c1.3-.9 2.9-.7 3.7.3.6.7.3 1.9 1.2 2.4.9.5 2.4.1 3.4 1.1.7.7.6 2-.1 3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8.6 16.4c1.2.4 2.1 1.1 2.5 2.3" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="14" cy="14" rx="11.6" ry="4.4" transform="rotate(-24 14 14)" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="22 5 6 4"/><circle cx="22.8" cy="10.1" r="2.2" fill="currentColor"/></svg></span>`;
}

/** Distinctive custom world emblem for the compact All Countries selector and multi-location roles. */
export function circleWorld(size = 28, label = 'All countries'): string {
  return `<svg class="cflag cflag-world" width="${size}" height="${size}" viewBox="0 0 28 28" fill="none" ${label ? `role="img" aria-label="${escAttr(label)}" title="${escAttr(label)}"` : 'aria-hidden="true"'}><circle cx="14" cy="14" r="13.2" fill="#eef4ff"/><circle cx="14" cy="14" r="7.6" fill="#1951fc" fill-opacity="0.12" stroke="#1951fc" stroke-width="1.6"/><path d="M9.5 11.6c1.5-1 3.1-.7 3.9.4.6.8.2 2 1.2 2.5 1 .5 2.4 0 3.4 1 .7.7.6 2-.2 2.9" stroke="#1951fc" stroke-width="1.55" stroke-linecap="round"/><path d="M8.6 16.4c1.2.5 2.1 1.2 2.5 2.4" stroke="#1951fc" stroke-width="1.5" stroke-linecap="round"/><ellipse cx="14" cy="14" rx="11.5" ry="4.4" transform="rotate(-24 14 14)" stroke="#6366f1" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="22 5 6 4"/><circle cx="22.6" cy="10.2" r="2.3" fill="#00b4d8"/></svg>`;
}

/**
 * Compact circular media next to a job's city/country line:
 * - Country job -> circular country flag
 * - Remote-only job -> bespoke orbital Remote world icon
 * - Country + Remote -> circular country flag paired with orbital Remote world icon
 * - Multi-location without country -> custom world emblem
 */
export function jobCircleFlags(country: string | null | undefined, remote: boolean, countryLabel = '', size = 22): string {
  const cf = country ? circleFlag(country, size, countryLabel) : '';
  const remSize = Math.max(26, size + 4);
  if (cf && remote) return `<span class="jc-flags">${cf}${circleRemote(remSize)}</span>`;
  if (cf) return `<span class="jc-flags">${cf}</span>`;
  if (remote) return `<span class="jc-flags">${circleRemote(remSize)}</span>`;
  return `<span class="jc-flags">${circleWorld(remSize, 'International role')}</span>`;
}
