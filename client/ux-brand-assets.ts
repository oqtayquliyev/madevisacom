// MadeVisa Brand Identity Asset Library — Custom Vector Country Flags (4 Brand Coloring Styles),
// 24 Grouped Icon Assets (4 Visual Styles), and 4 Codified Signature Brand Backgrounds.

export type FlagStyle = 'original' | 'cobalt' | 'obsidian' | 'pastel';
export type FlagShape = 'rect' | 'circle' | 'stamp';

export type BrandCountryFlag = {
  code: string;
  name: string;
  visaProgram: string;
  region: string;
  renderSvg: (style: FlagStyle) => string;
};

type HueKey = 'black' | 'red' | 'crimson' | 'navy' | 'blue' | 'yellow' | 'green' | 'orange' | 'white';

const HUE_MAPS: Record<FlagStyle, Record<HueKey, string>> = {
  original: {
    black: '#111317',
    red: '#DD0000',
    crimson: '#C8102E',
    navy: '#012169',
    blue: '#0055A4',
    yellow: '#FFCE00',
    green: '#169B62',
    orange: '#FF883E',
    white: '#FFFFFF',
  },
  pastel: {
    black: '#4A5162',
    red: '#F27C88',
    crimson: '#EA748A',
    navy: '#6D85D6',
    blue: '#7DA8F5',
    yellow: '#F7DC79',
    green: '#74CFA6',
    orange: '#F8B07E',
    white: '#FBFBFD',
  },
  cobalt: {
    black: '#06154F',
    red: '#1951FC',
    crimson: '#1D4ED8',
    navy: '#0B2CB1',
    blue: '#3781FC',
    yellow: '#93C5FD',
    green: '#2563EB',
    orange: '#60A5FA',
    white: '#EFF6FF',
  },
  obsidian: {
    black: '#060912',
    red: '#334155',
    crimson: '#1E293B',
    navy: '#0F172A',
    blue: '#475569',
    yellow: '#CBD5E1',
    green: '#64748B',
    orange: '#94A3B8',
    white: '#F8FAFC',
  },
};

function h(style: FlagStyle, hue: HueKey): string {
  return HUE_MAPS[style][hue];
}

function star(cx: number, cy: number, r: number, fill: string): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.42;
    pts.push(`${(cx + Math.cos(a) * rad).toFixed(2)},${(cy + Math.sin(a) * rad).toFixed(2)}`);
  }
  return `<polygon points="${pts.join(' ')}" fill="${fill}"/>`;
}

function unionJack(s: FlagStyle): string {
  return `<rect width="64" height="44" fill="${h(s, 'navy')}"/>
    <path d="M0 0L64 44M64 0L0 44" stroke="${h(s, 'white')}" stroke-width="8.8"/>
    <path d="M0 0L64 44M64 0L0 44" stroke="${h(s, 'crimson')}" stroke-width="3.8"/>
    <path d="M32 0V44M0 22H64" stroke="${h(s, 'white')}" stroke-width="13"/>
    <path d="M32 0V44M0 22H64" stroke="${h(s, 'crimson')}" stroke-width="7.4"/>`;
}

