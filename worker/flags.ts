// Modern crisp vector flags (36 × 24 viewBox, rounded corners, subtle glass rim)
// adapted to MadeVisa's clean high-contrast design system.

import { esc } from './html';

const W = 36;
const H = 24;

const h3 = (a: string, b: string, c: string) =>
  `<rect width="36" height="8" fill="${a}"/><rect y="8" width="36" height="8" fill="${b}"/><rect y="16" width="36" height="8" fill="${c}"/>`;

const v3 = (a: string, b: string, c: string) =>
  `<rect width="12" height="24" fill="${a}"/><rect x="12" width="12" height="24" fill="${b}"/><rect x="24" width="12" height="24" fill="${c}"/>`;

const nordic = (bg: string, cross: string) =>
  `<rect width="36" height="24" fill="${bg}"/><rect x="11" width="4.4" height="24" fill="${cross}"/><rect y="9.8" width="36" height="4.4" fill="${cross}"/>`;

/** Crisp 5-point star centered at (cx, cy) with outer radius r. */
function star(cx: number, cy: number, r: number, fill = '#ffffff'): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.42;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

/** Crisp vector Union Jack inside 36×24 (can be scaled via <g transform> for Australia). */
const UNION_JACK = `<rect width="36" height="24" fill="#012169"/>
<path d="M0 0L36 24M36 0L0 24" stroke="#ffffff" stroke-width="5"/>
<path d="M0 0L36 24M36 0L0 24" stroke="#c8102e" stroke-width="2.1"/>
<path d="M18 0V24M0 12H36" stroke="#ffffff" stroke-width="7.4"/>
<path d="M18 0V24M0 12H36" stroke="#c8102e" stroke-width="4.2"/>`;

const US_STRIPES = Array.from({ length: 13 }, (_, i) => {
  const y = (i * H) / 13;
  const h = H / 13 + 0.15;
  return `<rect y="${y.toFixed(2)}" width="36" height="${h.toFixed(2)}" fill="${i % 2 === 0 ? '#b22234' : '#ffffff'}"/>`;
}).join('');

const US_STARS = [
  [3, 2.5], [6, 2.5], [9, 2.5], [12, 2.5],
  [4.5, 5], [7.5, 5], [10.5, 5],
  [3, 7.5], [6, 7.5], [9, 7.5], [12, 7.5],
  [4.5, 10], [7.5, 10], [10.5, 10],
]
  .map(([x, y]) => star(x, y, 0.85))
  .join('');

