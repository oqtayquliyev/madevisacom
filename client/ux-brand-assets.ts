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

type FlagPalette = {
  primary: string;
  secondary: string;
  accent: string;
  light: string;
  dark: string;
};

const STYLE_PALETTES: Record<Exclude<FlagStyle, 'original'>, FlagPalette> = {
  cobalt: {
    primary: '#0B2CB1',
    secondary: '#1951FC',
    accent: '#5FA0FF',
    light: '#EBF5FF',
    dark: '#06154F',
  },
  obsidian: {
    primary: '#060912',
    secondary: '#334155',
    accent: '#94A3B8',
    light: '#F1F5F9',
    dark: '#020409',
  },
  pastel: {
    primary: '#7EA5F8',
    secondary: '#F59EAE',
    accent: '#F6D379',
    light: '#FBFBFD',
    dark: '#475569',
  },
};

function c(style: FlagStyle, orig: string, role: keyof FlagPalette): string {
  if (style === 'original') return orig;
  return STYLE_PALETTES[style][role];
}

export const BRAND_FLAGS: BrandCountryFlag[] = [
  {
    code: 'DE',
    name: 'Germany',
    visaProgram: 'EU Blue Card · Chancenkarte',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="14.7" fill="${c(s, '#111827', 'dark')}"/>
      <rect y="14.7" width="64" height="14.7" fill="${c(s, '#DC2626', 'primary')}"/>
      <rect y="29.3" width="64" height="14.7" fill="${c(s, '#FACC15', 'accent')}"/>
    </svg>`,
  },
  {
    code: 'NL',
    name: 'Netherlands',
    visaProgram: 'IND Highly Skilled Migrant',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="14.7" fill="${c(s, '#C81E2B', 'primary')}"/>
      <rect y="14.7" width="64" height="14.7" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect y="29.3" width="64" height="14.7" fill="${c(s, '#1D4ED8', 'secondary')}"/>
    </svg>`,
  },
  {
    code: 'GB',
    name: 'United Kingdom',
    visaProgram: 'Skilled Worker · Global Talent',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#1E3A8A', 'dark')}"/>
      <path d="M0 0 L64 44 M64 0 L0 44" stroke="${c(s, '#FFFFFF', 'light')}" stroke-width="8"/>
      <path d="M0 0 L64 44 M64 0 L0 44" stroke="${c(s, '#DC2626', 'secondary')}" stroke-width="3.6"/>
      <path d="M32 0 V44 M0 22 H64" stroke="${c(s, '#FFFFFF', 'light')}" stroke-width="11"/>
      <path d="M32 0 V44 M0 22 H64" stroke="${c(s, '#DC2626', 'primary')}" stroke-width="6.5"/>
    </svg>`,
  },
  {
    code: 'CH',
    name: 'Switzerland',
    visaProgram: 'Permit B · Non-EU Quota',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#DC2626', 'primary')}"/>
      <rect x="27" y="9" width="10" height="26" rx="1.2" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect x="19" y="17" width="26" height="10" rx="1.2" fill="${c(s, '#FFFFFF', 'light')}"/>
    </svg>`,
  },
  {
    code: 'US',
    name: 'United States',
    visaProgram: 'H-1B · O-1 · L-1 Transfer',
    region: 'North America',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect y="0" width="64" height="6.2" fill="${c(s, '#DC2626', 'secondary')}"/>
      <rect y="12.5" width="64" height="6.2" fill="${c(s, '#DC2626', 'secondary')}"/>
      <rect y="25" width="64" height="6.2" fill="${c(s, '#DC2626', 'secondary')}"/>
      <rect y="37.5" width="64" height="6.5" fill="${c(s, '#DC2626', 'secondary')}"/>
      <rect width="29" height="25" fill="${c(s, '#1E3A8A', 'dark')}"/>
      <circle cx="7" cy="7" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="14.5" cy="7" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="22" cy="7" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="10.7" cy="12.5" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="18.3" cy="12.5" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="7" cy="18" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="14.5" cy="18" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="22" cy="18" r="1.8" fill="${c(s, '#FFFFFF', 'light')}"/>
    </svg>`,
  },
  {
    code: 'CA',
    name: 'Canada',
    visaProgram: 'Global Talent Stream · LMIA',
    region: 'North America',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect width="16" height="44" fill="${c(s, '#DC2626', 'primary')}"/>
      <rect x="48" width="16" height="44" fill="${c(s, '#DC2626', 'primary')}"/>
      <path d="M32 10 L35 19 L41 17 L37 24 L40 27 L33.5 27 L33.5 34 L30.5 34 L30.5 27 L24 27 L27 24 L23 17 L29 19 Z" fill="${c(s, '#DC2626', 'secondary')}"/>
    </svg>`,
  },
  {
    code: 'SE',
    name: 'Sweden',
    visaProgram: 'Work Permit · EU Blue Card',
    region: 'Nordics',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#026AA7', 'primary')}"/>
      <rect x="18" width="8.5" height="44" fill="${c(s, '#FACC15', 'accent')}"/>
      <rect y="17.8" width="64" height="8.5" fill="${c(s, '#FACC15', 'accent')}"/>
    </svg>`,
  },
  {
    code: 'IE',
    name: 'Ireland',
    visaProgram: 'Critical Skills Employment Permit',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="21.3" height="44" fill="${c(s, '#15803D', 'primary')}"/>
      <rect x="21.3" width="21.4" height="44" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect x="42.7" width="21.3" height="44" fill="${c(s, '#EA580C', 'accent')}"/>
    </svg>`,
  },
  {
    code: 'FR',
    name: 'France',
    visaProgram: 'Passeport Talent · French Tech',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="21.3" height="44" fill="${c(s, '#1D4ED8', 'dark')}"/>
      <rect x="21.3" width="21.4" height="44" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect x="42.7" width="21.3" height="44" fill="${c(s, '#DC2626', 'secondary')}"/>
    </svg>`,
  },
  {
    code: 'ES',
    name: 'Spain',
    visaProgram: 'Highly Qualified · Digital Nomad',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="11" fill="${c(s, '#B91C1C', 'primary')}"/>
      <rect y="11" width="64" height="22" fill="${c(s, '#FACC15', 'accent')}"/>
      <rect y="33" width="64" height="11" fill="${c(s, '#B91C1C', 'primary')}"/>
      <rect x="14" y="16" width="8" height="12" rx="3" fill="${c(s, '#991B1B', 'dark')}"/>
    </svg>`,
  },
  {
    code: 'JP',
    name: 'Japan',
    visaProgram: 'HSP Points · Engineer Visa',
    region: 'APAC',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="32" cy="22" r="11.5" fill="${c(s, '#BE123C', 'secondary')}"/>
    </svg>`,
  },
  {
    code: 'SG',
    name: 'Singapore',
    visaProgram: 'Employment Pass · COMPASS',
    region: 'APAC',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="22" fill="${c(s, '#E11D48', 'primary')}"/>
      <rect y="22" width="64" height="22" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="16" cy="11" r="6.8" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="18.8" cy="11" r="5.7" fill="${c(s, '#E11D48', 'primary')}"/>
      <circle cx="24" cy="8.5" r="1.3" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="27.2" cy="11" r="1.3" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="24" cy="13.8" r="1.3" fill="${c(s, '#FFFFFF', 'light')}"/>
    </svg>`,
  },
  {
    code: 'AU',
    name: 'Australia',
    visaProgram: 'Skills in Demand (482) · 186',
    region: 'APAC',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#1E3A8A', 'dark')}"/>
      <rect width="28" height="20" fill="${c(s, '#1D4ED8', 'primary')}"/>
      <path d="M14 0 V20 M0 10 H28" stroke="${c(s, '#FFFFFF', 'light')}" stroke-width="5"/>
      <path d="M14 0 V20 M0 10 H28" stroke="${c(s, '#DC2626', 'accent')}" stroke-width="2.6"/>
      <circle cx="14" cy="33" r="4" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="48" cy="12" r="2.2" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="54" cy="20" r="2.2" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="43" cy="24" r="2.2" fill="${c(s, '#FFFFFF', 'light')}"/>
      <circle cx="49" cy="34" r="2.6" fill="${c(s, '#FFFFFF', 'light')}"/>
    </svg>`,
  },
  {
    code: 'PL',
    name: 'Poland',
    visaProgram: 'EU Blue Card · Poland.Business Harbour',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="22" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect y="22" width="64" height="22" fill="${c(s, '#DC2626', 'secondary')}"/>
    </svg>`,
  },
  {
    code: 'AT',
    name: 'Austria',
    visaProgram: 'Red-White-Red Card',
    region: 'Europe',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="14.7" fill="${c(s, '#DC2626', 'primary')}"/>
      <rect y="14.7" width="64" height="14.7" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect y="29.3" width="64" height="14.7" fill="${c(s, '#DC2626', 'primary')}"/>
    </svg>`,
  },
  {
    code: 'DK',
    name: 'Denmark',
    visaProgram: 'Pay Limit Scheme · Fast-Track',
    region: 'Nordics',
    renderSvg: (s) => `<svg viewBox="0 0 64 44" aria-hidden="true">
      <rect width="64" height="44" fill="${c(s, '#C8102E', 'primary')}"/>
      <rect x="19" width="7.5" height="44" fill="${c(s, '#FFFFFF', 'light')}"/>
      <rect y="18.3" width="64" height="7.5" fill="${c(s, '#FFFFFF', 'light')}"/>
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