export const BRAND_FLAGS: BrandCountryFlag[] = [
  {
    code: 'DE',
    name: 'Germany',
    visaProgram: 'EU Blue Card · Chancenkarte',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="14.7" fill="${h(s, 'black')}"/>
      <rect y="14.7" width="64" height="14.7" fill="${h(s, 'red')}"/>
      <rect y="29.3" width="64" height="14.7" fill="${h(s, 'yellow')}"/>
    </svg>`,
  },
  {
    code: 'NL',
    name: 'Netherlands',
    visaProgram: 'IND Highly Skilled Migrant',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="14.7" fill="${h(s, 'crimson')}"/>
      <rect y="14.7" width="64" height="14.7" fill="${h(s, 'white')}"/>
      <rect y="29.3" width="64" height="14.7" fill="${h(s, 'blue')}"/>
    </svg>`,
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    visaProgram: 'Skilled Worker · Global Talent',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">${unionJack(s)}</svg>`,
  },
  {
    code: 'CH',
    name: 'Switzerland',
    visaProgram: 'Permit B · Non-EU Quota',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${h(s, 'red')}"/>
      <rect x="27" y="9" width="10" height="26" rx="1" fill="${h(s, 'white')}"/>
      <rect x="19" y="17" width="26" height="10" rx="1" fill="${h(s, 'white')}"/>
    </svg>`,
  },
  {
    code: 'US',
    name: 'United States',
    visaProgram: 'H-1B · O-1 · L-1 Transfer',
    region: 'North America',
    renderSvg: (s) => {
      const stripes = Array.from({ length: 13 }, (_, i) => {
        const y = (i * 44) / 13;
        return `<rect y="${y.toFixed(2)}" width="64" height="${(44 / 13 + 0.2).toFixed(2)}" fill="${i % 2 === 0 ? h(s, 'crimson') : h(s, 'white')}"/>`;
      }).join('');
      const stars = [
        [4.8, 4.4], [10.4, 4.4], [16, 4.4], [21.6, 4.4],
        [7.6, 8.8], [13.2, 8.8], [18.8, 8.8],
        [4.8, 13.2], [10.4, 13.2], [16, 13.2], [21.6, 13.2],
        [7.6, 17.6], [13.2, 17.6], [18.8, 17.6],
      ]
        .map(([x, y]) => star(x, y, 1.4, h(s, 'white')))
        .join('');
      return `<svg viewBox="0 0 64 44" aria-hidden="true">${stripes}<rect width="26.8" height="23.7" fill="${h(s, 'navy')}"/>${stars}</svg>`;
    },
  },
  {
    code: 'CA',
    name: 'Canada',
    visaProgram: 'Global Talent Stream · LMIA',
    region: 'North America',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${h(s, 'white')}"/>
      <rect width="16" height="44" fill="${h(s, 'crimson')}"/>
      <rect x="48" width="16" height="44" fill="${h(s, 'crimson')}"/>
      <path d="M32 9.5l2.1 4.9 3.4-1.3-1.4 5.8 4.1-1.6-.9 3.1 3.2 1.4-5.5 3.8 1.1 2.7-5-.7v6.1h-2.2v-6.1l-5 .7 1.1-2.7-5.5-3.8 3.2-1.4-.9-3.1 4.1 1.6-1.4-5.8 3.4 1.3Z" fill="${h(s, 'crimson')}"/>
    </svg>`,
  },
  {
    code: 'SE',
    name: 'Sweden',
    visaProgram: 'Work Permit · EU Blue Card',
    region: 'Nordics',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${h(s, 'blue')}"/>
      <rect x="19" width="8" height="44" fill="${h(s, 'yellow')}"/>
      <rect y="18" width="64" height="8" fill="${h(s, 'yellow')}"/>
    </svg>`,
  },
  {
    code: 'IE',
    name: 'Ireland',
    visaProgram: 'Critical Skills Employment Permit',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="21.4" height="44" fill="${h(s, 'green')}"/>
      <rect x="21.4" width="21.3" height="44" fill="${h(s, 'white')}"/>
      <rect x="42.7" width="21.3" height="44" fill="${h(s, 'orange')}"/>
    </svg>`,
  },
  {
    code: 'FR',
    name: 'France',
    visaProgram: 'Passeport Talent · French Tech',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="21.4" height="44" fill="${h(s, 'blue')}"/>
      <rect x="21.4" width="21.3" height="44" fill="${h(s, 'white')}"/>
      <rect x="42.7" width="21.3" height="44" fill="${h(s, 'red')}"/>
    </svg>`,
  },
  {
    code: 'ES',
    name: 'Spain',
    visaProgram: 'Highly Qualified · Digital Nomad',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="11" fill="${h(s, 'crimson')}"/>
      <rect y="11" width="64" height="22" fill="${h(s, 'yellow')}"/>
      <rect y="33" width="64" height="11" fill="${h(s, 'crimson')}"/>
      <rect x="14.5" y="15.8" width="6.8" height="11.2" rx="2.8" fill="${h(s, 'crimson')}"/>
      <rect x="16.1" y="18" width="3.6" height="4.4" rx="0.8" fill="${h(s, 'yellow')}"/>
      <rect x="15.2" y="13.8" width="5.4" height="2" rx="0.8" fill="${h(s, 'red')}"/>
    </svg>`,
  },
  {
    code: 'JP',
    name: 'Japan',
    visaProgram: 'HSP Points · Engineer Visa',
    region: 'APAC',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${h(s, 'white')}"/>
      <circle cx="32" cy="22" r="11.8" fill="${h(s, 'crimson')}"/>
    </svg>`,
  },
  {
    code: 'SG',
    name: 'Singapore',
    visaProgram: 'Employment Pass · COMPASS',
    region: 'APAC',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="22" fill="${h(s, 'red')}"/>
      <rect y="22" width="64" height="22" fill="${h(s, 'white')}"/>
      <circle cx="15.4" cy="11" r="7.4" fill="${h(s, 'white')}"/>
      <circle cx="18.2" cy="11" r="6.2" fill="${h(s, 'red')}"/>
      ${star(21.8, 6.6, 1.7, h(s, 'white'))}
      ${star(25.8, 9.5, 1.7, h(s, 'white'))}
      ${star(24.2, 14.3, 1.7, h(s, 'white'))}
      ${star(19.2, 14.3, 1.7, h(s, 'white'))}
      ${star(17.7, 9.5, 1.7, h(s, 'white'))}
    </svg>`,
  },
  {
    code: 'AU',
    name: 'Australia',
    visaProgram: 'Skills in Demand (482) · 186',
    region: 'APAC',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${h(s, 'navy')}"/>
      <g transform="scale(0.5)">${unionJack(s)}</g>
      ${star(16, 33, 4.1, h(s, 'white'))}
      ${star(49, 10, 2.5, h(s, 'white'))}
      ${star(41.2, 20.4, 2.5, h(s, 'white'))}
      ${star(55.8, 18, 2.4, h(s, 'white'))}
      ${star(49, 34, 2.6, h(s, 'white'))}
      ${star(52, 25.4, 1.6, h(s, 'white'))}
    </svg>`,
  },
  {
    code: 'PL',
    name: 'Poland',
    visaProgram: 'EU Blue Card · Poland.Business Harbour',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="22" fill="${h(s, 'white')}"/>
      <rect y="22" width="64" height="22" fill="${h(s, 'crimson')}"/>
    </svg>`,
  },
  {
    code: 'AT',
    name: 'Austria',
    visaProgram: 'Red-White-Red Card',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="14.7" fill="${h(s, 'red')}"/>
      <rect y="14.7" width="64" height="14.7" fill="${h(s, 'white')}"/>
      <rect y="29.3" width="64" height="14.7" fill="${h(s, 'red')}"/>
    </svg>`,
  },
  {
    code: 'DK',
    name: 'Denmark',
    visaProgram: 'Pay Limit Scheme · Fast-Track',
    region: 'Nordics',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${h(s, 'crimson')}"/>
      <rect x="19" width="7.6" height="44" fill="${h(s, 'white')}"/>
      <rect y="18.2" width="64" height="7.6" fill="${h(s, 'white')}"/>
    </svg>`,
  },
];