const FLAGS: Record<string, string> = {
  DE: h3('#111317', '#dd0000', '#ffce00'),
  AT: h3('#ed2939', '#ffffff', '#ed2939'),
  NL: h3('#ae1c28', '#ffffff', '#21468b'),
  EE: h3('#0072ce', '#111317', '#ffffff'),
  FR: v3('#0055a4', '#ffffff', '#ef4135'),
  BE: v3('#111317', '#fdda24', '#ef3340'),
  IT: v3('#009246', '#ffffff', '#ce2b37'),
  IE: v3('#169b62', '#ffffff', '#ff883e'),
  DK: nordic('#c8102e', '#ffffff'),
  SE: nordic('#006aa7', '#fecc00'),
  FI: nordic('#ffffff', '#003580'),
  ES: `<rect width="36" height="24" fill="#aa151b"/><rect y="6" width="36" height="12" fill="#f1bf00"/><rect x="8.2" y="8.6" width="3.8" height="6.2" rx="1.6" fill="#aa151b"/><rect x="9.1" y="9.8" width="2" height="2.4" rx="0.5" fill="#f1bf00"/><rect x="8.6" y="7.5" width="3" height="1.1" rx="0.5" fill="#c8102e"/>`,
  PT: `<rect width="14.4" height="24" fill="#046a38"/><rect x="14.4" width="21.6" height="24" fill="#da291c"/><circle cx="14.4" cy="12" r="4.6" fill="none" stroke="#ffdf00" stroke-width="1.4"/><rect x="12.5" y="9.7" width="3.8" height="4.6" rx="1.5" fill="#da291c" stroke="#ffdf00" stroke-width="0.7"/><rect x="13.4" y="10.7" width="2" height="2.6" rx="0.8" fill="#ffffff"/>`,
  JP: `<rect width="36" height="24" fill="#ffffff"/><circle cx="18" cy="12" r="6.4" fill="#bc002d"/>`,
  CA: `<rect width="36" height="24" fill="#ffffff"/><rect width="9" height="24" fill="#d80621"/><rect x="27" width="9" height="24" fill="#d80621"/><path d="M18 5.2l1.2 2.7 1.9-.7-.8 3.2 2.3-.9-.5 1.7 1.8.8-3.1 2.1.6 1.5-2.8-.4v3.4h-1.2v-3.4l-2.8.4.6-1.5-3.1-2.1 1.8-.8-.5-1.7 2.3.9-.8-3.2 1.9.7Z" fill="#d80621"/>`,
  US: `${US_STRIPES}<rect width="15" height="12.9" fill="#2c3566"/>${US_STARS}`,
  GB: UNION_JACK,
  AU: `<rect width="36" height="24" fill="#012169"/><g transform="scale(0.5)">${UNION_JACK}</g>${star(9, 18, 2.3)}${star(27.5, 5.5, 1.4)}${star(23.2, 11.2, 1.4)}${star(31.4, 9.8, 1.35)}${star(27.5, 18.6, 1.45)}${star(29.2, 13.8, 0.9)}`,
  SG: `<rect width="36" height="12" fill="#ee2536"/><rect y="12" width="36" height="12" fill="#ffffff"/><circle cx="8.6" cy="6" r="4.1" fill="#ffffff"/><circle cx="10.2" cy="6" r="3.4" fill="#ee2536"/>${star(12.2, 3.6, 0.95)}${star(14.5, 5.2, 0.95)}${star(13.6, 7.9, 0.95)}${star(10.8, 7.9, 0.95)}${star(9.9, 5.2, 0.95)}`,
  AE: `<rect x="9.5" width="26.5" height="8" fill="#00732f"/><rect x="9.5" y="8" width="26.5" height="8" fill="#ffffff"/><rect x="9.5" y="16" width="26.5" height="8" fill="#111317"/><rect width="9.5" height="24" fill="#e11d2a"/>`,
  CY: `<rect width="36" height="24" fill="#ffffff"/><path d="M10.2 13.4c1.2-2.2 4.3-3.5 7.4-3.3 2.5.1 4.6-1.2 7.2-2.9l1 .8c-1.8 1.9-3.6 3.5-3.4 4.8-1.9.7-4.5 1.8-6.9 2.3-2.1.4-4.3-.2-5.3-1.7Z" fill="#d57800"/><path d="M13 17.2c1.8 1.4 3.7 1.8 5 1.3 1.3.5 3.2.1 5-1.3" fill="none" stroke="#4e6b3a" stroke-width="1.5" stroke-linecap="round"/>`,
};

/** Inline crisp modern vector SVG flag. `size` is drawn width in px (3:2 ratio). */
export function flag(code: string, size = 36, label = ''): string {
  const artwork = FLAGS[code];
  if (!artwork) return '';
  const h = Math.round((size * H) / W);
  const clipId = `mv-fl-${code.toLowerCase()}`;
  return `<svg class="flag" width="${size}" height="${h}" viewBox="0 0 ${W} ${H}" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'}><defs><clipPath id="${clipId}"><rect width="${W}" height="${H}" rx="4"/></clipPath></defs><g clip-path="url(#${clipId})">${artwork}</g><rect x="0.5" y="0.5" width="${W - 1}" height="${H - 1}" rx="3.6" fill="none" stroke="rgba(10,14,26,0.14)" stroke-width="1"/></svg>`;
}

export const hasFlag = (code: string) => code in FLAGS;
