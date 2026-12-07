// MadeVisa Brand Identity & Interactive UX Case Study Showcase (client runtime).
// Sui-inspired editorial brand-guide architecture using MadeVisa's 4 codified surfaces,
// interactive 12-module collapsible Design System Vault, multi-style Country Flags,
// 24 grouped vector icons, live interactive popups, pricing plans, and full Admin Studio.

import {
  BRAND_FLAGS,
  BRAND_ICON_ASSETS,
  BRAND_ICON_GROUPS,
  BRAND_SURFACES,
  type BrandSurfaceId,
  type FlagShape,
  type FlagStyle,
  type IconGroupId,
  type IconVisualStyle,
} from './ux-brand-assets';

type SectionStatus = 'draft' | 'needs_review' | 'ready' | 'verified';

type EvidenceAnnotation = { id: string; x: number; y: number; label: string; note: string };

type EvidenceItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  evidenceType: string;
  sourceUrl: string;
  relatedFeature: string;
  sectionSlug: string;
  verificationStatus: string;
  evidenceDate: string;
  fileMime: string;
  fileData: string;
  beforeData: string;
  annotations: EvidenceAnnotation[];
  createdAt: string;
};

type ManualMetric = {
  id: string;
  name: string;
  value: string;
  unit: string;
  dateRange: string;
  source: string;
  notes: string;
  createdAt: string;
};

type DecisionItem = {
  id: string;
  title: string;
  feature: string;
  problem: string;
  originalDecision: string;
  rationale: string;
  tradeoffs: string;
  aiSuggestions: string;
  updatedAt: string;
};

type FigmaLink = {
  id: string;
  figmaUrl: string;
  fileKey: string;
  fileName: string;
  componentName: string;
  sectionSlug: string;
  thumbnailUrl: string;
  lastModified: string;
  syncedAt: string;
};

type IndeedSlide = {
  number: number;
  title: string;
  subtitle: string;
  headline: string;
  bullets: string[];
  evidenceCue: string;
  speakerNotes: string;
  tag: string;
};

type WorkspaceState = {
  inventory: any;
  liveMetrics: any;
  sections: Record<string, { slug: string; title: string; status: SectionStatus; content: any; aiGenerated: boolean; updatedAt: string }>;
  evidence: EvidenceItem[];
  manualMetrics: ManualMetric[];
  decisions: DecisionItem[];
  figmaLinks: FigmaLink[];
  indeedDeck: IndeedSlide[];
  missingEvidenceChecklist: { id: string; label: string; why: string; section: string; done: boolean }[];
  capabilities: { geminiConfigured: boolean; figmaConfigured: boolean; databaseType: string };
};

const BRAND_EMBLEM =
  'https://firebasestorage.googleapis.com/v0/b/my-resume-60448.firebasestorage.app/o/logo%2Flogo%20symbol.png?alt=media&token=4224b445-64c0-4a94-a5dd-b71d6721330e';

type ModuleId =
  | 'logo'
  | 'colors'
  | 'backgrounds'
  | 'flags'
  | 'icons'
  | 'typography'
  | 'popups'
  | 'pricing'
  | 'jobcard'
  | 'navigation'
  | 'grid'
  | 'beforeafter';

type NavGroupId = 'identity' | 'assets' | 'components' | 'proof';

const MODULE_GROUPS: { id: NavGroupId; num: string; label: string; items: { id: ModuleId; code: string; label: string; tag: string }[] }[] = [
  {
    id: 'identity',
    num: '01',
    label: 'Brand Identity',
    items: [
      { id: 'logo', code: '01', label: 'Logo, Grid & Mascots', tag: 'Identity' },
      { id: 'colors', code: '02', label: 'Color Architecture', tag: 'Tokens' },
      { id: 'backgrounds', code: '03', label: 'Signature Backgrounds', tag: '4 Surfaces' },
    ],
  },
  {
    id: 'assets',
    num: '02',
    label: 'Visual Assets',
    items: [
      { id: 'flags', code: '04', label: 'Country Flag Atlas', tag: '16 × 4 Styles' },
      { id: 'icons', code: '05', label: 'Icon Group Vault', tag: '24 Vectors' },
      { id: 'typography', code: '06', label: 'Typography & Scale', tag: 'Live Tester' },
    ],
  },
  {
    id: 'components',
    num: '03',
    label: 'UI Patterns',
    items: [
      { id: 'popups', code: '07', label: 'Popups, Modals & Toasts', tag: 'Live Demo' },
      { id: 'pricing', code: '08', label: 'Pricing Plans & Tiers', tag: 'Interactive' },
      { id: 'jobcard', code: '09', label: 'Dynamic Job Card Lab', tag: 'Configurator' },
      { id: 'navigation', code: '10', label: 'Glass Nav & Menus', tag: 'Mirror Blur' },
    ],
  },
  {
    id: 'proof',
    num: '04',
    label: 'Layout & UX Proof',
    items: [
      { id: 'grid', code: '11', label: 'Grid, Spacing & Motion', tag: 'Swiss Math' },
      { id: 'beforeafter', code: '12', label: 'Before / After UX Lab', tag: 'Compare' },
    ],
  },
];

const LIVE_SCREENS = [
  { id: 'home', label: 'Jobs Discovery', path: '/', caption: 'Immediate role feed with black freshness notch & instant filters' },
  { id: 'visa', label: 'Visa Sponsorship', path: '/?visa=1', caption: 'Explicit sponsor-only filter with live employer inventory' },
  { id: 'germany', label: 'Germany SEO Hub', path: '/jobs/germany', caption: 'Programmatic country hub with live role counts & visa brief' },
  { id: 'visas', label: 'Work Visas Guide', path: '/work-visas', caption: 'Country-by-country visa pathways & salary threshold comparison' },
  { id: 'market', label: 'Job Market Pulse', path: '/job-market', caption: 'Real-time D1 supply breakdown across countries & companies' },
];

const SAMPLE_SANDBOX_JOBS = [
  { title: 'Senior Product Designer — Search & Discovery', company: 'Elastic', country: 'Spain', city: 'Madrid / Remote', visa: true, remote: true, salary: '€90,400 – €143,100', age: '2h', days: 0, ats: 'Greenhouse' },
  { title: 'Staff Frontend Engineer (Design Systems)', company: 'Adyen', country: 'Netherlands', city: 'Amsterdam', visa: true, remote: false, salary: '€105,000 – €135,000', age: '5h', days: 0, ats: 'Greenhouse' },
  { title: 'Lead UX Researcher — Global Mobility', company: 'N26', country: 'Germany', city: 'Berlin', visa: true, remote: true, salary: '€88,000 – €112,000', age: '1d', days: 1, ats: 'Ashby' },
  { title: 'Product Designer — Core Marketplace', company: 'Wise', country: 'United Kingdom', city: 'London', visa: true, remote: false, salary: '£78,000 – £96,000', age: '2d', days: 2, ats: 'Greenhouse' },
  { title: 'Design Systems Engineer', company: 'Datadog', country: 'France', city: 'Paris', visa: true, remote: false, salary: '€82,000 – €108,000', age: '3d', days: 3, ats: 'Lever' },
  { title: 'Senior iOS Engineer (Relocation Package)', company: 'Spotify', country: 'Sweden', city: 'Stockholm', visa: true, remote: true, salary: 'SEK 820k – 980k', age: '6d', days: 6, ats: 'Lever' },
];

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const fmt = (n: unknown) => (Number.isFinite(Number(n)) ? Number(n) : 0).toLocaleString('en-US');

const root = document.getElementById('ux-app');
const bootstrapEl = document.getElementById('ux-bootstrap');