// ============================================================================
// 24 Grouped Brand Icon Assets (4 Functional Families × 4 Styling Treatments)
// ============================================================================

export type IconGroupId = 'all' | 'discovery' | 'mobility' | 'candidate' | 'system';
export type IconVisualStyle = 'outline' | 'duotone' | 'obsidian' | 'cobalt';

export type BrandIconAsset = {
  id: string;
  name: string;
  group: Exclude<IconGroupId, 'all'>;
  groupLabel: string;
  paths: string;
};

export const BRAND_ICON_GROUPS: { id: IconGroupId; label: string }[] = [
  { id: 'all', label: 'All 24 Assets' },
  { id: 'discovery', label: 'Discovery & Search' },
  { id: 'mobility', label: 'Visa & Mobility' },
  { id: 'candidate', label: 'Candidate & CV' },
  { id: 'system', label: 'Data & Edge' },
];

export const BRAND_ICON_ASSETS: BrandIconAsset[] = [
  // Discovery & Search
  {
    id: 'briefcase',
    name: 'Role Briefcase',
    group: 'discovery',
    groupLabel: 'Discovery',
    paths: '<rect x="3" y="7" width="18" height="13" rx="2.8" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="M8.5 7V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M3 12.5h18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    id: 'search',
    name: 'Instant Search',
    group: 'discovery',
    groupLabel: 'Discovery',
    paths: '<circle cx="11" cy="11" r="7" fill="var(--ic-fill)" stroke="currentColor" stroke-width="2"/><path d="m16.2 16.2 4.5 4.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  },
  {
    id: 'sliders',
    name: 'Filter Matrix',
    group: 'discovery',
    groupLabel: 'Discovery',
    paths: '<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="9" cy="6" r="2.3" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="16" cy="12" r="2.3" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="11" cy="18" r="2.3" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/>',
  },
  {
    id: 'freshness',
    name: 'Freshness Ring',
    group: 'discovery',
    groupLabel: 'Discovery',
    paths: '<circle cx="12" cy="12" r="9" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="M12 7v5l3.5 2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'bookmark',
    name: 'Saved Role',
    group: 'discovery',
    groupLabel: 'Discovery',
    paths: '<path d="M6 4.5A2 2 0 0 1 8 2.5h8a2 2 0 0 1 2 2V21l-6-3.8L6 21V4.5Z" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  },
  {
    id: 'salary',
    name: 'Compensation',
    group: 'discovery',
    groupLabel: 'Discovery',
    paths: '<rect x="2.5" y="5.5" width="19" height="13" rx="2.6" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M6.5 9v6M17.5 9v6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },

  // Visa & Mobility
  {
    id: 'passport',
    name: 'Work Passport',
    group: 'mobility',
    groupLabel: 'Mobility',
    paths: '<rect x="4.5" y="2.8" width="15" height="18.4" rx="2.8" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="10.2" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8.5 16.8h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  },
  {
    id: 'globe',
    name: 'Global Index',
    group: 'mobility',
    groupLabel: 'Mobility',
    paths: '<circle cx="12" cy="12" r="9" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><ellipse cx="12" cy="12" rx="4.2" ry="9" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3.5 9.2h17M3.5 14.8h17" fill="none" stroke="currentColor" stroke-width="1.7"/>',
  },
  {
    id: 'relocation',
    name: 'Relocation Flight',
    group: 'mobility',
    groupLabel: 'Mobility',
    paths: '<path d="M21 15.5v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0v5l-8 5v2l8-2.4v5.4l-2.5 1.8V22l4-1.2 4 1.2v-1.7L13 18.5v-5.4l8 2.4Z" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
  },
  {
    id: 'verified',
    name: 'Verified Sponsor',
    group: 'mobility',
    groupLabel: 'Mobility',
    paths: '<path d="M12 2.6 4.4 5.8v5.6c0 5 3.2 8.2 7.6 9.8 4.4-1.6 7.6-4.8 7.6-9.8V5.8L12 2.6Z" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="m8.8 12.2 2.2 2.2 4.4-4.8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'company',
    name: 'Employer HQ',
    group: 'mobility',
    groupLabel: 'Mobility',
    paths: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16M16 11h3a1.5 1.5 0 0 1 1.5 1.5V21M2.5 21h19" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path d="M8 7.5h4M8 11.5h4M8 15.5h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
  },
  {
    id: 'pin',
    name: 'Country Hub',
    group: 'mobility',
    groupLabel: 'Mobility',
    paths: '<path d="M12 21.2s6.8-5.7 6.8-11A6.8 6.8 0 1 0 5.2 10.2c0 5.3 6.8 11 6.8 11Z" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="10.2" r="2.4" fill="currentColor"/>',
  },

  // Candidate & CV
  {
    id: 'cv',
    name: 'CV Document',
    group: 'candidate',
    groupLabel: 'Candidate',
    paths: '<path d="M6.8 2.8h7.2L18.8 7.6v11.6a2 2 0 0 1-2 2H6.8a2 2 0 0 1-2-2V4.8a2 2 0 0 1 2-2Z" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8 12h8M8 16h5.5" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    id: 'match',
    name: 'Skill Fit',
    group: 'candidate',
    groupLabel: 'Candidate',
    paths: '<circle cx="12" cy="12" r="9" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="m8.2 12.2 2.6 2.6 5-5.4" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'privacy',
    name: 'Browser-Local Lock',
    group: 'candidate',
    groupLabel: 'Candidate',
    paths: '<rect x="4.5" y="10.5" width="15" height="10" rx="2.4" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="12" cy="15.5" r="1.4" fill="currentColor"/>',
  },
  {
    id: 'upload',
    name: 'Drop PDF',
    group: 'candidate',
    groupLabel: 'Candidate',
    paths: '<path d="M12 16V5M7.8 9.2 12 5l4.2 4.2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 16.5v2A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5v-2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    id: 'apply',
    name: 'Direct Apply',
    group: 'candidate',
    groupLabel: 'Candidate',
    paths: '<path d="M14 4h6v6M10 14 20 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18 13v5.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2H12" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
  },
  {
    id: 'share',
    name: 'Share Role Link',
    group: 'candidate',
    groupLabel: 'Candidate',
    paths: '<circle cx="17.5" cy="5.5" r="2.6" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="6.5" cy="12" r="2.6" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><circle cx="17.5" cy="18.5" r="2.6" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="m8.8 10.7 6.4-3.8M8.8 13.3l6.4 3.8" stroke="currentColor" stroke-width="1.8"/>',
  },

  // Data & Edge System
  {
    id: 'bars',
    name: 'Market Supply',
    group: 'system',
    groupLabel: 'Data & Edge',
    paths: '<rect x="3.5" y="12.5" width="4" height="8" rx="1.2" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><rect x="10" y="8" width="4" height="12.5" rx="1.2" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><rect x="16.5" y="3.8" width="4" height="16.7" rx="1.2" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/>',
  },
  {
    id: 'trend',
    name: 'Hiring Velocity',
    group: 'system',
    groupLabel: 'Data & Edge',
    paths: '<path d="M3 17.5 9.2 11.3l4 4L21 7.5" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M15.5 7.5H21V13" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'database',
    name: 'Cloudflare D1',
    group: 'system',
    groupLabel: 'Data & Edge',
    paths: '<ellipse cx="12" cy="5.5" rx="7.5" ry="3" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3" fill="none" stroke="currentColor" stroke-width="1.9"/>',
  },
  {
    id: 'edge',
    name: 'Worker Edge',
    group: 'system',
    groupLabel: 'Data & Edge',
    paths: '<polygon points="13 2.5 4.5 13.5 11.5 13.5 11 21.5 19.5 10.5 12.5 10.5 13 2.5" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
  },
  {
    id: 'ats',
    name: 'ATS Ingestion',
    group: 'system',
    groupLabel: 'Data & Edge',
    paths: '<rect x="3" y="4" width="18" height="16" rx="2.6" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="m7.5 10 2.5 2-2.5 2M12.5 14h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  {
    id: 'remote',
    name: 'Remote Ready',
    group: 'system',
    groupLabel: 'Data & Edge',
    paths: '<rect x="3.5" y="4.5" width="17" height="11.5" rx="2.2" fill="var(--ic-fill)" stroke="currentColor" stroke-width="1.9"/><path d="M2 19.5h20" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/>',
  },
];

// ============================================================================
// 4 Codified Signature Brand Backgrounds (Applied Consistently Across Page)
// ============================================================================

export type BrandSurfaceId = 'obsidian-ribbon' | 'alabaster-relief' | 'cobalt-prism' | 'obsidian-horizon';

export type BrandSurfaceSpec = {
  id: BrandSurfaceId;
  code: string;
  name: string;
  tone: 'dark' | 'light';
  image: string;
  baseHex: string;
  accentHex: string;
  appliedTo: string;
  cssRecipe: string;
};

export const BRAND_SURFACES: BrandSurfaceSpec[] = [
  {
    id: 'obsidian-ribbon',
    code: 'BG-01',
    name: 'Obsidian Ribbon',
    tone: 'dark',
    image: '/brand/hero-sculpture.jpg',
    baseHex: '#060912',
    accentHex: '#1951FC',
    appliedTo: 'Hero Monolith & Keynote Finale',
    cssRecipe: "background: linear-gradient(125deg, rgba(6,9,18,.88), rgba(6,9,18,.58)), url('/brand/hero-sculpture.jpg') center/cover;",
  },
  {
    id: 'alabaster-relief',
    code: 'BG-02',
    name: 'Alabaster Relief',
    tone: 'light',
    image: '/brand/bg-alabaster-relief.jpg',
    baseHex: '#F7F8FA',
    accentHex: '#1951FC',
    appliedTo: 'Brand System Vault & UX Decisions',
    cssRecipe: "background: linear-gradient(180deg, rgba(247,248,250,.92), rgba(247,248,250,.86)), url('/brand/bg-alabaster-relief.jpg') center/cover;",
  },
  {
    id: 'cobalt-prism',
    code: 'BG-03',
    name: 'Cobalt Prism',
    tone: 'dark',
    image: '/brand/bg-cobalt-prism.jpg',
    baseHex: '#1951FC',
    accentHex: '#CBE9FD',
    appliedTo: 'Live Product Stage & Search Sandbox',
    cssRecipe: "background: linear-gradient(140deg, rgba(11,44,177,.90), rgba(25,81,252,.78)), url('/brand/bg-cobalt-prism.jpg') center/cover;",
  },
  {
    id: 'obsidian-horizon',
    code: 'BG-04',
    name: 'Obsidian Horizon',
    tone: 'dark',
    image: '/brand/bg-obsidian-horizon.jpg',
    baseHex: '#070B16',
    accentHex: '#10B981',
    appliedTo: 'Edge Architecture & Live D1 Telemetry',
    cssRecipe: "background: linear-gradient(180deg, rgba(7,11,22,.90), rgba(7,11,22,.72)), url('/brand/bg-obsidian-horizon.jpg') center/cover;",
  },
];