if (root && bootstrapEl) {
  let state: WorkspaceState = JSON.parse(bootstrapEl.textContent || '{}');
  const isAdmin = root.dataset.mode === 'admin';
  const pdfHref = isAdmin ? '/admin/ux-case-study/export/indeed-pdf' : '/ux-case-study/export/indeed-pdf';

  // Brand System Vault State
  let activeModule: ModuleId = 'flags';
  const openGroups: Record<NavGroupId, boolean> = { identity: true, assets: true, components: true, proof: true };

  // Module 01: Logo
  let logoPlate: 'obsidian' | 'cobalt' | 'alabaster' | 'grid' = 'obsidian';
  let logoShowGrid = true;

  // Module 02: Color Architecture
  let colorMode: 'light' | 'dark' = 'light';

  // Module 03: Signature Backgrounds
  let activeBgPreview: BrandSurfaceId = 'cobalt-prism';

  // Module 04: Country Flag Atlas
  let flagStyle: FlagStyle = 'original';
  let flagShape: FlagShape = 'rect';
  let selectedFlagCode = 'DE';

  // Module 05: Icon Group Vault
  let iconGroup: IconGroupId = 'all';
  let iconStyle: IconVisualStyle = 'duotone';
  let iconSize = 24;

  // Module 06: Typography
  let typeSampleText = 'Find visa-sponsored tech roles worldwide.';

  // Module 07: Interactive Popups
  let activeDemoPopup: null | 'visa-check' | 'cv-match' | 'direct-apply' = null;
  let popupCountry = 'DE';
  let popupSalary = 68000;

  // Module 08: Pricing Plans
  let pricingAnnual = true;
  let pricingTheme: 'light' | 'dark' = 'light';
  let pricingMatrixOpen = false;

  // Module 09: Dynamic Job Card Configurator
  let jcVisa = true;
  let jcSalary = true;
  let jcNotch = true;
  let jcNew = true;
  let jcDark = false;

  // Module 10: Glass Nav Specimen
  let navScrolled = true;
  let navDropdownOpen = true;
  let navSelectedTab = 'jobs';

  // Module 11: Grid & Motion
  let activeGridCols: 12 | 8 | 4 = 12;
  let motionActive: 'snap' | 'glass' | 'editorial' = 'snap';
  let motionPulse = false;

  // Module 12: Before / After
  let baSplit = 50;

  // Act 03: Live Product & Search Sandbox
  let productTab: 'browser' | 'sandbox' = 'browser';
  let activeLiveScreen = 0;
  let liveViewport: 'desktop' | 'tablet' | 'mobile' = 'desktop';
  let sbQuery = '';
  let sbCountry = '';
  let sbVisa = false;
  let sbRemote = false;
  let sbSalary = false;
  let sbDays = 0;

  // Act 04: Architecture & Candidate Journey
  let activeArchIdx = 0;
  let activeJourneyIdx = 0;

  // Act 05: Decisions
  let expandedDecisionId: string | null = state.decisions[0]?.id ?? null;

  // Overlays & Admin Studio
  let presentOpen = false;
  let presentIdx = 0;
  let studioOpen = false;
  let studioTab: 'ai' | 'editor' | 'evidence' | 'metrics' | 'figma' = 'ai';
  let editorSlug = 'overview';
  let lightboxEvId: string | null = null;
  let annotatingEvId: string | null = null;
  let busyMessage = '';
  let toast: { text: string; tone: 'ok' | 'err' | 'info' } | null = null;
  let toastTimer: number | null = null;

  function showToast(text: string, tone: 'ok' | 'err' | 'info' = 'ok') {
    toast = { text, tone };
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast = null;
      render();
    }, 3400);
    render();
  }

  async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
    const res = await fetch(`/admin/api/ux${path}`, {
      ...opts,
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) throw new Error(data?.error || `Request failed (${res.status})`);
    return data as T;
  }

  async function refreshState() {
    state = await api<WorkspaceState>('/state');
    render();
  }

  async function withBusy<T>(label: string, fn: () => Promise<T>): Promise<T | undefined> {
    busyMessage = label;
    render();
    try {
      return await fn();
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'err');
      return undefined;
    } finally {
      busyMessage = '';
      render();
    }
  }

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }

  function getCountryLiveCount(countryName: string): { total: number; visa: number } {
    const list: any[] = state.liveMetrics?.topCountries ?? [];
    const match = list.find((c) => String(c.name || '').toLowerCase() === countryName.toLowerCase());
    return match ? { total: Number(match.total) || 0, visa: Number(match.visa) || 0 } : { total: 0, visa: 0 };
  }

  function downloadMarkdown() {
    const t = state.liveMetrics?.totals ?? {};
    const lines = [
      '# MadeVisa — Brand Identity & UX Case Study',
      '',
      `Live Indexed Jobs: ${fmt(t.liveJobs)} | Explicit Visa Sponsorship: ${fmt(t.visaJobs)} | Active ATS Feeds: ${fmt(t.companies)} | Countries: ${fmt(t.countries)}`,
      '',
      '## 4 Codified Brand Surfaces',
      ...BRAND_SURFACES.map((s) => `- **${s.code} ${s.name}** (${s.baseHex}) — ${s.appliedTo}`),
      '',
      '## 14-Slide Indeed Portfolio Deck',
      ...(state.indeedDeck ?? []).map((s) => `### Slide ${s.number}: ${s.title}\n**${s.headline}**\n${s.bullets.map((b) => `- ${b}`).join('\n')}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'madevisa-brand-ux-case-study.md';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Downloaded Markdown showcase.');
  }

  // ==========================================================================
  // ACT 01 · HERO MONOLITH (Surface: BG-01 Obsidian Ribbon)
  // ==========================================================================
  function renderHero(): string {
    const t = state.liveMetrics?.totals ?? {};
    return `
      <section class="mv-band mv-surf-obsidian-ribbon mv-hero" id="act-hero">
        <div class="mv-wrap">
          <div class="mv-hero-grid">
            <div class="mv-hero-copy">
              <div class="mv-meta-line">
                <span>MadeVisa Design System</span>
                <span aria-hidden="true">·</span>
                <span>UX Case Study</span>
                <span aria-hidden="true">·</span>
                <span>Brand Guidelines 2026</span>
              </div>
              <h1 class="mv-hero-h1">The visual architecture of global hiring.</h1>
              <p class="mv-hero-lead">Interactive brand system, multi-style visual assets, and live Cloudflare D1 product proof — built end-to-end from identity to production.</p>
              <div class="mv-hero-btns">
                <a class="mv-btn mv-btn-cobalt" href="#act-brand">Explore Brand Vault ↓</a>
                <button type="button" class="mv-btn mv-btn-outline-light" data-global-present>Launch 14-Slide Deck</button>
                ${isAdmin ? '<button type="button" class="mv-btn mv-btn-glass" data-open-studio="ai">Studio &amp; AI</button>' : ''}
              </div>
            </div>

            <div class="mv-hero-visual">
              <div class="mv-hero-plate">
                <div class="mv-plate-bar">
                  <div class="mv-plate-brand">
                    <img src="${BRAND_EMBLEM}" alt="MadeVisa emblem" width="24" height="24" referrerpolicy="no-referrer">
                    <span>madevisa.com</span>
                  </div>
                  <a href="/" target="_blank" rel="noopener">Open live site ↗</a>
                </div>
                <div class="mv-plate-frame">
                  <iframe src="/" title="MadeVisa live homepage preview" loading="lazy"></iframe>
                </div>
              </div>
            </div>
          </div>

          <div class="mv-hero-kpis">
            <div class="mv-kpi-cell">
              <b>${fmt(t.liveJobs)}</b>
              <span>Live indexed jobs in D1</span>
            </div>
            <div class="mv-kpi-cell">
              <b>${fmt(t.visaJobs)}</b>
              <span>Verified visa sponsorship</span>
            </div>
            <div class="mv-kpi-cell">
              <b>${fmt(t.companies)}</b>
              <span>Direct employer ATS feeds</span>
            </div>
            <div class="mv-kpi-cell">
              <b>12</b>
              <span>Interactive system modules</span>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // ACT 02 · INTERACTIVE BRAND GUIDE & DESIGN SYSTEM VAULT (BG-02 Alabaster Relief)
  // ==========================================================================
  function renderBrandVault(): string {
    const activeMeta = MODULE_GROUPS.flatMap((g) => g.items).find((i) => i.id === activeModule) ?? MODULE_GROUPS[0].items[0];

    return `
      <section class="mv-band mv-surf-alabaster-relief" id="act-brand">
        <div class="mv-wrap">
          <div class="mv-act-head">
            <div>
              <div class="mv-act-index">01 · Brand Identity &amp; Design System Vault</div>
              <h2 class="mv-h2">Interactive brand assets, not static walls of text.</h2>
            </div>
            <div class="mv-quick-strip">
              <button type="button" class="mv-qbtn ${activeModule === 'flags' ? 'is-on' : ''}" data-mod="flags">Country Flags</button>
              <button type="button" class="mv-qbtn ${activeModule === 'icons' ? 'is-on' : ''}" data-mod="icons">Icon Vault</button>
              <button type="button" class="mv-qbtn ${activeModule === 'popups' ? 'is-on' : ''}" data-mod="popups">Popups</button>
              <button type="button" class="mv-qbtn ${activeModule === 'pricing' ? 'is-on' : ''}" data-mod="pricing">Pricing Plans</button>
              <button type="button" class="mv-qbtn ${activeModule === 'backgrounds' ? 'is-on' : ''}" data-mod="backgrounds">Backgrounds</button>
            </div>
          </div>

          <div class="mv-vault-shell">
            <aside class="mv-vault-nav" aria-label="Design system explorer menu">
              <div class="mv-vault-nav-top">
                <span>System Explorer</span>
                <button type="button" class="mv-text-action" data-toggle-all-groups>
                  ${Object.values(openGroups).every(Boolean) ? 'Collapse all' : 'Expand all'}
                </button>
              </div>
              ${MODULE_GROUPS.map(
                (grp) => `
                  <div class="mv-acc-group ${openGroups[grp.id] ? 'is-open' : ''}">
                    <button type="button" class="mv-acc-trigger" data-acc-group="${grp.id}" aria-expanded="${openGroups[grp.id]}">
                      <span><em>${grp.num}</em> ${esc(grp.label)}</span>
                      <span class="mv-acc-chev" aria-hidden="true">${openGroups[grp.id] ? '−' : '+'}</span>
                    </button>
                    ${
                      openGroups[grp.id]
                        ? `<div class="mv-acc-list">
                            ${grp.items
                              .map(
                                (item) => `
                                <button type="button" class="mv-acc-item ${activeModule === item.id ? 'is-active' : ''}" data-mod="${item.id}">
                                  <span class="mv-acc-code">${item.code}</span>
                                  <span class="mv-acc-name">${esc(item.label)}</span>
                                  <span class="mv-acc-tag">${esc(item.tag)}</span>
                                </button>`
                              )
                              .join('')}
                          </div>`
                        : ''
                    }
                  </div>`
              ).join('')}
            </aside>

            <div class="mv-vault-stage">
              <div class="mv-stage-header">
                <div class="mv-stage-title">
                  <span class="mv-stage-num">${activeMeta.code}</span>
                  <h3>${esc(activeMeta.label)}</h3>
                </div>
                <div class="mv-stage-pager">
                  <button type="button" class="mv-pager-btn" data-mod-step="-1" aria-label="Previous module">← Prev</button>
                  <button type="button" class="mv-pager-btn" data-mod-step="1" aria-label="Next module">Next →</button>
                </div>
              </div>
              <div class="mv-stage-body">
                ${renderActiveModule()}
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderActiveModule(): string {
    switch (activeModule) {
      case 'logo':
        return renderModLogo();
      case 'colors':
        return renderModColors();
      case 'backgrounds':
        return renderModBackgrounds();
      case 'flags':
        return renderModFlags();
      case 'icons':
        return renderModIcons();
      case 'typography':
        return renderModTypography();
      case 'popups':
        return renderModPopups();
      case 'pricing':
        return renderModPricing();
      case 'jobcard':
        return renderModJobCard();
      case 'navigation':
        return renderModNavigation();
      case 'grid':
        return renderModGridMotion();
      case 'beforeafter':
        return renderModBeforeAfter();
    }
  }

  // --- Module 01: Logo, Grid & Brand Mascots ---
  function renderModLogo(): string {
    return `
      <div class="mv-mod-bar">
        <div class="mv-seg">
          ${(['obsidian', 'cobalt', 'alabaster', 'grid'] as const)
            .map((p) => `<button type="button" class="${logoPlate === p ? 'is-on' : ''}" data-logo-plate="${p}">${p[0].toUpperCase() + p.slice(1)}</button>`)
            .join('')}
        </div>
        <button type="button" class="mv-toggle-chip ${logoShowGrid ? 'is-on' : ''}" data-logo-grid>
          ${logoShowGrid ? 'Clearspace Grid: ON' : 'Clearspace Grid: OFF'}
        </button>
      </div>

      <div class="mv-logo-hero mv-lp-${logoPlate} ${logoShowGrid ? 'has-grid' : ''}">
        <div class="mv-logo-lockup-box">
          <img src="${BRAND_EMBLEM}" alt="MadeVisa brand emblem" width="92" height="92" referrerpolicy="no-referrer">
          <span>madevisa</span>
        </div>
        <div class="mv-logo-spec-row">
          <span>Clearspace: 1× emblem height</span>
          <span aria-hidden="true">·</span>
          <span>Min digital height: 24px</span>
          <span aria-hidden="true">·</span>
          <span>Wordmark: Space Mono Bold (-0.04em)</span>
        </div>
      </div>

      <div class="mv-subhead">Brand Character Illustrations (Production Assets)</div>
      <div class="mv-mascot-grid">
        <div class="mv-mascot-card">
          <img src="/brand/ghost.webp" alt="MadeVisa Neutral Brand Character" width="110" height="110" referrerpolicy="no-referrer">
          <div>
            <strong>Explorer Default</strong>
            <span>Empty states &amp; onboarding cues</span>
          </div>
        </div>
        <div class="mv-mascot-card is-good">
          <img src="/brand/ghost-good.webp" alt="MadeVisa Positive Match Character" width="110" height="110" referrerpolicy="no-referrer">
          <div>
            <strong>Visa Match Confirmed</strong>
            <span>High CV fit &amp; sponsor verification</span>
          </div>
        </div>
        <div class="mv-mascot-card is-warn">
          <img src="/brand/ghost-bad.webp" alt="MadeVisa Guardrail Character" width="110" height="110" referrerpolicy="no-referrer">
          <div>
            <strong>Friction / Missing Filter</strong>
            <span>Zero-result recovery &amp; expired roles</span>
          </div>
        </div>
      </div>
    `;
  }

  // --- Module 02: Color Architecture ---
  function renderModColors(): string {
    const swatches = [
      { name: 'Electric Cobalt', token: '--mv-cobalt', light: '#1951FC', dark: '#5FA0FF', role: 'Primary brand CTA & focus', contrast: 'AAA 7.1:1 on White', textDark: false },
      { name: 'Royal Indigo', token: '--mv-indigo', light: '#0B2CB1', dark: '#2762FC', role: 'Pressed CTA & Cobalt depth', contrast: 'AAA 11.4:1 on White', textDark: false },
      { name: 'Obsidian Ink', token: '--mv-obsidian', light: '#060912', dark: '#F7F8FA', role: 'Hero canvas & primary headlines', contrast: 'AAA 19.6:1 on Alabaster', textDark: colorMode === 'dark' },
      { name: 'Alabaster Paper', token: '--mv-alabaster', light: '#F7F8FA', dark: '#111625', role: 'Editorial canvas & card wells', contrast: 'Surface base', textDark: colorMode === 'light' },
      { name: 'Glacier Sky', token: '--mv-glacier', light: '#CBE9FD', dark: '#193566', role: 'Soft highlight & duotone flags', contrast: 'Accent tint', textDark: colorMode === 'light' },
      { name: 'Visa Emerald', token: '--mv-emerald', light: '#059669', dark: '#34D399', role: 'Verified sponsor & CV match', contrast: 'AA 4.6:1 / Dark 10.2:1', textDark: colorMode === 'dark' },
      { name: 'Signal Crimson', token: '--mv-signal', light: '#DC2626', dark: '#FB7185', role: 'Freshness alert & destructive', contrast: 'AA 4.9:1 on White', textDark: false },
      { name: 'Slate Graphite', token: '--mv-slate', light: '#475569', dark: '#94A3B8', role: 'Secondary metadata & captions', contrast: 'AA 7.5:1 on White', textDark: false },
    ];
    return `
      <div class="mv-mod-bar">
        <div class="mv-seg">
          <button type="button" class="${colorMode === 'light' ? 'is-on' : ''}" data-color-mode="light">Light Surface Tokens</button>
          <button type="button" class="${colorMode === 'dark' ? 'is-on' : ''}" data-color-mode="dark">Dark Surface Tokens</button>
        </div>
        <span class="mv-hint-inline">Click any swatch to copy hex</span>
      </div>
      <div class="mv-color-wall">
        ${swatches
          .map((s) => {
            const hex = colorMode === 'light' ? s.light : s.dark;
            return `
              <button type="button" class="mv-swatch-card ${s.textDark ? 'is-light-bg' : ''}" style="background:${hex}" data-copy-token="${hex}">
                <span class="mv-swatch-top">${esc(s.token)}</span>
                <div class="mv-swatch-bot">
                  <strong>${esc(s.name)}</strong>
                  <code>${hex}</code>
                  <span>${esc(s.role)} · ${esc(s.contrast)}</span>
                </div>
              </button>`;
          })
          .join('')}
      </div>
    `;
  }

  // --- Module 03: Signature Backgrounds (Applied Consistently Across Page) ---
  function renderModBackgrounds(): string {
    const active = BRAND_SURFACES.find((s) => s.id === activeBgPreview) ?? BRAND_SURFACES[0];
    return `
      <div class="mv-bg-live-stage mv-surf-${active.id}">
        <div class="mv-bg-stage-inner">
          <div class="mv-bg-stage-top">
            <span>${active.code} · ${esc(active.name)}</span>
            <span>Applied to: ${esc(active.appliedTo)}</span>
          </div>
          <h4>${esc(active.name)} Surface</h4>
          <p>Consistent across the entire MadeVisa UX showcase — replacing random section colors with 4 repeatable architectural brand textures.</p>
          <div class="mv-bg-stage-foot">
            <code>${esc(active.baseHex)} · Accent ${esc(active.accentHex)}</code>
            <button type="button" class="mv-copy-pill" data-copy-token="${esc(active.cssRecipe)}">Copy CSS Recipe</button>
          </div>
        </div>
      </div>

      <div class="mv-bg-selector-grid">
        ${BRAND_SURFACES.map(
          (s) => `
            <button type="button" class="mv-bg-thumb ${activeBgPreview === s.id ? 'is-selected' : ''}" data-bg-preview="${s.id}">
              <div class="mv-bg-thumb-img">
                <img src="${s.image}" alt="${esc(s.name)} texture" loading="lazy" referrerpolicy="no-referrer">
                <span class="mv-bg-code">${s.code}</span>
              </div>
              <div class="mv-bg-thumb-meta">
                <strong>${esc(s.name)}</strong>
                <span>${esc(s.appliedTo)}</span>
              </div>
            </button>`
        ).join('')}
      </div>
    `;
  }

  // --- Module 04: Country Flag Atlas (4 Coloring Styles × 3 Shapes) ---
  function renderModFlags(): string {
    const activeFlag = BRAND_FLAGS.find((f) => f.code === selectedFlagCode) ?? BRAND_FLAGS[0];
    const counts = getCountryLiveCount(activeFlag.name);

    return `
      <div class="mv-mod-bar">
        <div class="mv-seg" role="group" aria-label="Flag coloring style">
          ${(
            [
              ['original', 'Original Color'],
              ['cobalt', 'Cobalt Brand Duotone'],
              ['obsidian', 'Obsidian Mono'],
              ['pastel', 'Soft Pastel'],
            ] as [FlagStyle, string][]
          )
            .map(([id, label]) => `<button type="button" class="${flagStyle === id ? 'is-on' : ''}" data-flag-style="${id}">${label}</button>`)
            .join('')}
        </div>
        <div class="mv-seg" role="group" aria-label="Flag shape">
          ${(
            [
              ['rect', 'Rounded 4:3'],
              ['circle', 'Circle'],
              ['stamp', 'Passport Stamp'],
            ] as [FlagShape, string][]
          )
            .map(([id, label]) => `<button type="button" class="${flagShape === id ? 'is-on' : ''}" data-flag-shape="${id}">${label}</button>`)
            .join('')}
        </div>
      </div>

      <div class="mv-flag-inspector">
        <div class="mv-flag-spot shape-${flagShape}">
          <div class="mv-flag-svg">${activeFlag.renderSvg(flagStyle)}</div>
          ${flagShape === 'stamp' ? `<span class="mv-stamp-iso">${activeFlag.code}</span>` : ''}
        </div>
        <div class="mv-flag-info">
          <div class="mv-flag-kicker">${activeFlag.code} · ${esc(activeFlag.region)} · Style: ${flagStyle.toUpperCase()}</div>
          <h4>${esc(activeFlag.name)}</h4>
          <p>${esc(activeFlag.visaProgram)}</p>
        </div>
        <div class="mv-flag-stats">
          <div><b>${counts.total ? fmt(counts.total) : 'Active'}</b><span>Indexed roles</span></div>
          <div><b>${counts.visa ? fmt(counts.visa) : 'Verified'}</b><span>Visa track</span></div>
          <button type="button" class="mv-copy-pill dark" data-copy-flag="${activeFlag.code}">Copy SVG</button>
        </div>
      </div>

      <div class="mv-flag-grid">
        ${BRAND_FLAGS.map(
          (f) => `
            <button type="button" class="mv-flag-tile ${selectedFlagCode === f.code ? 'is-selected' : ''}" data-flag-code="${f.code}">
              <div class="mv-flag-frame shape-${flagShape}">
                <div class="mv-flag-svg">${f.renderSvg(flagStyle)}</div>
              </div>
              <div class="mv-flag-tile-meta">
                <strong>${esc(f.name)}</strong>
                <span>${f.code} · ${esc(f.region)}</span>
              </div>
            </button>`
        ).join('')}
      </div>
    `;
  }

  // --- Module 05: 24 Grouped Icon Assets ---
  function renderModIcons(): string {
    const visible = iconGroup === 'all' ? BRAND_ICON_ASSETS : BRAND_ICON_ASSETS.filter((i) => i.group === iconGroup);

    return `
      <div class="mv-mod-bar">
        <div class="mv-seg">
          ${BRAND_ICON_GROUPS.map((g) => `<button type="button" class="${iconGroup === g.id ? 'is-on' : ''}" data-icon-group="${g.id}">${esc(g.label)}</button>`).join('')}
        </div>
        <div class="mv-seg">
          ${(
            [
              ['outline', 'Outline'],
              ['duotone', 'Cobalt Duotone'],
              ['obsidian', 'Obsidian Tile'],
              ['cobalt', 'Cobalt Tile'],
            ] as [IconVisualStyle, string][]
          )
            .map(([id, label]) => `<button type="button" class="${iconStyle === id ? 'is-on' : ''}" data-icon-style="${id}">${label}</button>`)
            .join('')}
        </div>
        <div class="mv-seg">
          ${[18, 24, 32]
            .map((sz) => `<button type="button" class="${iconSize === sz ? 'is-on' : ''}" data-icon-size="${sz}">${sz}px</button>`)
            .join('')}
        </div>
      </div>

      <div class="mv-icon-vault style-${iconStyle}">
        ${visible
          .map(
            (ic) => `
              <button type="button" class="mv-icon-card" data-copy-icon="${ic.id}" title="Click to copy ${esc(ic.name)} SVG">
                <div class="mv-icon-well">
                  <svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" aria-hidden="true">${ic.paths}</svg>
                </div>
                <strong>${esc(ic.name)}</strong>
                <span>${esc(ic.groupLabel)}</span>
              </button>`
          )
          .join('')}
      </div>
    `;
  }

  // --- Module 06: Typography & Live Tester ---
  function renderModTypography(): string {
    return `
      <div class="mv-type-tester">
        <label for="mv-type-input">Type anything to test MadeVisa's 3-voice typographic hierarchy live</label>
        <input id="mv-type-input" type="text" value="${esc(typeSampleText)}" placeholder="Enter custom specimen headline…">
      </div>
      <div class="mv-type-ladder">
        <div class="mv-type-row">
          <div class="mv-type-spec">
            <strong>Display · Plus Jakarta Sans 800</strong>
            <span>clamp(2.2rem, 4.5vw, 4rem) · -0.04em</span>
          </div>
          <div class="mv-type-preview tp-display">${esc(typeSampleText)}</div>
        </div>
        <div class="mv-type-row">
          <div class="mv-type-spec">
            <strong>Editorial · Fraunces Italic 500</strong>
            <span>28px / 1.35 · Editorial storytelling</span>
          </div>
          <div class="mv-type-preview tp-serif">${esc(typeSampleText)}</div>
        </div>
        <div class="mv-type-row">
          <div class="mv-type-spec">
            <strong>Data &amp; Job Titles · Space Mono 700</strong>
            <span>20px / 1.3 · Tabular numerals &amp; codes</span>
          </div>
          <div class="mv-type-preview tp-mono">${esc(typeSampleText)} · €95,000 · 3h ago</div>
        </div>
      </div>
    `;
  }

  // --- Module 07: Interactive Popups, Modals & Toasts ---
  function renderModPopups(): string {
    return `
      <div class="mv-popup-launcher-grid">
        <article class="mv-popup-card">
          <div class="mv-popup-preview pp-cobalt">
            <div class="mv-mini-modal">
              <strong>EU Blue Card Check</strong>
              <span>Germany · €68,000 → Eligible</span>
            </div>
          </div>
          <h4>Visa Eligibility Quick-Check Modal</h4>
          <p>Interactive country + salary threshold evaluator overlaid with frosted obsidian scrim.</p>
          <button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm" data-launch-popup="visa-check">Open Live Modal ↗</button>
        </article>

        <article class="mv-popup-card">
          <div class="mv-popup-preview pp-obsidian">
            <div class="mv-mini-modal is-dark">
              <strong>86% CV Match</strong>
              <span>Zero upload · Parsed locally</span>
            </div>
          </div>
          <h4>Browser-Local CV Match Sheet</h4>
          <p>Privacy-first PDF dropzone showing matched &amp; missing role skills instantly in-browser.</p>
          <button type="button" class="mv-btn mv-btn-dark mv-btn-sm" data-launch-popup="cv-match">Open Live Modal ↗</button>
        </article>

        <article class="mv-popup-card">
          <div class="mv-popup-preview pp-paper">
            <div class="mv-mini-modal">
              <strong>Apply on jobs.elastic.co</strong>
              <span>Verified ATS · Direct handoff</span>
            </div>
          </div>
          <h4>Direct Employer Handoff Dialog</h4>
          <p>Zero-middleman outbound confirmation with anti-scam notice and one-click link copy.</p>
          <button type="button" class="mv-btn mv-btn-outline-dark mv-btn-sm" data-launch-popup="direct-apply">Open Live Modal ↗</button>
        </article>
      </div>

      <div class="mv-toast-lab">
        <div>
          <strong>Live Toast &amp; Feedback Snackbars</strong>
          <span>Trigger MadeVisa's compositor-animated confirmation states</span>
        </div>
        <div class="mv-toast-triggers">
          <button type="button" class="mv-qbtn" data-demo-toast="ok">Trigger Success Toast</button>
          <button type="button" class="mv-qbtn" data-demo-toast="info">Trigger Cobalt Info Toast</button>
          <button type="button" class="mv-qbtn" data-demo-toast="err">Trigger Alert Toast</button>
        </div>
      </div>
    `;
  }

  // --- Module 08: Pricing Plans & Tiers ---
  function renderModPricing(): string {
    const proPrice = pricingAnnual ? '€11' : '€14';
    const empPrice = pricingAnnual ? '€119' : '€149';
    return `
      <div class="mv-mod-bar">
        <div class="mv-seg">
          <button type="button" class="${!pricingAnnual ? 'is-on' : ''}" data-price-cycle="monthly">Monthly Billing</button>
          <button type="button" class="${pricingAnnual ? 'is-on' : ''}" data-price-cycle="annual">Annual Billing (Save 20%)</button>
        </div>
        <div class="mv-seg">
          <button type="button" class="${pricingTheme === 'light' ? 'is-on' : ''}" data-price-theme="light">Alabaster Cards</button>
          <button type="button" class="${pricingTheme === 'dark' ? 'is-on' : ''}" data-price-theme="dark">Obsidian Cards</button>
        </div>
      </div>

      <div class="mv-pricing-grid theme-${pricingTheme}">
        <article class="mv-price-card">
          <div class="mv-price-kicker">01 · Candidate Open</div>
          <h4>Discovery Free</h4>
          <div class="mv-price-val"><b>€0</b><span>/ forever</span></div>
          <ul>
            <li>Unlimited live job search &amp; visa filters</li>
            <li>Direct employer ATS links (zero sign-up wall)</li>
            <li>Browser-local PDF CV keyword matching</li>
            <li>All country work-visa salary guides</li>
          </ul>
          <button type="button" class="mv-btn mv-btn-outline-auto mv-btn-full" data-demo-toast="info">Active on MadeVisa.com</button>
        </article>

        <article class="mv-price-card is-featured">
          <div class="mv-price-kicker">02 · Most Popular · Candidate Pro</div>
          <h4>Relocation Pro</h4>
          <div class="mv-price-val"><b>${proPrice}</b><span>/ month${pricingAnnual ? ' billed yearly' : ''}</span></div>
          <ul>
            <li>Instant Slack &amp; email alerts within 15 min of posting</li>
            <li>AI tailored CV gap feedback per job spec</li>
            <li>Sponsor company history &amp; visa approval benchmarks</li>
            <li>Saved multi-country search collections</li>
          </ul>
          <button type="button" class="mv-btn mv-btn-cobalt mv-btn-full" data-demo-toast="ok">Preview Pro Checkout Flow</button>
        </article>

        <article class="mv-price-card">
          <div class="mv-price-kicker">03 · Hiring Teams</div>
          <h4>Employer Verified Feed</h4>
          <div class="mv-price-val"><b>${empPrice}</b><span>/ month${pricingAnnual ? ' billed yearly' : ''}</span></div>
          <ul>
            <li>Priority Greenhouse / Ashby / Lever sync every 30 min</li>
            <li>Verified Visa Sponsor trust mark on every listing</li>
            <li>Featured placement across 16 country SEO hubs</li>
            <li>Zero per-applicant commission fees</li>
          </ul>
          <button type="button" class="mv-btn mv-btn-outline-auto mv-btn-full" data-demo-toast="info">Request Employer Sync</button>
        </article>
      </div>

      <div class="mv-price-dropdown">
        <button type="button" class="mv-acc-trigger" data-toggle-price-matrix aria-expanded="${pricingMatrixOpen}">
          <span>Compare full feature matrix across tiers (9 capabilities)</span>
          <span class="mv-acc-chev">${pricingMatrixOpen ? '−' : '+'}</span>
        </button>
        ${
          pricingMatrixOpen
            ? `<div class="mv-matrix-table-wrap">
                <table class="mv-matrix-table">
                  <thead><tr><th>Capability</th><th>Discovery Free</th><th>Relocation Pro</th><th>Employer Feed</th></tr></thead>
                  <tbody>
                    <tr><td>Live ATS job search</td><td>Unlimited</td><td>Unlimited</td><td>Priority Index</td></tr>
                    <tr><td>Browser-local CV matching</td><td>Included</td><td>Deep AI Tailoring</td><td>—</td></tr>
                    <tr><td>Real-time role alerts</td><td>Weekly digest</td><td>15-min instant</td><td>Team webhooks</td></tr>
                    <tr><td>Verified Visa Sponsor badge</td><td>Filterable</td><td>Filterable + history</td><td>Verified emblem</td></tr>
                    <tr><td>Country SEO hub placement</td><td>Browse all</td><td>Saved presets</td><td>Featured top slot</td></tr>
                  </tbody>
                </table>
              </div>`
            : ''
        }
      </div>
    `;
  }

  // --- Module 09: Dynamic Job Card Configurator ---
  function renderModJobCard(): string {
    return `
      <div class="mv-jc-lab">
        <div class="mv-jc-controls">
          <div class="mv-subhead" style="margin-top:0">Live Card Props</div>
          <label class="mv-switch-row"><input type="checkbox" data-jc-prop="visa" ${jcVisa ? 'checked' : ''}><span>Visa Sponsorship Badge</span></label>
          <label class="mv-switch-row"><input type="checkbox" data-jc-prop="salary" ${jcSalary ? 'checked' : ''}><span>Transparent Salary Band</span></label>
          <label class="mv-switch-row"><input type="checkbox" data-jc-prop="notch" ${jcNotch ? 'checked' : ''}><span>Signature Black Freshness Circle (3h)</span></label>
          <label class="mv-switch-row"><input type="checkbox" data-jc-prop="isNew" ${jcNew ? 'checked' : ''}><span>"New Today" Signal Marker</span></label>
          <label class="mv-switch-row"><input type="checkbox" data-jc-prop="dark" ${jcDark ? 'checked' : ''}><span>Obsidian Dark Surface Mode</span></label>
        </div>

        <div class="mv-jc-stage ${jcDark ? 'is-dark' : ''}">
          <article class="mv-live-jobcard ${jcDark ? 'is-dark' : ''}">
            ${jcNotch ? `<div class="mv-notch-circle"><b>3h</b><small>ago</small></div>` : ''}
            <div class="mv-ljc-meta">
              ${jcNew ? `<span class="mv-ljc-new">NEW</span>` : ''}
              ${jcVisa ? `<span class="mv-ljc-visa">VISA SPONSORED</span>` : ''}
              <span class="mv-ljc-ats">Greenhouse Direct</span>
            </div>
            <h4>Senior Product Designer — Search &amp; Discovery</h4>
            <p class="mv-ljc-co">Elastic · Madrid, Spain · Hybrid${jcSalary ? ' · €90,400 – €143,100 EUR' : ''}</p>
            <div class="mv-ljc-actions">
              <button type="button" class="mv-btn mv-btn-outline-auto mv-btn-sm" data-copy-token="https://madevisa.com/job/elastic-design">Copy link</button>
              <button type="button" class="mv-btn mv-btn-outline-auto mv-btn-sm" data-demo-toast="info">More at Elastic</button>
              <button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm mv-push-right" data-launch-popup="direct-apply">Apply directly ↗</button>
            </div>
          </article>

          <div class="mv-ui-primitives">
            <button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm" data-demo-toast="ok">Primary Cobalt</button>
            <button type="button" class="mv-btn mv-btn-dark mv-btn-sm" data-demo-toast="info">Obsidian CTA</button>
            <button type="button" class="mv-btn mv-btn-outline-auto mv-btn-sm" data-demo-toast="info">Hairline Ghost</button>
            <input type="text" class="mv-prim-input" placeholder="Search role, stack, or city…" aria-label="Search input specimen">
          </div>
        </div>
      </div>
    `;
  }

  // --- Module 10: Glass Nav & Dropdown Menu Specimen ---
  function renderModNavigation(): string {
    return `
      <div class="mv-mod-bar">
        <div class="mv-seg">
          <button type="button" class="${navScrolled ? 'is-on' : ''}" data-nav-scroll="1">Scrolled Mirror-Blur State</button>
          <button type="button" class="${!navScrolled ? 'is-on' : ''}" data-nav-scroll="0">Top Solid State</button>
        </div>
        <button type="button" class="mv-toggle-chip ${navDropdownOpen ? 'is-on' : ''}" data-nav-dd>
          ${navDropdownOpen ? 'Mega Dropdown: OPEN' : 'Mega Dropdown: CLOSED'}
        </button>
      </div>

      <div class="mv-nav-canvas mv-surf-cobalt-prism">
        <div class="mv-nav-demo ${navScrolled ? 'is-glass' : ''}">
          <div class="mv-nd-brand">
            <img src="${BRAND_EMBLEM}" alt="" width="24" height="24" referrerpolicy="no-referrer">
            <span>madevisa</span>
          </div>
          <div class="mv-nd-links">
            ${(
              [
                ['jobs', 'Jobs'],
                ['visas', 'Work Visas'],
                ['market', 'Job Market'],
                ['countries', 'Countries ▾'],
              ] as [string, string][]
            )
              .map(([id, lbl]) => `<button type="button" class="${navSelectedTab === id ? 'is-on' : ''}" data-nav-tab="${id}">${lbl}</button>`)
              .join('')}
          </div>
          <button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm" data-launch-popup="cv-match">Check CV Fit</button>
        </div>

        ${
          navDropdownOpen
            ? `<div class="mv-mega-dd">
                <div class="mv-mega-col">
                  <span class="mv-mega-label">Top Hiring Destinations</span>
                  <div class="mv-mega-flags">
                    ${BRAND_FLAGS.slice(0, 6)
                      .map(
                        (f) => `<div class="mv-mega-flag-row">
                          <span class="mv-mini-flag">${f.renderSvg('original')}</span>
                          <strong>${esc(f.name)}</strong>
                          <em>${esc(f.code)}</em>
                        </div>`
                      )
                      .join('')}
                  </div>
                </div>
                <div class="mv-mega-col">
                  <span class="mv-mega-label">Instant Filter Presets</span>
                  <div class="mv-mega-links">
                    <div><strong>Explicit Visa Sponsorship</strong><span>Direct employer-backed work permits</span></div>
                    <div><strong>Remote Across Europe</strong><span>EU timezone engineering &amp; design roles</span></div>
                    <div><strong>Transparent Salary Only</strong><span>Verified compensation bands displayed</span></div>
                  </div>
                </div>
              </div>`
            : ''
        }
      </div>
    `;
  }

  // --- Module 11: Grid, Spacing & Motion ---
  function renderModGridMotion(): string {
    const spaces = [
      { tok: '4px', w: 12 },
      { tok: '8px', w: 24 },
      { tok: '16px', w: 48 },
      { tok: '24px', w: 72 },
      { tok: '40px', w: 120 },
      { tok: '64px', w: 192 },
    ];
    return `
      <div class="mv-mod-bar">
        <div class="mv-seg">
          <button type="button" class="${activeGridCols === 12 ? 'is-on' : ''}" data-grid-cols="12">12-Col Desktop (1440px)</button>
          <button type="button" class="${activeGridCols === 8 ? 'is-on' : ''}" data-grid-cols="8">8-Col Tablet</button>
          <button type="button" class="${activeGridCols === 4 ? 'is-on' : ''}" data-grid-cols="4">4-Col Mobile</button>
        </div>
      </div>

      <div class="mv-grid-viz" style="grid-template-columns:repeat(${activeGridCols},minmax(0,1fr))">
        ${Array.from({ length: activeGridCols }, (_, i) => `<div>${String(i + 1).padStart(2, '0')}</div>`).join('')}
      </div>

      <div class="mv-gm-split">
        <div class="mv-gm-box">
          <div class="mv-subhead" style="margin-top:0">Spatial Scale (8pt Swiss Rhythm)</div>
          <div class="mv-space-bars">
            ${spaces
              .map((s) => `<div class="mv-space-row"><code>${s.tok}</code><span style="width:${s.w}px"></span></div>`)
              .join('')}
          </div>
        </div>

        <div class="mv-gm-box">
          <div class="mv-subhead" style="margin-top:0">Motion Curves (Click to Preview)</div>
          <div class="mv-seg" style="margin-bottom:16px">
            <button type="button" class="${motionActive === 'snap' ? 'is-on' : ''}" data-motion-curve="snap">150ms Swiss Snap</button>
            <button type="button" class="${motionActive === 'glass' ? 'is-on' : ''}" data-motion-curve="glass">280ms Glass Ease</button>
            <button type="button" class="${motionActive === 'editorial' ? 'is-on' : ''}" data-motion-curve="editorial">420ms Editorial</button>
          </div>
          <div class="mv-motion-track">
            <div class="mv-motion-puck curve-${motionActive} ${motionPulse ? 'is-end' : ''}"></div>
          </div>
          <button type="button" class="mv-btn mv-btn-dark mv-btn-sm" style="margin-top:14px" data-trigger-motion>Trigger Transition →</button>
        </div>
      </div>
    `;
  }

  // --- Module 12: Before / After UX Transformation Lab ---
  function renderModBeforeAfter(): string {
    const baEvidence = state.evidence.find((e) => e.beforeData && e.fileData);
    return `
      <div class="mv-ba-wrap">
        <div class="mv-ba-canvas">
          ${
            baEvidence
              ? `<img class="mv-ba-img" src="${esc(baEvidence.fileData)}" alt="After redesign">
                 <div class="mv-ba-clip" style="clip-path:inset(0 ${100 - baSplit}% 0 0)">
                   <img class="mv-ba-img" src="${esc(baEvidence.beforeData)}" alt="Before redesign">
                 </div>`
              : `<div class="mv-ba-plate plate-after">
                   <div class="mv-ba-col">
                     <span class="mv-ba-kicker">AFTER · HIGH-CONTRAST JOB DETAIL</span>
                     <h4>Senior Solutions Architect — EMEA</h4>
                     <p>Direct employer handoff, aligned monochrome metadata, symmetric action bar.</p>
                     <div class="mv-ba-ctas">
                       <span>Copy link</span><span>More at Elastic</span><span class="is-hi">Apply directly ↗</span>
                     </div>
                   </div>
                   <div class="mv-ba-spec">
                     <div><span>Location</span><strong>Spain · Hybrid</strong></div>
                     <div><span>Compensation</span><strong>€90.4k – €143.1k</strong></div>
                     <div><span>Visa</span><strong>Verified Sponsor</strong></div>
                   </div>
                 </div>
                 <div class="mv-ba-clip" style="clip-path:inset(0 ${100 - baSplit}% 0 0)">
                   <div class="mv-ba-plate plate-before">
                     <div class="mv-ba-col">
                       <span class="mv-ba-kicker">BEFORE · LEGACY DENSE FORM</span>
                       <h4>Solutions Architect</h4>
                       <p>Role overview: Not stated — ask the company before applying. Generic colored icons &amp; disclaimer bloat.</p>
                       <div class="mv-ba-old-ctas"><span>Apply</span><span>Copy</span></div>
                     </div>
                     <div class="mv-ba-old-box">
                       <div>No file chosen · Disclaimer text block</div>
                       <div>Mismatched icon tints &amp; uneven CTA sizes</div>
                     </div>
                   </div>
                 </div>`
          }
          <div class="mv-ba-line" style="left:${baSplit}%"></div>
          <span class="mv-ba-pill left">BEFORE</span>
          <span class="mv-ba-pill right">AFTER</span>
        </div>
        <input type="range" min="5" max="95" value="${baSplit}" class="mv-ba-slider" aria-label="Before and After comparison slider">
      </div>
    `;
  }

  // ==========================================================================
  // ACT 03 · LIVE PRODUCT & SEARCH SANDBOX (Surface: BG-03 Cobalt Prism)
  // ==========================================================================
  function renderProductStage(): string {
    const scr = LIVE_SCREENS[activeLiveScreen] ?? LIVE_SCREENS[0];
    const filtered = SAMPLE_SANDBOX_JOBS.filter((j) => {
      if (sbVisa && !j.visa) return false;
      if (sbRemote && !j.remote) return false;
      if (sbSalary && !j.salary) return false;
      if (sbCountry && j.country !== sbCountry) return false;
      if (sbDays > 0 && j.days > sbDays) return false;
      if (sbQuery.trim()) {
        const q = sbQuery.trim().toLowerCase();
        if (!`${j.title} ${j.company} ${j.country} ${j.city}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const queryParts: string[] = [];
    if (sbQuery.trim()) queryParts.push(`q=${encodeURIComponent(sbQuery.trim())}`);
    if (sbCountry) queryParts.push(`country=${encodeURIComponent(sbCountry)}`);
    if (sbVisa) queryParts.push('visa=1');
    if (sbRemote) queryParts.push('remote=1');
    if (sbSalary) queryParts.push('salary=1');
    if (sbDays > 0) queryParts.push(`days=${sbDays}`);
    const shareUrl = queryParts.length ? `madevisa.com/?${queryParts.join('&')}` : 'madevisa.com/';

    return `
      <section class="mv-band mv-surf-cobalt-prism" id="act-product">
        <div class="mv-wrap">
          <div class="mv-act-head is-dark">
            <div>
              <div class="mv-act-index">02 · Live Production Interface &amp; Search Sandbox</div>
              <h2 class="mv-h2">Inspect the real product — not mockups.</h2>
            </div>
            <div class="mv-seg mv-seg-dark">
              <button type="button" class="${productTab === 'browser' ? 'is-on' : ''}" data-prod-tab="browser">Live Embedded Site</button>
              <button type="button" class="${productTab === 'sandbox' ? 'is-on' : ''}" data-prod-tab="sandbox">Interactive Search Sandbox</button>
            </div>
          </div>

          ${
            productTab === 'browser'
              ? `
                <div class="mv-prod-controls">
                  <div class="mv-seg mv-seg-dark">
                    ${LIVE_SCREENS.map((s, i) => `<button type="button" class="${activeLiveScreen === i ? 'is-on' : ''}" data-live-screen="${i}">${esc(s.label)}</button>`).join('')}
                  </div>
                  <div class="mv-seg mv-seg-dark">
                    <button type="button" class="${liveViewport === 'desktop' ? 'is-on' : ''}" data-vp="desktop">Desktop</button>
                    <button type="button" class="${liveViewport === 'tablet' ? 'is-on' : ''}" data-vp="tablet">Tablet</button>
                    <button type="button" class="${liveViewport === 'mobile' ? 'is-on' : ''}" data-vp="mobile">Mobile</button>
                  </div>
                </div>
                <div class="mv-browser-shell vp-${liveViewport}">
                  <div class="mv-plate-bar">
                    <span class="mv-mono-url">https://madevisa.com${esc(scr.path)}</span>
                    <span class="mv-stage-cap">${esc(scr.caption)}</span>
                    <a href="${esc(scr.path)}" target="_blank" rel="noopener">Open tab ↗</a>
                  </div>
                  <div class="mv-browser-frame">
                    <iframe src="${esc(scr.path)}" title="${esc(scr.label)}"></iframe>
                  </div>
                </div>
              `
              : `
                <div class="mv-sandbox-panel">
                  <div class="mv-sb-inputs">
                    <input id="sb-query" type="search" value="${esc(sbQuery)}" placeholder="Search Designer, Engineer, Elastic, Berlin…">
                    <select id="sb-country" aria-label="Country">
                      <option value="">All Countries</option>
                      ${['Germany', 'Netherlands', 'Spain', 'United Kingdom', 'France', 'Sweden']
                        .map((c) => `<option value="${c}" ${sbCountry === c ? 'selected' : ''}>${c}</option>`)
                        .join('')}
                    </select>
                    <select id="sb-days" aria-label="Posted timeframe">
                      <option value="0" ${sbDays === 0 ? 'selected' : ''}>Any time</option>
                      <option value="1" ${sbDays === 1 ? 'selected' : ''}>Last 24h</option>
                      <option value="3" ${sbDays === 3 ? 'selected' : ''}>Last 3 days</option>
                      <option value="7" ${sbDays === 7 ? 'selected' : ''}>Last 7 days</option>
                    </select>
                  </div>
                  <div class="mv-sb-toggles">
                    <button type="button" class="mv-sb-chip ${sbVisa ? 'is-on' : ''}" data-sb-toggle="visa">Visa Sponsored</button>
                    <button type="button" class="mv-sb-chip ${sbRemote ? 'is-on' : ''}" data-sb-toggle="remote">Remote Ready</button>
                    <button type="button" class="mv-sb-chip ${sbSalary ? 'is-on' : ''}" data-sb-toggle="salary">Salary Shown</button>
                    <span class="mv-sb-url-out"><code>${esc(shareUrl)}</code> · ${filtered.length} matches</span>
                  </div>
                  <div class="mv-sb-grid">
                    ${
                      filtered.length
                        ? filtered
                            .map(
                              (j) => `<article class="mv-sb-item">
                                <div class="mv-sb-item-top">
                                  <strong>${esc(j.title)}</strong>
                                  <span>${esc(j.age)}</span>
                                </div>
                                <div class="mv-sb-item-sub">${esc(j.company)} · ${esc(j.city)}, ${esc(j.country)}</div>
                                <div class="mv-sb-item-foot">${esc(j.salary)} · ${esc(j.ats)}</div>
                              </article>`
                            )
                            .join('')
                        : `<div class="mv-sb-empty"><p>No matching roles.</p><button type="button" class="mv-btn mv-btn-bright mv-btn-sm" data-sb-reset>Reset Filters</button></div>`
                    }
                  </div>
                </div>
              `
          }
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // ACT 04 · EDGE ARCHITECTURE & LIVE D1 TELEMETRY (Surface: BG-04 Obsidian Horizon)
  // ==========================================================================
  function renderArchitectureAndTelemetry(): string {
    const pipeline: any[] = state.inventory?.architecturePipeline ?? [];
    const activeNode = pipeline[activeArchIdx] ?? pipeline[0] ?? {};
    const journeys: any[] = state.inventory?.journeys ?? [];
    const activeJourney = journeys[activeJourneyIdx] ?? journeys[0] ?? {};
    const topCountries: any[] = (state.liveMetrics?.topCountries ?? []).slice(0, 8);
    const maxCountry = Math.max(1, ...topCountries.map((c: any) => Number(c.total) || 0));

    return `
      <section class="mv-band mv-surf-obsidian-horizon" id="act-arch">
        <div class="mv-wrap">
          <div class="mv-act-head is-dark">
            <div>
              <div class="mv-act-index">03 · Edge Architecture &amp; Live Cloudflare D1 Supply</div>
              <h2 class="mv-h2">From employer ATS to candidate apply in milliseconds.</h2>
            </div>
            ${isAdmin ? '<button type="button" class="mv-btn mv-btn-glass mv-btn-sm" data-refresh-state>Refresh D1 ↻</button>' : ''}
          </div>

          <div class="mv-pipe-strip" role="tablist">
            ${pipeline
              .map(
                (n, i) => `<button type="button" class="mv-pipe-card ${activeArchIdx === i ? 'is-on' : ''}" data-arch-idx="${i}">
                  <span>${esc(n.step)}</span>
                  <strong>${esc(n.title)}</strong>
                </button>`
              )
              .join('')}
          </div>

          <div class="mv-pipe-inspector">
            <div>
              <div class="mv-insp-kicker">Step ${esc(activeNode.step)} · Verified Production Node</div>
              <h3>${esc(activeNode.title)}</h3>
              <p>${esc(activeNode.detail)}</p>
              <code class="mv-code-tag">${esc(activeNode.codeRef)}</code>
            </div>
            <div>
              <div class="mv-insp-kicker">Direct Candidate UX Impact</div>
              <p>${esc(activeNode.uxImpact)}</p>
            </div>
          </div>

          ${
            journeys.length
              ? `<div class="mv-journey-block">
                  <div class="mv-subhead is-dark">End-to-End Candidate Flow</div>
                  <div class="mv-journey-steps">
                    ${journeys
                      .map(
                        (j, i) => `<button type="button" class="mv-jstep ${activeJourneyIdx === i ? 'is-on' : ''}" data-j-idx="${i}">
                          <span>0${i + 1}</span>
                          <strong>${esc(j.name)}</strong>
                        </button>`
                      )
                      .join('')}
                  </div>
                  <div class="mv-jstep-detail">
                    <div><span>Entry</span><p>${esc(activeJourney.entry)}</p></div>
                    <div><span>Core Interaction</span><p>${esc(activeJourney.interaction)}</p></div>
                    <div><span>Outcome</span><p>${esc(activeJourney.outcome)}</p></div>
                  </div>
                </div>`
              : ''
          }

          <div class="mv-telemetry-block" id="act-metrics">
            <div class="mv-subhead is-dark">Verified Live Country Distribution · Styled with Brand Cobalt Flags</div>
            <div class="mv-country-bars">
              ${topCountries
                .map((c: any) => {
                  const flagAsset = BRAND_FLAGS.find((f) => f.name.toLowerCase() === String(c.name || '').toLowerCase());
                  const pct = Math.max(6, Math.round(((Number(c.total) || 0) / maxCountry) * 100));
                  return `<div class="mv-cbar-row">
                    <div class="mv-cbar-country">
                      ${flagAsset ? `<span class="mv-cbar-flag">${flagAsset.renderSvg('cobalt')}</span>` : `<span class="mv-cbar-dot"></span>`}
                      <strong>${esc(c.name)}</strong>
                    </div>
                    <div class="mv-cbar-track"><div class="mv-cbar-fill" style="width:${pct}%"></div></div>
                    <span class="mv-cbar-num">${fmt(c.total)} jobs · ${fmt(c.visa)} visa</span>
                  </div>`;
                })
                .join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // ACT 05 · UX DECISIONS, EVIDENCE & FINALE (BG-02 Alabaster → BG-01 Obsidian Ribbon)
  // ==========================================================================
  function renderDecisionsAndFinale(): string {
    return `
      <section class="mv-band mv-surf-alabaster-relief" id="act-decisions">
        <div class="mv-wrap">
          <div class="mv-act-head">
            <div>
              <div class="mv-act-index">04 · Key Design Decisions &amp; Evidence</div>
              <h2 class="mv-h2">Tradeoffs documented cleanly. Click any decision to inspect.</h2>
            </div>
            ${isAdmin ? '<button type="button" class="mv-btn mv-btn-dark mv-btn-sm" data-open-studio="evidence">+ Upload Evidence</button>' : ''}
          </div>

          <div class="mv-dec-accordion">
            ${state.decisions
              .map((d, i) => {
                const open = expandedDecisionId === d.id;
                return `<article class="mv-dec-row ${open ? 'is-open' : ''}">
                  <button type="button" class="mv-dec-btn" data-toggle-dec="${esc(d.id)}" aria-expanded="${open}">
                    <span class="mv-dec-num">0${i + 1}</span>
                    <div class="mv-dec-titles">
                      <strong>${esc(d.title)}</strong>
                      <span>${esc(d.feature || 'Core UX')}</span>
                    </div>
                    <span class="mv-acc-chev">${open ? '−' : '+'}</span>
                  </button>
                  ${
                    open
                      ? `<div class="mv-dec-panel">
                          <div><span>Problem</span><p>${esc(d.problem)}</p></div>
                          <div><span>Decision &amp; Rationale</span><p>${esc(d.rationale)}</p></div>
                          <div><span>Tradeoffs</span><p>${esc(d.tradeoffs)}</p></div>
                          ${d.aiSuggestions ? `<div class="mv-dec-ai"><span>Gemini UX Critique</span><p>${esc(d.aiSuggestions)}</p></div>` : ''}
                          ${isAdmin ? `<div class="mv-dec-admin"><button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm" data-critique-dec="${esc(d.id)}">Run Gemini UX Critique</button></div>` : ''}
                        </div>`
                      : ''
                  }
                </article>`;
              })
              .join('')}
          </div>

          ${
            state.evidence.length || state.figmaLinks.length
              ? `<div class="mv-ev-section">
                  <div class="mv-subhead">Uploaded Evidence &amp; Linked Figma Artifacts</div>
                  <div class="mv-ev-grid">
                    ${state.evidence
                      .map(
                        (e) => `<figure class="mv-ev-card">
                          ${
                            e.fileData && e.fileMime.startsWith('image/')
                              ? `<div class="mv-ev-thumb" data-open-lightbox="${esc(e.id)}">
                                  <img src="${esc(e.fileData)}" alt="${esc(e.title)}">
                                  ${e.annotations.map((a, idx) => `<span class="sc-pin" style="left:${a.x}%;top:${a.y}%" title="${esc(a.label)}">${idx + 1}</span>`).join('')}
                                </div>`
                              : `<div class="mv-ev-ph">${esc(e.category)}</div>`
                          }
                          <figcaption>
                            <strong>${esc(e.title)}</strong>
                            <span>${esc(e.category)} · ${esc(e.verificationStatus)}</span>
                            ${isAdmin && e.fileData && e.fileMime.startsWith('image/') ? `<button type="button" class="mv-text-action" data-open-annot="${esc(e.id)}">Annotate (${e.annotations.length})</button>` : ''}
                          </figcaption>
                        </figure>`
                      )
                      .join('')}
                  </div>
                  ${
                    state.figmaLinks.length
                      ? `<div class="mv-figma-row">
                          ${state.figmaLinks.map((f) => `<a class="mv-figma-pill" href="${esc(f.figmaUrl)}" target="_blank" rel="noopener"><strong>${esc(f.fileName)} ↗</strong><span>${esc(f.componentName || f.sectionSlug)}</span></a>`).join('')}
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>
      </section>

      <section class="mv-band mv-surf-obsidian-ribbon mv-finale">
        <div class="mv-wrap mv-finale-inner">
          <div>
            <div class="mv-meta-line"><span>MadeVisa Portfolio Export</span><span aria-hidden="true">·</span><span>Live D1 Verified</span></div>
            <h2 class="mv-h2" style="color:#ffffff">Present the 14-slide deck or export a clean visual PDF.</h2>
          </div>
          <div class="mv-hero-btns">
            <button type="button" class="mv-btn mv-btn-bright" data-global-present>Launch 14-Slide Deck</button>
            <a class="mv-btn mv-btn-cobalt" href="${pdfHref}" target="_blank" rel="noopener">Export Visual PDF ↗</a>
            <button type="button" class="mv-btn mv-btn-outline-light" data-download-md>Download Markdown</button>
          </div>
        </div>
      </section>
    `;
  }

  // ==========================================================================
  // LIVE INTERACTIVE BRAND POPUPS (Launched from Module 07 / Module 09 / Module 10)
  // ==========================================================================
  function renderDemoPopup(): string {
    if (!activeDemoPopup) return '';
    if (activeDemoPopup === 'visa-check') {
      const thresholds: Record<string, { label: string; min: number; program: string }> = {
        DE: { label: 'Germany', min: 45300, program: 'EU Blue Card (IT Shortage Occupation)' },
        NL: { label: 'Netherlands', min: 53316, program: 'IND Highly Skilled Migrant (30+)' },
        GB: { label: 'United Kingdom', min: 45000, program: 'Skilled Worker Visa' },
        SE: { label: 'Sweden', min: 38000, program: 'Swedish Work Permit' },
      };
      const cur = thresholds[popupCountry] ?? thresholds.DE;
      const eligible = popupSalary >= cur.min;
      const flag = BRAND_FLAGS.find((f) => f.code === popupCountry) ?? BRAND_FLAGS[0];
      return `
        <div class="sc-modal-bg" data-close-demo-popup>
          <div class="mv-demo-modal" data-stop-prop role="dialog" aria-modal="true" aria-label="Visa Eligibility Quick Check">
            <div class="mv-dm-head">
              <div class="mv-dm-title">
                <span class="mv-mini-flag">${flag.renderSvg('original')}</span>
                <div><strong>Visa Eligibility Quick-Check</strong><span>MadeVisa Interactive Popup Specimen</span></div>
              </div>
              <button type="button" class="sc-close-btn" data-close-demo-popup aria-label="Close">✕</button>
            </div>
            <div class="mv-dm-body">
              <label class="mv-dm-field"><span>Destination Country</span>
                <select id="mv-pop-country">
                  ${Object.entries(thresholds)
                    .map(([k, v]) => `<option value="${k}" ${popupCountry === k ? 'selected' : ''}>${v.label}</option>`)
                    .join('')}
                </select>
              </label>
              <label class="mv-dm-field"><span>Expected Gross Annual Offer: <b>€${fmt(popupSalary)}</b></span>
                <input id="mv-pop-salary" type="range" min="30000" max="140000" step="2000" value="${popupSalary}">
              </label>
              <div class="mv-dm-result ${eligible ? 'is-ok' : 'is-warn'}">
                <strong>${eligible ? 'Threshold Met' : 'Below Standard Threshold'}</strong>
                <span>${cur.program} requires ~€${fmt(cur.min)}/yr.</span>
              </div>
            </div>
            <div class="mv-dm-foot">
              <button type="button" class="mv-btn mv-btn-outline-dark mv-btn-sm" data-close-demo-popup>Close</button>
              <a class="mv-btn mv-btn-cobalt mv-btn-sm" href="/work-visas" target="_blank" rel="noopener">Open Full Visa Guide ↗</a>
            </div>
          </div>
        </div>
      `;
    }

    if (activeDemoPopup === 'cv-match') {
      return `
        <div class="sc-modal-bg" data-close-demo-popup>
          <div class="mv-demo-modal" data-stop-prop role="dialog" aria-modal="true" aria-label="Browser Local CV Match">
            <div class="mv-dm-head">
              <div><strong>Browser-Local CV Match</strong><span>Stays 100% in your browser — never uploaded</span></div>
              <button type="button" class="sc-close-btn" data-close-demo-popup aria-label="Close">✕</button>
            </div>
            <div class="mv-dm-body">
              <div class="mv-cv-ring-row">
                <div class="mv-cv-circle"><b>88%</b><span>Fit</span></div>
                <div>
                  <strong>Senior Product Designer — Search &amp; Discovery</strong>
                  <p>14 of 16 role keywords matched directly via PDF.js client extraction.</p>
                </div>
              </div>
              <div class="mv-cv-tags">
                <span class="ok">Design Systems</span><span class="ok">Figma Variables</span><span class="ok">Search UX</span>
                <span class="ok">Prototyping</span><span class="ok">WCAG AA</span><span class="miss">SQL Analytics</span>
              </div>
            </div>
            <div class="mv-dm-foot">
              <button type="button" class="mv-btn mv-btn-outline-dark mv-btn-sm" data-close-demo-popup>Close</button>
              <button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm" data-demo-toast="ok">Test Toast Feedback</button>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="sc-modal-bg" data-close-demo-popup>
        <div class="mv-demo-modal" data-stop-prop role="dialog" aria-modal="true" aria-label="Direct Employer Apply">
          <div class="mv-dm-head">
            <div><strong>Apply Directly on Employer ATS</strong><span>Zero middleman · Verified Greenhouse Endpoint</span></div>
            <button type="button" class="sc-close-btn" data-close-demo-popup aria-label="Close">✕</button>
          </div>
          <div class="mv-dm-body">
            <p class="mv-dm-copy">MadeVisa sends you straight to <strong>jobs.elastic.co</strong> with zero login wall, zero agency markup, and zero tracking redirects.</p>
            <div class="mv-dm-result is-ok">
              <strong>Verified Direct Listing</strong>
              <span>Never pay anyone to apply for a job or sponsor a work visa.</span>
            </div>
          </div>
          <div class="mv-dm-foot">
            <button type="button" class="mv-btn mv-btn-outline-dark mv-btn-sm" data-copy-token="https://madevisa.com/">Copy Role Link</button>
            <button type="button" class="mv-btn mv-btn-cobalt mv-btn-sm" data-close-demo-popup>Continue to Employer ↗</button>
          </div>
        </div>
      </div>
    `;
  }

  // ==========================================================================
  // ADMIN STUDIO DRAWER, LIGHTBOX, ANNOTATOR & 14-SLIDE KEYNOTE OVERLAY
  // ==========================================================================
  function renderStudioDrawer(): string {
    if (!isAdmin || !studioOpen) return '';
    const sec = state.sections[editorSlug] ?? Object.values(state.sections)[0];
    const c = sec?.content ?? {};
    return `
      <div class="sc-drawer-backdrop" data-close-studio>
        <aside class="sc-drawer" data-stop-prop role="dialog" aria-modal="true" aria-label="UX Studio and AI Controls">
          <div class="sc-drawer-head">
            <div><span class="sc-mono-kicker">MADEVISA ADMIN STUDIO</span><h3>AI Engine, Evidence &amp; Content</h3></div>
            <button type="button" class="sc-close-btn" data-close-studio aria-label="Close Studio">✕</button>
          </div>
          <div class="sc-drawer-tabs">
            <button type="button" class="${studioTab === 'ai' ? 'is-on' : ''}" data-studio-tab="ai">Gemini AI</button>
            <button type="button" class="${studioTab === 'editor' ? 'is-on' : ''}" data-studio-tab="editor">Edit Copy</button>
            <button type="button" class="${studioTab === 'evidence' ? 'is-on' : ''}" data-studio-tab="evidence">Evidence (${state.evidence.length})</button>
            <button type="button" class="${studioTab === 'metrics' ? 'is-on' : ''}" data-studio-tab="metrics">Metrics (${state.manualMetrics.length})</button>
            <button type="button" class="${studioTab === 'figma' ? 'is-on' : ''}" data-studio-tab="figma">Figma (${state.figmaLinks.length})</button>
          </div>
          <div class="sc-drawer-body">
            ${
              studioTab === 'ai'
                ? `<div class="sc-drawer-stack">
                    <div class="sc-status-row"><span>Gemini API</span><strong>${state.capabilities.geminiConfigured ? 'Connected' : 'Configure GEMINI_API_KEY'}</strong></div>
                    <button type="button" class="sc-cta sc-cta-blue sc-full" data-run-analysis>Run Full AI Product Analysis</button>
                    <button type="button" class="sc-cta sc-cta-dark sc-full" data-build-deck>Regenerate 14-Slide Deck</button>
                    <button type="button" class="sc-cta sc-cta-outline-dark sc-full" data-ai-organize>Auto-Organize Uploaded Evidence</button>
                    <button type="button" class="sc-cta sc-cta-outline-dark sc-full" data-refresh-state>Refresh Live D1 Metrics</button>
                  </div>`
                : studioTab === 'editor' && sec
                  ? `<div class="sc-drawer-form">
                      <label>Section
                        <select id="ux-editor-slug">${Object.values(state.sections).map((s) => `<option value="${esc(s.slug)}" ${s.slug === editorSlug ? 'selected' : ''}>${esc(s.title)}</option>`).join('')}</select>
                      </label>
                      <label>Status
                        <select id="ux-editor-status">${(['draft', 'needs_review', 'ready', 'verified'] as SectionStatus[]).map((st) => `<option value="${st}" ${sec.status === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
                      </label>
                      <label>Headline<input id="ux-ed-headline" type="text" value="${esc(c.headline ?? '')}"></label>
                      <label>Summary<textarea id="ux-ed-summary" rows="4">${esc(c.summary ?? c.whatItDoes ?? '')}</textarea></label>
                      <label>Author Notes (Admin Only)<textarea id="ux-ed-notes" rows="3">${esc(c.authorNotes ?? '')}</textarea></label>
                      <div class="sc-drawer-btn-row">
                        <button type="button" class="sc-cta sc-cta-blue" data-save-copy-current>Save to D1</button>
                        <button type="button" class="sc-cta sc-cta-dark" data-ai-draft-current>Rewrite with Gemini</button>
                      </div>
                    </div>`
                  : studioTab === 'evidence'
                    ? `<form id="ux-evidence-form" class="sc-drawer-form">
                        <label>Title *<input name="title" required placeholder="e.g., Redesigned Job Card Detail"></label>
                        <label>Category
                          <select name="category"><option value="screenshot">Screenshot</option><option value="before_after">Before / After Pair</option><option value="figma_frame">Figma Frame</option><option value="analytics">Analytics Export</option></select>
                        </label>
                        <label>Section
                          <select name="sectionSlug">${Object.values(state.sections).map((s) => `<option value="${esc(s.slug)}">${esc(s.title)}</option>`).join('')}</select>
                        </label>
                        <label>Primary Image<input name="primaryFile" type="file" accept="image/*"></label>
                        <label>Optional "Before" Image<input name="beforeFile" type="file" accept="image/*"></label>
                        <label>Source URL<input name="sourceUrl" type="url" placeholder="https://..."></label>
                        <label>Description<textarea name="description" rows="2"></textarea></label>
                        <button type="submit" class="sc-cta sc-cta-blue sc-full">Upload to Gallery</button>
                      </form>
                      <div class="sc-drawer-list">
                        ${state.evidence.map((e) => `<div class="sc-drawer-item"><div><strong>${esc(e.title)}</strong><span>${esc(e.category)}</span></div><div>${e.fileData ? `<button type="button" data-open-annot="${esc(e.id)}">Pins</button>` : ''}<button type="button" class="danger" data-delete-ev="${esc(e.id)}">Delete</button></div></div>`).join('')}
                      </div>`
                    : studioTab === 'metrics'
                      ? `<form id="ux-metric-form" class="sc-drawer-form">
                          <label>Metric Name *<input name="name" required placeholder="e.g., Organic Candidate Signups"></label>
                          <div class="sc-drawer-btn-row">
                            <label>Value *<input name="value" required placeholder="300+"></label>
                            <label>Unit<input name="unit" placeholder="users / %"></label>
                          </div>
                          <label>Date / Timeframe<input name="dateRange" placeholder="2024–2025"></label>
                          <label>Source *<input name="source" required placeholder="Stripe / GA4"></label>
                          <button type="submit" class="sc-cta sc-cta-blue sc-full">Save Verified Metric</button>
                        </form>
                        <div class="sc-drawer-list">
                          ${state.manualMetrics.map((m) => `<div class="sc-drawer-item"><div><strong>${esc(m.name)}: ${esc(m.value)}</strong><span>${esc(m.source)}</span></div><button type="button" class="danger" data-delete-metric="${esc(m.id)}">Delete</button></div>`).join('')}
                        </div>`
                      : `<form id="ux-figma-form" class="sc-drawer-form">
                          <label>Figma URL *<input name="figmaUrl" type="url" required placeholder="https://www.figma.com/design/..."></label>
                          <label>File / Frame Title<input name="fileName" placeholder="MadeVisa Design System"></label>
                          <label>Component / Flow<input name="componentName" placeholder="Flag Atlas & Job Cards"></label>
                          <button type="submit" class="sc-cta sc-cta-blue sc-full">Link Figma File</button>
                        </form>
                        <div class="sc-drawer-list">
                          ${state.figmaLinks.map((f) => `<div class="sc-drawer-item"><div><strong>${esc(f.fileName)}</strong><span>${esc(f.componentName)}</span></div><button type="button" class="danger" data-delete-figma="${esc(f.id)}">Remove</button></div>`).join('')}
                        </div>`
            }
          </div>
        </aside>
      </div>
    `;
  }

  function renderPresentationOverlay(): string {
    if (!presentOpen) return '';
    const slides = state.indeedDeck ?? [];
    const s = slides[presentIdx] ?? slides[0];
    if (!s) return '';
    return `
      <div class="sc-present-overlay" role="dialog" aria-modal="true" aria-label="14-Slide Indeed Presentation">
        <div class="sc-present-bar">
          <div class="sc-present-brand">
            <img src="${BRAND_EMBLEM}" alt="" width="28" height="28" referrerpolicy="no-referrer">
            <span>MadeVisa Brand &amp; UX Case Study · Keynote Deck</span>
          </div>
          <div class="sc-present-controls">
            <span>${String(presentIdx + 1).padStart(2, '0')} / ${slides.length}</span>
            <a class="sc-btn sc-btn-primary" href="${pdfHref}" target="_blank" rel="noopener">Export PDF ↗</a>
            <button type="button" class="sc-close-btn" data-close-present aria-label="Exit">✕</button>
          </div>
        </div>
        <div class="sc-present-stage">
          <div class="sc-present-kicker">Slide ${String(s.number).padStart(2, '0')} · ${esc(s.tag)}</div>
          <h2>${esc(s.title)}</h2>
          <p class="sc-present-sub">${esc(s.subtitle)}</p>
          <p class="sc-present-headline">${esc(s.headline)}</p>
          <ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>
          <div class="sc-present-cue"><strong>Visual Placement:</strong> ${esc(s.evidenceCue)}</div>
          <div class="sc-present-notes"><strong>Speaker Notes:</strong> ${esc(s.speakerNotes)}</div>
        </div>
        <div class="sc-present-footer">
          <button type="button" class="sc-cta sc-cta-outline" data-present-step="-1" ${presentIdx === 0 ? 'disabled' : ''}>← Previous</button>
          <div class="sc-present-dots">
            ${slides.map((_, i) => `<button type="button" class="${i === presentIdx ? 'is-on' : ''}" data-present-jump="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}
          </div>
          <button type="button" class="sc-cta sc-cta-bright" data-present-step="1" ${presentIdx >= slides.length - 1 ? 'disabled' : ''}>Next Slide →</button>
        </div>
      </div>
    `;
  }

  function renderLightboxAndAnnotator(): string {
    let out = '';
    if (lightboxEvId) {
      const ev = state.evidence.find((e) => e.id === lightboxEvId);
      if (ev && ev.fileData) {
        out += `<div class="sc-modal-bg" data-close-lightbox>
          <div class="sc-lightbox" data-stop-prop>
            <div class="sc-lightbox-head">
              <div><strong>${esc(ev.title)}</strong><span>${esc(ev.category)} · ${esc(ev.verificationStatus)}</span></div>
              <button type="button" class="sc-close-btn" data-close-lightbox>✕</button>
            </div>
            <div class="sc-lightbox-img">
              <img src="${esc(ev.fileData)}" alt="${esc(ev.title)}">
              ${ev.annotations.map((a, i) => `<span class="sc-pin sc-pin-lg" style="left:${a.x}%;top:${a.y}%" title="${esc(a.label)}: ${esc(a.note)}">${i + 1}</span>`).join('')}
            </div>
            ${ev.description ? `<p class="sc-lightbox-desc">${esc(ev.description)}</p>` : ''}
          </div>
        </div>`;
      }
    }
    if (isAdmin && annotatingEvId) {
      const ev = state.evidence.find((e) => e.id === annotatingEvId);
      if (ev && ev.fileData) {
        out += `<div class="sc-modal-bg" data-close-annot>
          <div class="sc-annot-modal" data-stop-prop>
            <div class="sc-lightbox-head">
              <div><strong>Pin Annotator · ${esc(ev.title)}</strong><span>Click image to drop numbered callout pins</span></div>
              <div class="sc-sec-actions">
                <button type="button" class="sc-cta sc-cta-blue" data-save-pins="${esc(ev.id)}">Save Pins</button>
                <button type="button" class="sc-close-btn" data-close-annot>✕</button>
              </div>
            </div>
            <div class="sc-annot-grid">
              <div class="sc-annot-stage" id="sc-annot-stage">
                <img src="${esc(ev.fileData)}" alt="${esc(ev.title)}">
                ${ev.annotations.map((a, i) => `<span class="sc-pin sc-pin-lg" style="left:${a.x}%;top:${a.y}%">${i + 1}</span>`).join('')}
              </div>
              <div class="sc-annot-side">
                ${ev.annotations.map((a, i) => `<div class="sc-annot-row"><div class="sc-annot-row-top"><strong>Pin #${i + 1}</strong><button type="button" data-remove-pin="${i}">Remove</button></div><input type="text" value="${esc(a.label)}" data-pin-field="label" data-pin-idx="${i}"><textarea rows="2" data-pin-field="note" data-pin-idx="${i}">${esc(a.note)}</textarea></div>`).join('')}
              </div>
            </div>
          </div>
        </div>`;
      }
    }
    return out;
  }

  function render() {
    if (!root) return;
    root.innerHTML = `
      ${toast ? `<div class="sc-toast is-${toast.tone}" role="status">${esc(toast.text)}</div>` : ''}
      ${busyMessage ? `<div class="sc-busy" role="status"><span class="sc-spinner"></span>${esc(busyMessage)}</div>` : ''}
      <main class="mv-main">
        ${renderHero()}
        ${renderBrandVault()}
        ${renderProductStage()}
        ${renderArchitectureAndTelemetry()}
        ${renderDecisionsAndFinale()}
      </main>
      ${renderDemoPopup()}
      ${renderStudioDrawer()}
      ${renderPresentationOverlay()}
      ${renderLightboxAndAnnotator()}
    `;
  }

  // Global topbar listeners
  document.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const openStudio = t.closest<HTMLElement>('[data-open-studio]');
    if (openStudio && isAdmin) {
      const tab = openStudio.dataset.openStudio as typeof studioTab;
      if (tab && ['ai', 'evidence', 'metrics', 'figma', 'editor'].includes(tab)) studioTab = tab;
      studioOpen = true;
      render();
      return;
    }
    if (t.closest('[data-global-present]')) {
      presentOpen = true;
      render();
    }
  });

  // Main interactive handlers
  root.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;

    const accBtn = target.closest<HTMLElement>('[data-acc-group]');
    if (accBtn) {
      const g = accBtn.dataset.accGroup as NavGroupId;
      openGroups[g] = !openGroups[g];
      render();
      return;
    }
    if (target.closest('[data-toggle-all-groups]')) {
      const allOpen = Object.values(openGroups).every(Boolean);
      (Object.keys(openGroups) as NavGroupId[]).forEach((k) => {
        openGroups[k] = !allOpen;
      });
      render();
      return;
    }
    const modBtn = target.closest<HTMLElement>('[data-mod]');
    if (modBtn) {
      activeModule = modBtn.dataset.mod as ModuleId;
      render();
      return;
    }
    const modStep = target.closest<HTMLElement>('[data-mod-step]');
    if (modStep) {
      const flat = MODULE_GROUPS.flatMap((g) => g.items.map((i) => i.id));
      const idx = flat.indexOf(activeModule);
      const next = (idx + (Number(modStep.dataset.modStep) || 0) + flat.length) % flat.length;
      activeModule = flat[next];
      render();
      return;
    }

    // Module 01: Logo
    const lp = target.closest<HTMLElement>('[data-logo-plate]');
    if (lp) {
      logoPlate = lp.dataset.logoPlate as typeof logoPlate;
      render();
      return;
    }
    if (target.closest('[data-logo-grid]')) {
      logoShowGrid = !logoShowGrid;
      render();
      return;
    }

    // Module 02: Color
    const cm = target.closest<HTMLElement>('[data-color-mode]');
    if (cm) {
      colorMode = cm.dataset.colorMode as typeof colorMode;
      render();
      return;
    }

    // Module 03: Backgrounds
    const bgp = target.closest<HTMLElement>('[data-bg-preview]');
    if (bgp) {
      activeBgPreview = bgp.dataset.bgPreview as BrandSurfaceId;
      render();
      return;
    }

    // Module 04: Country Flags
    const fs = target.closest<HTMLElement>('[data-flag-style]');
    if (fs) {
      flagStyle = fs.dataset.flagStyle as FlagStyle;
      render();
      return;
    }
    const fsh = target.closest<HTMLElement>('[data-flag-shape]');
    if (fsh) {
      flagShape = fsh.dataset.flagShape as FlagShape;
      render();
      return;
    }
    const fc = target.closest<HTMLElement>('[data-flag-code]');
    if (fc) {
      selectedFlagCode = fc.dataset.flagCode || 'DE';
      render();
      return;
    }
    const copyFlag = target.closest<HTMLElement>('[data-copy-flag]');
    if (copyFlag) {
      const f = BRAND_FLAGS.find((x) => x.code === copyFlag.dataset.copyFlag);
      if (f) {
        navigator.clipboard?.writeText(f.renderSvg(flagStyle)).catch(() => {});
        showToast(`Copied ${f.name} (${flagStyle}) SVG.`);
      }
      return;
    }

    // Module 05: Icons
    const ig = target.closest<HTMLElement>('[data-icon-group]');
    if (ig) {
      iconGroup = ig.dataset.iconGroup as IconGroupId;
      render();
      return;
    }
    const is = target.closest<HTMLElement>('[data-icon-style]');
    if (is) {
      iconStyle = is.dataset.iconStyle as IconVisualStyle;
      render();
      return;
    }
    const isz = target.closest<HTMLElement>('[data-icon-size]');
    if (isz) {
      iconSize = Number(isz.dataset.iconSize) || 24;
      render();
      return;
    }
    const copyIcon = target.closest<HTMLElement>('[data-copy-icon]');
    if (copyIcon) {
      const ic = BRAND_ICON_ASSETS.find((x) => x.id === copyIcon.dataset.copyIcon);
      if (ic) {
        const svg = `<svg width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">${ic.paths}</svg>`;
        navigator.clipboard?.writeText(svg).catch(() => {});
        showToast(`Copied "${ic.name}" SVG (${iconSize}px).`);
      }
      return;
    }

    // Module 07: Popups & Toasts
    const popBtn = target.closest<HTMLElement>('[data-launch-popup]');
    if (popBtn) {
      activeDemoPopup = popBtn.dataset.launchPopup as typeof activeDemoPopup;
      render();
      return;
    }
    if (target.closest('[data-close-demo-popup]') && (!target.closest('[data-stop-prop]') || target.closest('.sc-close-btn') || target.closest('.mv-btn'))) {
      activeDemoPopup = null;
      render();
      return;
    }
    const dt = target.closest<HTMLElement>('[data-demo-toast]');
    if (dt) {
      const tone = dt.dataset.demoToast as 'ok' | 'err' | 'info';
      const msgs = { ok: 'Visa sponsor verified & saved to shortlist.', info: 'Direct employer ATS feed synced cleanly.', err: 'This listing has expired — showing live alternatives.' };
      showToast(msgs[tone], tone);
      return;
    }

    // Module 08: Pricing
    const pc = target.closest<HTMLElement>('[data-price-cycle]');
    if (pc) {
      pricingAnnual = pc.dataset.priceCycle === 'annual';
      render();
      return;
    }
    const pt = target.closest<HTMLElement>('[data-price-theme]');
    if (pt) {
      pricingTheme = pt.dataset.priceTheme as 'light' | 'dark';
      render();
      return;
    }
    if (target.closest('[data-toggle-price-matrix]')) {
      pricingMatrixOpen = !pricingMatrixOpen;
      render();
      return;
    }

    // Module 10: Glass Nav
    const ns = target.closest<HTMLElement>('[data-nav-scroll]');
    if (ns) {
      navScrolled = ns.dataset.navScroll === '1';
      render();
      return;
    }
    if (target.closest('[data-nav-dd]')) {
      navDropdownOpen = !navDropdownOpen;
      render();
      return;
    }
    const nt = target.closest<HTMLElement>('[data-nav-tab]');
    if (nt) {
      navSelectedTab = nt.dataset.navTab || 'jobs';
      if (navSelectedTab === 'countries') navDropdownOpen = !navDropdownOpen;
      render();
      return;
    }

    // Module 11: Grid & Motion
    const gbtn = target.closest<HTMLElement>('[data-grid-cols]');
    if (gbtn) {
      activeGridCols = (Number(gbtn.dataset.gridCols) as 12 | 8 | 4) || 12;
      render();
      return;
    }
    const mc = target.closest<HTMLElement>('[data-motion-curve]');
    if (mc) {
      motionActive = mc.dataset.motionCurve as typeof motionActive;
      motionPulse = !motionPulse;
      render();
      return;
    }
    if (target.closest('[data-trigger-motion]')) {
      motionPulse = !motionPulse;
      render();
      return;
    }

    // Act 03: Live Product & Sandbox
    const ptab = target.closest<HTMLElement>('[data-prod-tab]');
    if (ptab) {
      productTab = ptab.dataset.prodTab as typeof productTab;
      render();
      return;
    }
    const ls = target.closest<HTMLElement>('[data-live-screen]');
    if (ls) {
      activeLiveScreen = Number(ls.dataset.liveScreen) || 0;
      render();
      return;
    }
    const vp = target.closest<HTMLElement>('[data-vp]');
    if (vp) {
      liveViewport = (vp.dataset.vp as typeof liveViewport) || 'desktop';
      render();
      return;
    }
    const sbTog = target.closest<HTMLElement>('[data-sb-toggle]');
    if (sbTog) {
      const k = sbTog.dataset.sbToggle;
      if (k === 'visa') sbVisa = !sbVisa;
      if (k === 'remote') sbRemote = !sbRemote;
      if (k === 'salary') sbSalary = !sbSalary;
      render();
      return;
    }
    if (target.closest('[data-sb-reset]')) {
      sbQuery = '';
      sbCountry = '';
      sbVisa = false;
      sbRemote = false;
      sbSalary = false;
      sbDays = 0;
      render();
      return;
    }

    // Act 04: Architecture & Journey
    const ab = target.closest<HTMLElement>('[data-arch-idx]');
    if (ab) {
      activeArchIdx = Number(ab.dataset.archIdx) || 0;
      render();
      return;
    }
    const jb = target.closest<HTMLElement>('[data-j-idx]');
    if (jb) {
      activeJourneyIdx = Number(jb.dataset.jIdx) || 0;
      render();
      return;
    }

    // Act 05: Decisions
    const decBtn = target.closest<HTMLElement>('[data-toggle-dec]');
    if (decBtn) {
      const id = decBtn.dataset.toggleDec!;
      expandedDecisionId = expandedDecisionId === id ? null : id;
      render();
      return;
    }

    // Copy token helper
    const copyBtn = target.closest<HTMLElement>('[data-copy-token]');
    if (copyBtn) {
      const val = copyBtn.dataset.copyToken || '';
      navigator.clipboard?.writeText(val).catch(() => {});
      showToast(`Copied: ${val.slice(0, 48)}`);
      return;
    }

    // Lightbox & Presentation
    const openLb = target.closest<HTMLElement>('[data-open-lightbox]');
    if (openLb) {
      lightboxEvId = openLb.dataset.openLightbox || null;
      render();
      return;
    }
    if (target.closest('[data-close-lightbox]') && (!target.closest('[data-stop-prop]') || target.closest('.sc-close-btn'))) {
      lightboxEvId = null;
      render();
      return;
    }
    if (target.closest('[data-close-present]')) {
      presentOpen = false;
      render();
      return;
    }
    const pStep = target.closest<HTMLElement>('[data-present-step]');
    if (pStep) {
      presentIdx = Math.max(0, Math.min(state.indeedDeck.length - 1, presentIdx + (Number(pStep.dataset.presentStep) || 0)));
      render();
      return;
    }
    const pJump = target.closest<HTMLElement>('[data-present-jump]');
    if (pJump) {
      presentIdx = Number(pJump.dataset.presentJump) || 0;
      render();
      return;
    }
    if (target.closest('[data-download-md]')) {
      downloadMarkdown();
      return;
    }

    // Admin-only handlers
    if (!isAdmin) return;

    if (target.closest('[data-close-studio]') && (!target.closest('[data-stop-prop]') || target.closest('.sc-close-btn'))) {
      studioOpen = false;
      render();
      return;
    }
    const stTab = target.closest<HTMLElement>('[data-studio-tab]');
    if (stTab) {
      studioTab = (stTab.dataset.studioTab as typeof studioTab) || 'ai';
      render();
      return;
    }
    const critiqueBtn = target.closest<HTMLElement>('[data-critique-dec]');
    if (critiqueBtn) {
      const id = critiqueBtn.dataset.critiqueDec!;
      const dec = state.decisions.find((d) => d.id === id);
      if (dec) {
        await withBusy('Generating Gemini UX critique…', async () => {
          await api('/decisions/suggest', { method: 'POST', body: JSON.stringify({ id: dec.id, feature: dec.feature || dec.title, problem: dec.problem, originalDecision: dec.originalDecision }) });
          await refreshState();
          expandedDecisionId = id;
          showToast('Gemini critique saved.');
        });
      }
      return;
    }
    if (target.closest('[data-run-analysis]')) {
      await withBusy('Running live Gemini Product Analysis…', async () => {
        await api('/analyze', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('AI Product Analysis updated.');
      });
      return;
    }
    if (target.closest('[data-build-deck]')) {
      await withBusy('Regenerating 14-slide deck…', async () => {
        await api('/indeed-deck', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('14-slide deck refreshed.');
      });
      return;
    }
    if (target.closest('[data-ai-organize]')) {
      await withBusy('Organizing evidence with Gemini…', async () => {
        await api('/evidence/organize', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('Evidence organized.');
      });
      return;
    }
    if (target.closest('[data-refresh-state]')) {
      await withBusy('Refreshing Cloudflare D1 metrics…', async () => {
        await refreshState();
        showToast('Live D1 metrics refreshed.');
      });
      return;
    }
    if (target.closest('[data-ai-draft-current]')) {
      const notes = (document.getElementById('ux-ed-notes') as HTMLTextAreaElement | null)?.value ?? '';
      await withBusy(`Drafting "${editorSlug}" with Gemini…`, async () => {
        await api('/generate-section', { method: 'POST', body: JSON.stringify({ slug: editorSlug, authorNotes: notes }) });
        await refreshState();
        showToast('Section updated by Gemini.');
      });
      return;
    }
    if (target.closest('[data-save-copy-current]')) {
      const existing = { ...(state.sections[editorSlug]?.content ?? {}) };
      const headline = (document.getElementById('ux-ed-headline') as HTMLInputElement | null)?.value.trim() ?? '';
      const summary = (document.getElementById('ux-ed-summary') as HTMLTextAreaElement | null)?.value.trim() ?? '';
      const authorNotes = (document.getElementById('ux-ed-notes') as HTMLTextAreaElement | null)?.value.trim() ?? '';
      const status = ((document.getElementById('ux-editor-status') as HTMLSelectElement | null)?.value ?? 'needs_review') as SectionStatus;
      if (headline) existing.headline = headline;
      if (editorSlug === 'analysis') existing.whatItDoes = summary;
      else existing.summary = summary;
      existing.authorNotes = authorNotes;
      await withBusy('Saving to D1…', async () => {
        await api('/section', { method: 'PUT', body: JSON.stringify({ slug: editorSlug, status, content: existing }) });
        await refreshState();
        showToast('Saved to D1.');
      });
      return;
    }
    const delEv = target.closest<HTMLElement>('[data-delete-ev]');
    if (delEv) {
      await withBusy('Deleting evidence…', async () => {
        await api(`/evidence?id=${encodeURIComponent(delEv.dataset.deleteEv!)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Evidence deleted.');
      });
      return;
    }
    const delMet = target.closest<HTMLElement>('[data-delete-metric]');
    if (delMet) {
      await withBusy('Removing metric…', async () => {
        await api(`/metrics?id=${encodeURIComponent(delMet.dataset.deleteMetric!)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Metric removed.');
      });
      return;
    }
    const delFig = target.closest<HTMLElement>('[data-delete-figma]');
    if (delFig) {
      await withBusy('Removing Figma link…', async () => {
        await api(`/figma?id=${encodeURIComponent(delFig.dataset.deleteFigma!)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Figma link removed.');
      });
      return;
    }
    const openAn = target.closest<HTMLElement>('[data-open-annot]');
    if (openAn) {
      annotatingEvId = openAn.dataset.openAnnot || null;
      studioOpen = false;
      render();
      return;
    }
    if (target.closest('[data-close-annot]') && (!target.closest('[data-stop-prop]') || target.closest('.sc-close-btn'))) {
      annotatingEvId = null;
      render();
      return;
    }
    const stage = target.closest<HTMLElement>('#sc-annot-stage');
    if (stage && annotatingEvId && !target.closest('.sc-pin')) {
      const ev = state.evidence.find((x) => x.id === annotatingEvId);
      if (ev) {
        const rect = stage.getBoundingClientRect();
        ev.annotations.push({
          id: `pin_${Date.now().toString(36)}`,
          x: Math.max(2, Math.min(98, Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10)),
          y: Math.max(2, Math.min(98, Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10)),
          label: `Callout ${ev.annotations.length + 1}`,
          note: '',
        });
        render();
      }
      return;
    }
    const remPin = target.closest<HTMLElement>('[data-remove-pin]');
    if (remPin && annotatingEvId) {
      const ev = state.evidence.find((x) => x.id === annotatingEvId);
      if (ev) {
        ev.annotations.splice(Number(remPin.dataset.removePin), 1);
        render();
      }
      return;
    }
    const savePins = target.closest<HTMLElement>('[data-save-pins]');
    if (savePins) {
      const ev = state.evidence.find((x) => x.id === savePins.dataset.savePins);
      if (ev) {
        await withBusy('Saving pin annotations…', async () => {
          await api('/evidence', { method: 'POST', body: JSON.stringify(ev) });
          annotatingEvId = null;
          await refreshState();
          showToast('Annotations saved.');
        });
      }
    }
  });

  // Live input handlers
  root.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement | HTMLTextAreaElement;
    if (t.id === 'mv-type-input') {
      typeSampleText = t.value || 'Find visa-sponsored tech roles worldwide.';
      root.querySelectorAll<HTMLElement>('.mv-type-preview').forEach((el) => {
        el.textContent = el.classList.contains('tp-mono') ? `${typeSampleText} · €95,000 · 3h ago` : typeSampleText;
      });
      return;
    }
    if (t.id === 'mv-pop-salary') {
      popupSalary = Number(t.value) || 68000;
      render();
      return;
    }
    if (t.classList.contains('mv-ba-slider')) {
      baSplit = Number(t.value) || 50;
      const clip = root.querySelector<HTMLElement>('.mv-ba-clip');
      const line = root.querySelector<HTMLElement>('.mv-ba-line');
      if (clip) clip.style.clipPath = `inset(0 ${100 - baSplit}% 0 0)`;
      if (line) line.style.left = `${baSplit}%`;
      return;
    }
    if (t.id === 'sb-query') {
      sbQuery = t.value;
      const pos = t.selectionStart ?? t.value.length;
      render();
      const el = document.getElementById('sb-query') as HTMLInputElement | null;
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
      return;
    }
    if (isAdmin && t.dataset.pinField && annotatingEvId) {
      const ev = state.evidence.find((x) => x.id === annotatingEvId);
      const idx = Number(t.dataset.pinIdx);
      if (ev && ev.annotations[idx]) ev.annotations[idx][t.dataset.pinField as 'label' | 'note'] = t.value;
    }
  });

  // Change handlers
  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
    if (t.dataset.jcProp) {
      const p = t.dataset.jcProp;
      const checked = (t as HTMLInputElement).checked;
      if (p === 'visa') jcVisa = checked;
      if (p === 'salary') jcSalary = checked;
      if (p === 'notch') jcNotch = checked;
      if (p === 'isNew') jcNew = checked;
      if (p === 'dark') jcDark = checked;
      render();
      return;
    }
    if (t.id === 'mv-pop-country') {
      popupCountry = t.value;
      render();
      return;
    }
    if (t.id === 'sb-country') {
      sbCountry = t.value;
      render();
      return;
    }
    if (t.id === 'sb-days') {
      sbDays = Number(t.value) || 0;
      render();
      return;
    }
    if (isAdmin && t.id === 'ux-editor-slug') {
      editorSlug = t.value;
      render();
    }
  });

  // Admin form submits
  root.addEventListener('submit', async (e) => {
    if (!isAdmin) return;
    const form = e.target as HTMLFormElement;
    if (form.id === 'ux-evidence-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const primaryFile = (form.querySelector<HTMLInputElement>('[name="primaryFile"]')?.files ?? [])[0];
      const beforeFile = (form.querySelector<HTMLInputElement>('[name="beforeFile"]')?.files ?? [])[0];
      await withBusy('Uploading evidence…', async () => {
        const fileData = primaryFile ? await readFileAsDataUrl(primaryFile) : '';
        const beforeData = beforeFile ? await readFileAsDataUrl(beforeFile) : '';
        await api('/evidence', {
          method: 'POST',
          body: JSON.stringify({
            title: fd.get('title'),
            description: fd.get('description'),
            category: fd.get('category'),
            evidenceType: fd.get('category'),
            sourceUrl: fd.get('sourceUrl'),
            sectionSlug: fd.get('sectionSlug'),
            verificationStatus: 'verified',
            evidenceDate: new Date().toISOString().slice(0, 10),
            fileData,
            beforeData,
            annotations: [],
          }),
        });
        await refreshState();
        showToast('Evidence uploaded.');
      });
      return;
    }
    if (form.id === 'ux-metric-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Saving metric…', async () => {
        await api('/metrics', {
          method: 'POST',
          body: JSON.stringify({ name: fd.get('name'), value: fd.get('value'), unit: fd.get('unit'), dateRange: fd.get('dateRange'), source: fd.get('source') }),
        });
        await refreshState();
        showToast('Metric saved.');
      });
      return;
    }
    if (form.id === 'ux-figma-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Linking Figma…', async () => {
        await api('/figma', {
          method: 'POST',
          body: JSON.stringify({ figmaUrl: fd.get('figmaUrl'), fileName: fd.get('fileName'), componentName: fd.get('componentName'), sectionSlug: 'design_system' }),
        });
        await refreshState();
        showToast('Figma file linked.');
      });
    }
  });

  document.addEventListener('keydown', (e) => {
    if (presentOpen) {
      if (e.key === 'ArrowRight') {
        presentIdx = Math.min(state.indeedDeck.length - 1, presentIdx + 1);
        render();
      } else if (e.key === 'ArrowLeft') {
        presentIdx = Math.max(0, presentIdx - 1);
        render();
      } else if (e.key === 'Escape') {
        presentOpen = false;
        render();
      }
      return;
    }
    if (e.key === 'Escape' && (activeDemoPopup || studioOpen || lightboxEvId || annotatingEvId)) {
      activeDemoPopup = null;
      studioOpen = false;
      lightboxEvId = null;
      annotatingEvId = null;
      render();
    }
  });

  render();
}
