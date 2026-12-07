// MadeVisa — Continuous Art-Directed UX Case Study & Digital Brand Showcase
// One long scrollable presentation (Chapters 01–11) + Live MadeVisa product previews +
// Interactive Search Sandbox + Visual Brand Guidelines + Before/After Slider +
// Slide-Over Studio Drawer preserving 100% of Gemini AI, D1 persistence, Evidence Library, Figma & PDF export.

type SectionStatus = 'analyzed' | 'evidence_available' | 'needs_review' | 'missing_evidence' | 'ready';
type Annotation = { id: string; x: number; y: number; label: string; note: string };

type EvidenceItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  evidenceType: string;
  sourceUrl: string;
  fileMime: string;
  fileData: string;
  beforeData: string;
  annotations: Annotation[];
  relatedFeature: string;
  sectionSlug: string;
  verificationStatus: string;
  evidenceDate: string;
  createdAt: string;
};

type DesignDecision = {
  id: string;
  title: string;
  feature: string;
  problem: string;
  originalDecision: string;
  alternatives: string;
  rationale: string;
  improvements: string;
  beforeEvidenceId: string;
  afterEvidenceId: string;
  aiSuggestions: string;
  status: SectionStatus;
  createdAt: string;
  updatedAt: string;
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

type FigmaLink = {
  id: string;
  fileKey: string;
  fileName: string;
  figmaUrl: string;
  frameName: string;
  sectionSlug: string;
  componentName: string;
  thumbnailUrl: string;
  status: string;
  notes: string;
  createdAt: string;
};

type StoredSection = {
  slug: string;
  title: string;
  status: SectionStatus;
  content: Record<string, any>;
  aiGenerated: boolean;
  updatedAt: string;
};

type IndeedSlide = {
  number: number;
  title: string;
  subtitle: string;
  headline: string;
  bullets: string[];
  evidenceCue: string;
  speakerNotes: string;
  tag: 'Verified' | 'Hypothesis' | 'Proposed';
};

type WorkspaceState = {
  inventory: any;
  sectionMeta: { slug: string; tabId: string; title: string; shortTitle: string; description: string; defaultStatus: SectionStatus }[];
  liveMetrics: any;
  sections: Record<string, StoredSection>;
  evidence: EvidenceItem[];
  decisions: DesignDecision[];
  manualMetrics: ManualMetric[];
  figmaLinks: FigmaLink[];
  indeedDeck: IndeedSlide[];
  indeedDeckUpdatedAt: string;
  indeedDeckAiGenerated: boolean;
  completeness: number;
  missingEvidenceChecklist: { id: string; label: string; done: boolean; sectionSlug: string }[];
  capabilities: { geminiConfigured: boolean; figmaConfigured: boolean; databaseType: string };
};

const BRAND_EMBLEM = '/assets/aistudio/Multicolored_Twisted_Loop_Emblem_1_ce7a51d1.png';

const CHAPTERS = [
  { num: '01', id: 'ch-01', label: 'The Vision' },
  { num: '02', id: 'ch-02', label: 'The Problem' },
  { num: '03', id: 'ch-03', label: 'Product Strategy' },
  { num: '04', id: 'ch-04', label: 'Architecture' },
  { num: '05', id: 'ch-05', label: 'Job Discovery' },
  { num: '06', id: 'ch-06', label: 'Search & Filtering' },
  { num: '07', id: 'ch-07', label: 'Candidate UX' },
  { num: '08', id: 'ch-08', label: 'Design System' },
  { num: '09', id: 'ch-09', label: 'Implementation' },
  { num: '10', id: 'ch-10', label: 'Results & Metrics' },
  { num: '11', id: 'ch-11', label: 'Future Opportunities' },
] as const;

const LIVE_SCREENS = [
  { id: 'home', label: 'Homepage Board', path: '/', caption: 'Direct-to-jobs board · Live 24h counter, equal-height search & filters, notched freshness cards.' },
  { id: 'visa', label: 'Visa Sponsorship Hub', path: '/jobs/visa-sponsorship', caption: 'Visa Strip cards mapping each sponsored role to its national work visa & PR pathway.' },
  { id: 'market', label: 'Job Market Intelligence', path: '/job-market', caption: 'Calm solid infographics tracking live hiring velocity, countries & sponsorship rates.' },
  { id: 'visas', label: 'Work Visa Guides', path: '/destinations', caption: '21 structured country work-visa directories paired directly with live sponsored jobs.' },
  { id: 'cv', label: 'In-Browser CV Match', path: '/cv-match', caption: '100% browser-local PDF/DOCX/ODT skill matcher with zero file uploads.' },
] as const;

const DEMO_SANDBOX_JOBS = [
  { title: 'Senior Product Designer — Search', company: 'Elastic', city: 'Berlin', country: 'DE', countryName: 'Germany', visa: true, remote: true, salary: '€95k–€130k', hoursAgo: 3, route: 'EU Blue Card' },
  { title: 'Staff UX Designer — Candidate Discovery', company: 'Adyen', city: 'Amsterdam', country: 'NL', countryName: 'Netherlands', visa: true, remote: false, salary: '€105k–€138k', hoursAgo: 5, route: 'Highly Skilled Migrant' },
  { title: 'Design Systems Engineer', company: 'Linear-scale FinTech', city: 'Zürich', country: 'CH', countryName: 'Switzerland', visa: true, remote: false, salary: 'CHF 145k', hoursAgo: 18, route: 'B Work Permit' },
  { title: 'Frontend Staff Engineer (TypeScript)', company: 'Stripe', city: 'Dublin', country: 'IE', countryName: 'Ireland', visa: true, remote: true, salary: '€120k–€155k', hoursAgo: 26, route: 'Critical Skills Permit' },
  { title: 'Product Designer — Core Marketplace', company: 'Wise', city: 'London', country: 'GB', countryName: 'United Kingdom', visa: true, remote: false, salary: '£88k–£112k', hoursAgo: 52, route: 'Skilled Worker Visa' },
  { title: 'UX Researcher — International Growth', company: 'N26', city: 'Barcelona', country: 'ES', countryName: 'Spain', visa: false, remote: true, salary: '', hoursAgo: 96, route: 'Highly Qualified Permit' },
];

const BRAND_PALETTE = [
  { name: 'Electric Cobalt', hex: '#1951FC', role: 'Primary brand action, links & active focus', darkText: false },
  { name: 'Obsidian Ink', hex: '#0A0A0C', role: 'Primary display typography & dark canvas', darkText: false },
  { name: 'Emerald Signal', hex: '#059669', role: 'Live 24h velocity & verified sponsorship', darkText: false },
  { name: 'Urgency Crimson', hex: '#DC2626', role: 'NEW (<6h) freshness marker in light & dark', darkText: false },
  { name: 'Studio Violet', hex: '#6D28D9', role: 'Candidate experience & editorial contrast', darkText: false },
  { name: 'Warm Alabaster', hex: '#FAF8F4', role: 'Editorial monograph surface & reading calm', darkText: true },
  { name: 'Solar Amber', hex: '#F59E0B', role: 'Hypothesis & concept distinction highlight', darkText: true },
];

const BRAND_GRADIENTS = [
  { name: 'Midnight Horizon', css: 'linear-gradient(135deg, #070913 0%, #162454 55%, #1951FC 100%)', usage: 'Hero cover & keynote spreads' },
  { name: 'Emerald Current', css: 'linear-gradient(135deg, #04251D 0%, #059669 100%)', usage: 'Search & live freshness systems' },
  { name: 'Ultraviolet Flow', css: 'linear-gradient(135deg, #1A1038 0%, #6D28D9 65%, #BE185D 100%)', usage: 'Candidate journey & CV intelligence' },
  { name: 'Sunrise Coral', css: 'linear-gradient(135deg, #9A3412 0%, #EA580C 52%, #E11D48 100%)', usage: 'Future experiments & callouts' },
];

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const fmt = (n: number) => (Number(n) || 0).toLocaleString('en-US');
const norm = (s: string) => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const root = document.getElementById('ux-app');
const bootstrapEl = document.getElementById('ux-bootstrap');

if (root && bootstrapEl) {
  let state: WorkspaceState = JSON.parse(bootstrapEl.textContent || '{}');
  const isAdmin = root.dataset.mode === 'admin';
  const pdfHref = isAdmin ? '/admin/ux-case-study/export/indeed-pdf' : '/ux-case-study/export/indeed-pdf';

  // Interactive Presentation State
  let activeTier: 'all' | 'live' | 'previous' | 'planned' = 'all';
  let activeArchIdx = 0;
  let activeLiveScreen = 0;
  let liveViewport: 'desktop' | 'tablet' | 'mobile' = 'desktop';
  let activeJourneyIdx = 0;
  let activeGridCols: 12 | 8 | 4 = 12;
  let baSplit = 52;
  let expandedDecisionId: string | null = null;

  // Interactive Search Sandbox State
  let sbQuery = '';
  let sbCountry = '';
  let sbVisa = false;
  let sbRemote = false;
  let sbSalary = false;
  let sbDays = 0;

  // Modals, Lightbox, Annotator, Presentation & Studio Drawer
  let studioOpen = false;
  let studioTab: 'ai' | 'evidence' | 'metrics' | 'figma' | 'editor' = 'ai';
  let editorSlug = 'overview';
  let presentOpen = false;
  let presentIdx = 0;
  let lightboxEvId: string | null = null;
  let annotatingEvId: string | null = null;

  let busyMessage: string | null = null;
  let toast: { text: string; tone: 'ok' | 'err' } | null = null;
  let toastTimer = 0;

  function showToast(text: string, tone: 'ok' | 'err' = 'ok') {
    toast = { text, tone };
    clearTimeout(toastTimer);
    render();
    toastTimer = window.setTimeout(() => {
      toast = null;
      render();
    }, 4500);
  }

  async function api<T = any>(path: string, opts: RequestInit = {}): Promise<T> {
    const res = await fetch(`/admin/api/ux${path}`, {
      headers: { 'Content-Type': 'application/json', ...(opts.headers ?? {}) },
      ...opts,
    });
    const data = (await res.json().catch(() => ({ error: `HTTP ${res.status}` }))) as Record<string, unknown>;
    if (!res.ok) throw new Error(String(data?.error || `Request failed (${res.status})`));
    return data as T;
  }

  async function refreshState() {
    state = await api<WorkspaceState>('/state', { method: 'GET' });
    render();
  }

  async function withBusy(label: string, fn: () => Promise<void>) {
    busyMessage = label;
    render();
    try {
      await fn();
    } catch (err) {
      showToast(err instanceof Error ? err.message : String(err), 'err');
    } finally {
      busyMessage = null;
      render();
    }
  }

  function readFileAsDataUrl(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      if (file.size > 2 * 1024 * 1024) {
        reject(new Error('File exceeds 2 MB limit. Please compress or resize before uploading.'));
        return;
      }
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result ?? ''));
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
  }

  function downloadMarkdown() {
    const t = state.liveMetrics.totals;
    const lines: string[] = [
      '# MadeVisa — UX Case Study & Design Showcase (Indeed Portfolio)',
      '',
      `> Exported ${new Date().toISOString().slice(0, 10)} · Verified Live D1 Supply: ${fmt(t.liveJobs)} jobs · ${fmt(t.visaJobs)} visa-sponsored · ${fmt(t.companies)} employers · ${fmt(t.countries)} countries.`,
      '',
    ];
    for (const s of state.indeedDeck) {
      lines.push(`## ${String(s.number).padStart(2, '0')}. ${s.title} (${s.tag})`);
      lines.push(`*${s.subtitle}*`);
      lines.push('');
      lines.push(`**${s.headline}**`);
      lines.push('');
      for (const b of s.bullets) lines.push(`- ${b}`);
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'MadeVisa-UX-Case-Study-Indeed.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast('Downloaded Markdown case study.');
  }

  // ---------------------------------------------------------------------------
  // Chapter Builders (01 through 11 + Hero Cover)
  // ---------------------------------------------------------------------------

  function renderHero(): string {
    const ov = state.sections.overview?.content ?? {};
    const t = state.liveMetrics.totals;

    return `
      <section class="sc-hero" id="top">
        <div class="sc-container sc-hero-grid">
          <div class="sc-hero-copy">
            <div class="sc-hero-meta">
              <span>UX Case Study &amp; Brand Showcase</span>
              <span aria-hidden="true">·</span>
              <span>Prepared for Indeed UX/UI Design</span>
            </div>
            <h1 class="sc-hero-title">Designing cross-border job discovery without friction.</h1>
            <p class="sc-hero-lead">${esc(ov.summary || 'MadeVisa is an international job discovery platform, work-visa directory, and browser-local CV matcher — designed and engineered end-to-end.')}</p>
            <div class="sc-hero-actions">
              <a href="#ch-05" class="sc-cta sc-cta-bright">Explore Live Product ↓</a>
              <button type="button" class="sc-cta sc-cta-outline" data-global-present>Launch 14-Slide Deck</button>
              ${isAdmin ? '<button type="button" class="sc-cta sc-cta-subtle" data-open-studio="ai">Run Gemini Analysis</button>' : `<a href="${pdfHref}" target="_blank" rel="noopener" class="sc-cta sc-cta-subtle">Export Visual PDF ↗</a>`}
            </div>
          </div>

          <div class="sc-hero-stage" aria-label="Live MadeVisa Product Preview">
            <div class="sc-hero-emblem-ring">
              <img src="${BRAND_EMBLEM}" alt="MadeVisa multicolored loop emblem" width="68" height="68" referrerpolicy="no-referrer">
              <div>
                <strong>madevisa.com</strong>
                <span>Live Production Interface</span>
              </div>
            </div>
            <div class="sc-device-browser">
              <div class="sc-browser-bar">
                <span class="sc-browser-url">madevisa.com</span>
                <a href="/" target="_blank" rel="noopener" class="sc-browser-open">Open live ↗</a>
              </div>
              <div class="sc-iframe-shell">
                <iframe src="/" title="Live MadeVisa Homepage" loading="lazy" tabindex="-1"></iframe>
              </div>
            </div>
          </div>
        </div>

        <div class="sc-container sc-hero-strip">
          <div class="sc-strip-item">
            <span class="sc-strip-num">${t.liveJobs > 0 ? fmt(t.liveJobs) : 'Live D1'}</span>
            <span class="sc-strip-label">Indexed jobs · Verified live database</span>
          </div>
          <div class="sc-strip-item">
            <span class="sc-strip-num">3,000+</span>
            <span class="sc-strip-label">Career pages crawled · Earlier full platform</span>
          </div>
          <div class="sc-strip-item">
            <span class="sc-strip-num">300+</span>
            <span class="sc-strip-label">Organic candidate signups · Historical milestone</span>
          </div>
          <div class="sc-strip-item">
            <span class="sc-strip-num">21</span>
            <span class="sc-strip-label">Structured country work-visa guides · Live</span>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter01Vision(): string {
    const ov = state.sections.overview?.content ?? {};
    return `
      <section class="sc-chapter sc-theme-paper" id="ch-01">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">01</span>
            <div class="sc-ch-meta">
              <span>The Vision</span>
              <span aria-hidden="true">·</span>
              <span>End-to-End Product Ownership</span>
            </div>
          </div>

          <div class="sc-split-asym">
            <div>
              <h2 class="sc-display">One open window into global careers and work visas.</h2>
              <p class="sc-editorial-quote">“Finding a job in another country shouldn’t require creating ten accounts just to discover whether an employer sponsors visas.”</p>
              <p class="sc-body-lg">${esc(ov.roleAndOwnership || 'Designed and built solo from zero to production: information architecture, visual design system, client-side search engine, browser-local CV matching, programmatic country SEO, and Cloudflare D1 data pipelines.')}</p>
              ${isAdmin ? '<button type="button" class="sc-inline-edit" data-edit-slug="overview">Edit Vision &amp; Overview in Studio →</button>' : ''}
            </div>

            <div class="sc-vision-art">
              <div class="sc-emblem-poster">
                <img src="${BRAND_EMBLEM}" alt="MadeVisa sculptural emblem" width="190" height="190" referrerpolicy="no-referrer">
                <div class="sc-poster-word">madevisa</div>
                <div class="sc-poster-sub">Direct employer ATS · Zero login walls · 100% browser-local CV fit</div>
              </div>
              <div class="sc-vision-pillars">
                <div><strong>Radical Speed</strong><span>First paint straight to live jobs — no marketing hero blocking discovery.</span></div>
                <div><strong>Visa Transparency</strong><span>Surface explicit sponsorship and national visa routes beside every role.</span></div>
                <div><strong>Candidate Privacy</strong><span>CV parsing runs locally in the browser; resumes never touch a server.</span></div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter02Problem(): string {
    const t = state.liveMetrics.totals;
    const unstatedPct = t.liveJobs ? Math.round((t.visaUnstated / t.liveJobs) * 100) : 74;

    return `
      <section class="sc-chapter sc-theme-crimson" id="ch-02">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">02</span>
            <div class="sc-ch-meta">
              <span>The Problem</span>
              <span aria-hidden="true">·</span>
              <span>Why International Job Search Breaks Down</span>
            </div>
          </div>

          <h2 class="sc-display">Cross-border candidates lose weeks to hidden eligibility and stale feeds.</h2>

          <div class="sc-problem-grid">
            <article class="sc-problem-card">
              <div class="sc-big-icon" aria-hidden="true">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 8v5"/><circle cx="12" cy="16.5" r=".7" fill="currentColor"/></svg>
              </div>
              <div class="sc-problem-stat">${unstatedPct}%</div>
              <h3>Sponsorship Ambiguity</h3>
              <p>Most employer job ads never state whether relocation or visa sponsorship is supported — forcing international candidates to guess or apply blind.</p>
              <span class="sc-proof-line">${t.liveJobs ? `Verified in D1: ${fmt(t.visaUnstated)} of ${fmt(t.liveJobs)} live jobs leave visa policy unstated` : 'Verified via live ATS ingestion schema'}</span>
            </article>

            <article class="sc-problem-card">
              <div class="sc-big-icon" aria-hidden="true">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>
              </div>
              <div class="sc-problem-stat">6h</div>
              <h3>Freshness Anxiety</h3>
              <p>On global boards, roles reposted for months look identical to roles opened two hours ago. Early applicants need immediate visual freshness hierarchy.</p>
              <span class="sc-proof-line">Design response: solid black 3h/2d notch + 6-hour NEW indicator</span>
            </article>

            <article class="sc-problem-card">
              <div class="sc-big-icon" aria-hidden="true">
                <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="11" width="16" height="9" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>
              </div>
              <div class="sc-problem-stat">0</div>
              <h3>Account &amp; Paywall Fatigue</h3>
              <p>Traditional relocation boards gate basic filtering behind sign-up walls or subscriptions before candidates can even validate job relevance.</p>
              <span class="sc-proof-line">Design response: open board with direct links to employer ATS portals</span>
            </article>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter03Strategy(): string {
    const tiers = state.inventory.productTiers ?? { live: [], previous: [], planned: [] };
    const showLive = activeTier === 'all' || activeTier === 'live';
    const showPrev = activeTier === 'all' || activeTier === 'previous';
    const showPlan = activeTier === 'all' || activeTier === 'planned';

    return `
      <section class="sc-chapter sc-theme-cobalt" id="ch-03">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">03</span>
            <div class="sc-ch-meta">
              <span>Product Strategy &amp; Evolution</span>
              <span aria-hidden="true">·</span>
              <span>Radical Clarity Between Live, Historical &amp; Planned</span>
            </div>
          </div>

          <div class="sc-strategy-top">
            <h2 class="sc-display">Honest scope mapping across three product horizons.</h2>
            <div class="sc-seg" role="tablist" aria-label="Filter product scope tiers">
              <button type="button" class="${activeTier === 'all' ? 'is-on' : ''}" data-tier="all">All Horizons</button>
              <button type="button" class="${activeTier === 'live' ? 'is-on' : ''}" data-tier="live">Live Product</button>
              <button type="button" class="${activeTier === 'previous' ? 'is-on' : ''}" data-tier="previous">Previously Implemented</button>
              <button type="button" class="${activeTier === 'planned' ? 'is-on' : ''}" data-tier="planned">Conceptual / Planned</button>
            </div>
          </div>

          <div class="sc-tier-columns">
            ${
              showLive
                ? `<div class="sc-tier-col tier-live">
                    <div class="sc-tier-kicker">LIVE PRODUCT · VERIFIED ON MADEVISA.COM</div>
                    <h3>Shipped &amp; Active Today</h3>
                    <ul>
                      ${tiers.live.map((x: any) => `<li><strong>${esc(x.title)}</strong><span>${esc(x.desc)}</span></li>`).join('')}
                    </ul>
                  </div>`
                : ''
            }
            ${
              showPrev
                ? `<div class="sc-tier-col tier-prev">
                    <div class="sc-tier-kicker">PREVIOUSLY IMPLEMENTED FUNCTIONALITY</div>
                    <h3>Earlier Full-Platform Architecture</h3>
                    <ul>
                      ${tiers.previous.map((x: any) => `<li><strong>${esc(x.title)}</strong><span>${esc(x.desc)}</span></li>`).join('')}
                    </ul>
                  </div>`
                : ''
            }
            ${
              showPlan
                ? `<div class="sc-tier-col tier-plan">
                    <div class="sc-tier-kicker">CONCEPTUAL OR PLANNED FUNCTIONALITY</div>
                    <h3>Next-Horizon Experiments</h3>
                    <ul>
                      ${tiers.planned.map((x: any) => `<li><strong>${esc(x.title)}</strong><span>${esc(x.desc)}</span></li>`).join('')}
                    </ul>
                  </div>`
                : ''
            }
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter04Architecture(): string {
    const nodes: any[] = state.inventory.architecturePipeline ?? [];
    const selected = nodes[activeArchIdx] ?? nodes[0];
    const icons = [
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 20V10"/></svg>',
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/></svg>',
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 6h16M7 12h10M10 18h4"/></svg>',
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/></svg>',
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="8" height="7" rx="1.5"/><rect x="13" y="4" width="8" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/></svg>',
      '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="4"/><path d="M5 20c1.5-3.5 4.2-5 7-5s5.5 1.5 7 5"/></svg>',
    ];

    return `
      <section class="sc-chapter sc-theme-ink" id="ch-04">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">04</span>
            <div class="sc-ch-meta">
              <span>System Architecture</span>
              <span aria-hidden="true">·</span>
              <span>Verified End-to-End Data Flow</span>
            </div>
          </div>

          <h2 class="sc-display">Engineered for sub-second discovery at edge scale.</h2>
          <p class="sc-lead-muted">Click any stage in the verified production pipeline to inspect how employer career pages become an instant candidate experience.</p>

          <div class="sc-pipeline" role="list">
            ${nodes
              .map(
                (n, idx) => `
                <button type="button" class="sc-pipe-node ${idx === activeArchIdx ? 'is-active' : ''}" data-arch-idx="${idx}">
                  <div class="sc-pipe-top">
                    <span class="sc-pipe-step">${esc(n.step)}</span>
                    <span class="sc-pipe-ico">${icons[idx] ?? icons[0]}</span>
                  </div>
                  <strong>${esc(n.title)}</strong>
                  <small>${esc(n.tier)}</small>
                </button>
                ${idx < nodes.length - 1 ? '<span class="sc-pipe-arrow" aria-hidden="true">→</span>' : ''}
              `
              )
              .join('')}
          </div>

          ${
            selected
              ? `<div class="sc-pipe-detail">
                  <div class="sc-pipe-detail-left">
                    <span class="sc-mono-kicker">Stage ${esc(selected.step)} · ${esc(selected.tier)}</span>
                    <h3>${esc(selected.title)}</h3>
                    <p>${esc(selected.summary)}</p>
                  </div>
                  <div class="sc-pipe-detail-right">
                    <span class="sc-mono-kicker">Architectural Rationale &amp; Code Reference</span>
                    <p>${esc(selected.detail)}</p>
                    <code class="sc-code-ref">${esc(selected.codeRef)}</code>
                  </div>
                </div>`
              : ''
          }
        </div>
      </section>
    `;
  }

  function renderChapter05Discovery(): string {
    const scr = LIVE_SCREENS[activeLiveScreen] ?? LIVE_SCREENS[0];

    return `
      <section class="sc-chapter sc-theme-white" id="ch-05">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">05</span>
            <div class="sc-ch-meta">
              <span>Job Discovery · The Live Product</span>
              <span aria-hidden="true">·</span>
              <span>Interactive Production Showcase</span>
            </div>
          </div>

          <div class="sc-discovery-head">
            <div>
              <h2 class="sc-display">The product is the hero.</h2>
              <p class="sc-body-lg">Switch screens and viewports below to inspect the real, live MadeVisa interfaces running on Cloudflare Workers today.</p>
            </div>
            <div class="sc-viewport-switch" role="group" aria-label="Viewport size">
              <button type="button" class="${liveViewport === 'desktop' ? 'is-on' : ''}" data-vp="desktop">Desktop 1440</button>
              <button type="button" class="${liveViewport === 'tablet' ? 'is-on' : ''}" data-vp="tablet">Tablet 820</button>
              <button type="button" class="${liveViewport === 'mobile' ? 'is-on' : ''}" data-vp="mobile">Mobile 390</button>
            </div>
          </div>

          <div class="sc-screen-tabs" role="tablist">
            ${LIVE_SCREENS.map(
              (s, i) => `<button type="button" class="${i === activeLiveScreen ? 'is-on' : ''}" data-live-screen="${i}">${esc(s.label)}</button>`
            ).join('')}
          </div>

          <div class="sc-live-stage vp-${liveViewport}">
            <div class="sc-stage-chrome">
              <span class="sc-stage-url">madevisa.com${esc(scr.path)}</span>
              <span class="sc-stage-cap">${esc(scr.caption)}</span>
              <a href="${esc(scr.path)}" target="_blank" rel="noopener">Open full screen ↗</a>
            </div>
            <div class="sc-stage-frame">
              <iframe src="${esc(scr.path)}" title="Live MadeVisa — ${esc(scr.label)}" loading="lazy"></iframe>
            </div>
          </div>

          <div class="sc-anatomy-grid">
            <div class="sc-anatomy-visual">
              <span class="sc-mono-kicker">Card Anatomy · Verified Live Component</span>
              <div class="sc-hero-jobcard">
                <div class="sc-card-notch"><b>3h</b><small>ago</small></div>
                <div class="sc-card-flags">
                  <span class="sc-badge-red">NEW</span>
                  <span class="sc-badge-blue">VISA</span>
                  <span class="sc-badge-green">REMOTE</span>
                </div>
                <h3>Senior Product Designer — Search</h3>
                <p class="sc-card-co">Elastic · Berlin, Germany · remote</p>
                <div class="sc-card-foot">
                  <span class="sc-card-cta">View role</span>
                  <span class="sc-card-copy">Copy link</span>
                </div>
              </div>
            </div>

            <div class="sc-anatomy-notes">
              <div class="sc-note-item"><span>01</span><div><strong>Circular Freshness Notch</strong><p>Solid black circle with crisp white relative time (3h / 2d ago) anchors freshness scanning in milliseconds.</p></div></div>
              <div class="sc-note-item"><span>02</span><div><strong>Full-Card Hit Target</strong><p>Entire card surface navigates to the role while preserving secondary copy-link precision.</p></div></div>
              <div class="sc-note-item"><span>03</span><div><strong>Visa Strip Extension</strong><p>On /jobs/visa-sponsorship, cards expand with the country’s required work visa, validity, and PR route.</p></div></div>
              <div class="sc-note-item"><span>04</span><div><strong>Focused Detail Pages</strong><p>Stripped boilerplate disclaimers; unified grey icons and aligned right-hand primary Apply CTA.</p></div></div>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter06Search(): string {
    const words = sbQuery ? norm(sbQuery).split(/\s+/).filter(Boolean) : [];
    const results = DEMO_SANDBOX_JOBS.filter((j) => {
      if (sbCountry && j.country !== sbCountry) return false;
      if (sbVisa && !j.visa) return false;
      if (sbRemote && !j.remote) return false;
      if (sbSalary && !j.salary) return false;
      if (sbDays && j.hoursAgo > sbDays * 24) return false;
      if (words.length) {
        const hay = norm(`${j.title} ${j.company} ${j.city} ${j.countryName} ${j.remote ? 'remote' : ''} ${j.route}`);
        return words.every((w) => hay.includes(w));
      }
      return true;
    });

    const urlParams = new URLSearchParams();
    if (sbQuery) urlParams.set('q', sbQuery);
    if (sbCountry) urlParams.set('country', sbCountry);
    if (sbDays) urlParams.set('days', String(sbDays));
    if (sbVisa) urlParams.set('visa', '1');
    if (sbRemote) urlParams.set('remote', '1');
    if (sbSalary) urlParams.set('salary', '1');
    const urlStr = urlParams.toString() ? `/?${urlParams.toString()}` : '/';

    return `
      <section class="sc-chapter sc-theme-emerald" id="ch-06">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">06</span>
            <div class="sc-ch-meta">
              <span>Search &amp; Filtering Experience</span>
              <span aria-hidden="true">·</span>
              <span>Core Indeed UX Competency</span>
            </div>
          </div>

          <h2 class="sc-display">Instant multi-facet filtering with zero page reloads.</h2>
          <p class="sc-lead-muted">Test MadeVisa’s real NFKD diacritic-normalized multi-word filtering logic and URL state synchronization right here.</p>

          <div class="sc-sandbox">
            <div class="sc-sandbox-controls">
              <input type="text" class="sc-sb-input" id="sb-query" value="${esc(sbQuery)}" placeholder="Try 'zurich', 'design', 'blue card', or 'berlin'…">
              <select class="sc-sb-select" id="sb-country" aria-label="Filter country">
                <option value="">All countries</option>
                <option value="DE"${sbCountry === 'DE' ? ' selected' : ''}>Germany</option>
                <option value="NL"${sbCountry === 'NL' ? ' selected' : ''}>Netherlands</option>
                <option value="CH"${sbCountry === 'CH' ? ' selected' : ''}>Switzerland</option>
                <option value="IE"${sbCountry === 'IE' ? ' selected' : ''}>Ireland</option>
                <option value="GB"${sbCountry === 'GB' ? ' selected' : ''}>United Kingdom</option>
                <option value="ES"${sbCountry === 'ES' ? ' selected' : ''}>Spain</option>
              </select>
              <select class="sc-sb-select" id="sb-days" aria-label="Filter recency">
                <option value="0"${sbDays === 0 ? ' selected' : ''}>Any time</option>
                <option value="1"${sbDays === 1 ? ' selected' : ''}>Last 24h</option>
                <option value="3"${sbDays === 3 ? ' selected' : ''}>Last 3 days</option>
                <option value="7"${sbDays === 7 ? ' selected' : ''}>Last 7 days</option>
              </select>
            </div>

            <div class="sc-sandbox-toggles">
              <button type="button" class="sc-sb-toggle ${sbVisa ? 'is-on' : ''}" data-sb-toggle="visa">Visa sponsorship</button>
              <button type="button" class="sc-sb-toggle ${sbRemote ? 'is-on' : ''}" data-sb-toggle="remote">Remote only</button>
              <button type="button" class="sc-sb-toggle ${sbSalary ? 'is-on' : ''}" data-sb-toggle="salary">Salary shown</button>
              <span class="sc-sb-url">URL State: <code>madevisa.com${esc(urlStr)}</code></span>
            </div>

            <div class="sc-sandbox-results">
              ${
                results.length
                  ? results
                      .map(
                        (j) => `<div class="sc-sb-card">
                          <div class="sc-sb-card-top">
                            <strong>${esc(j.title)}</strong>
                            <span class="sc-sb-time">${j.hoursAgo < 24 ? `${j.hoursAgo}h ago` : `${Math.round(j.hoursAgo / 24)}d ago`}</span>
                          </div>
                          <div class="sc-sb-sub">${esc(j.company)} · ${esc(j.city)}, ${esc(j.countryName)} · ${esc(j.route)}</div>
                          <div class="sc-sb-meta">
                            ${j.visa ? '<span>Visa sponsored</span>' : '<span>Visa unstated</span>'}
                            ${j.remote ? '<span>Remote</span>' : '<span>On-site</span>'}
                            ${j.salary ? `<span>${esc(j.salary)}</span>` : ''}
                          </div>
                        </div>`
                      )
                      .join('')
                  : `<div class="sc-sb-empty">
                      <strong>No jobs match this exact filter combination.</strong>
                      <p>Empty state recovery concept: reset filters in one click instead of forcing manual unchecking.</p>
                      <button type="button" class="sc-cta sc-cta-bright" data-sb-reset>Reset all filters</button>
                    </div>`
              }
            </div>
          </div>

          <div class="sc-search-pillars">
            <div><span class="sc-tier-kicker">LIVE PRODUCT</span><h4>120ms Debounce + Idle Prefetch</h4><p>SSR renders initial 30 jobs immediately while /api/jobs.json prefetches silently in the background and caches 10 minutes locally.</p></div>
            <div><span class="sc-tier-kicker">LIVE PRODUCT</span><h4>Diacritic-Tolerant Matching</h4><p>Typing "zurich" matches "Zürich" seamlessly via NFKD normalization across role, company, city, country, and visa route.</p></div>
            <div><span class="sc-tier-kicker">CONCEPTUAL / PLANNED</span><h4>Typeahead &amp; Relevance Ranking</h4><p>Autocomplete suggestions, active dismissible chips, and keyword-aware relevance sorting are mapped as top Indeed-style evolutions.</p></div>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter07Candidate(): string {
    const stages: any[] = state.inventory.candidateJourney ?? [];
    const active = stages[activeJourneyIdx] ?? stages[0];

    return `
      <section class="sc-chapter sc-theme-violet" id="ch-07">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">07</span>
            <div class="sc-ch-meta">
              <span>Candidate Experience &amp; Feature Deep Dives</span>
              <span aria-hidden="true">·</span>
              <span>Live Product + Previously Implemented Concepts</span>
            </div>
          </div>

          <h2 class="sc-display">Five frictionless steps from landing to direct apply.</h2>

          <div class="sc-journey-rail">
            ${stages
              .map(
                (st, idx) => `<button type="button" class="sc-j-node ${idx === activeJourneyIdx ? 'is-active' : ''}" data-j-idx="${idx}">
                  <span>0${st.step}</span>
                  <strong>${esc(st.label)}</strong>
                </button>`
              )
              .join('')}
          </div>

          ${
            active
              ? `<div class="sc-journey-stage">
                  <div><span class="sc-mono-kicker">Candidate Goal</span><p>${esc(active.userGoal)}</p></div>
                  <div><span class="sc-mono-kicker">Verified Live Interface</span><p>${esc(active.actualUi)}</p></div>
                  <div><span class="sc-mono-kicker">Friction &amp; Next Opportunity</span><p>${esc(active.frictionPoint)}</p></div>
                </div>`
              : ''
          }

          <div class="sc-feature-enlarged">
            <div class="sc-feat-showcase">
              <div class="sc-feat-copy">
                <span class="sc-tier-kicker">LIVE PRODUCT · PRIVACY-FIRST UTILITY</span>
                <h3>In-Browser CV Skill Matching</h3>
                <p>Candidates drop a PDF, DOCX, ODT, or RTF resume directly on any job page. Parsing and scoring execute 100% inside the browser using pdf.js and fflate — zero server uploads, zero account creation.</p>
                <a href="/cv-match" target="_blank" rel="noopener" class="sc-cta sc-cta-bright">Try live CV Match ↗</a>
              </div>
              <div class="sc-cv-mockup" aria-label="CV Match interface preview">
                <div class="sc-cv-score-row">
                  <div class="sc-cv-ring"><b>84%</b><span>Strong fit</span></div>
                  <div>
                    <strong>Senior Product Designer — Search</strong>
                    <div class="sc-cv-sub">Parsed locally in 190ms · Stored only in browser localStorage</div>
                  </div>
                </div>
                <div class="sc-cv-skills">
                  <span class="ok">✓ Design Systems</span>
                  <span class="ok">✓ Search &amp; Filtering UX</span>
                  <span class="ok">✓ Figma</span>
                  <span class="ok">✓ Responsive Web</span>
                  <span class="miss">× German B1 (nice to have)</span>
                </div>
              </div>
            </div>

            <div class="sc-prev-grid">
              <article class="sc-prev-card">
                <span class="sc-tier-kicker">PREVIOUSLY IMPLEMENTED FUNCTIONALITY</span>
                <h3>3,000+ Company Career Page Aggregator</h3>
                <p>Earlier platform generation crawled 3,000+ direct corporate career portals with structured company profiles, sponsorship scorecards, and employer hiring signals before consolidating into the zero-overhead Worker pipeline.</p>
                <div class="sc-mini-wire">
                  <div><b>3,000+</b><span>Direct portals</span></div>
                  <div><b>ATS</b><span>Native extraction</span></div>
                  <div><b>0</b><span>Third-party spam</span></div>
                </div>
              </article>

              <article class="sc-prev-card">
                <span class="sc-tier-kicker">PREVIOUSLY IMPLEMENTED FUNCTIONALITY</span>
                <h3>Candidate Accounts, Alerts &amp; Visa Plans</h3>
                <p>Previously shipped full onboarding, saved searches, personalized email alerts, and paid membership tiers — validating 300+ organic signups and 2 paying customers before intentionally simplifying to a zero-login open board.</p>
                <div class="sc-mini-wire">
                  <div><b>300+</b><span>Organic signups</span></div>
                  <div><b>2</b><span>Paying customers</span></div>
                  <div><b>301 → /</b><span>Now simplified</span></div>
                </div>
              </article>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter08DesignSystem(): string {
    return `
      <section class="sc-chapter sc-theme-white" id="ch-08">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">08</span>
            <div class="sc-ch-meta">
              <span>Design System &amp; Brand Guidelines</span>
              <span aria-hidden="true">·</span>
              <span>Visual Language, Tokens &amp; Live Components</span>
            </div>
          </div>

          <h2 class="sc-display">Visual guidelines built for clarity at speed.</h2>
          <p class="sc-body-lg">Click any color plate to copy its hex code, or interact directly with MadeVisa’s live UI primitives below.</p>

          <div class="sc-ds-block">
            <div class="sc-ds-label">01 · Logo &amp; Mark System</div>
            <div class="sc-logo-plates">
              <div class="sc-logo-plate plate-light">
                <img src="${BRAND_EMBLEM}" alt="MadeVisa logo on white" width="58" height="58" referrerpolicy="no-referrer">
                <span>madevisa</span>
                <small>Primary · Light Canvas</small>
              </div>
              <div class="sc-logo-plate plate-dark">
                <img src="${BRAND_EMBLEM}" alt="MadeVisa logo on obsidian" width="58" height="58" referrerpolicy="no-referrer">
                <span>madevisa</span>
                <small>Primary · Obsidian Dark</small>
              </div>
              <div class="sc-logo-plate plate-cobalt">
                <img src="${BRAND_EMBLEM}" alt="MadeVisa logo on cobalt" width="58" height="58" referrerpolicy="no-referrer">
                <span>madevisa</span>
                <small>Brand Accent Surface</small>
              </div>
              <div class="sc-logo-plate plate-grid">
                <div class="sc-clearspace">
                  <img src="${BRAND_EMBLEM}" alt="MadeVisa emblem clearspace" width="66" height="66" referrerpolicy="no-referrer">
                </div>
                <small>Clearspace · 1× loop radius</small>
              </div>
            </div>
          </div>

          <div class="sc-ds-block">
            <div class="sc-ds-label">02 · Brand Color System &amp; Expressive Gradients (Click to Copy)</div>
            <div class="sc-palette-grid">
              ${BRAND_PALETTE.map(
                (c) => `<button type="button" class="sc-color-plate ${c.darkText ? 'is-light' : ''}" style="background:${c.hex}" data-copy-token="${c.hex}">
                  <strong>${esc(c.name)}</strong>
                  <code>${c.hex}</code>
                  <span>${esc(c.role)}</span>
                </button>`
              ).join('')}
            </div>
            <div class="sc-grad-grid">
              ${BRAND_GRADIENTS.map(
                (g) => `<button type="button" class="sc-grad-plate" style="background:${g.css}" data-copy-token="${esc(g.css)}">
                  <strong>${esc(g.name)}</strong>
                  <span>${esc(g.usage)}</span>
                </button>`
              ).join('')}
            </div>
          </div>

          <div class="sc-ds-block">
            <div class="sc-ds-label">03 · Typography Architecture</div>
            <div class="sc-type-showcase">
              <div class="sc-type-row">
                <div class="sc-type-meta"><strong>Plus Jakarta Sans</strong><span>Display &amp; Product UI · 400–800</span></div>
                <div class="sc-type-sample sample-jakarta">Global careers, zero guesswork.</div>
              </div>
              <div class="sc-type-row">
                <div class="sc-type-meta"><strong>Fraunces</strong><span>Editorial Pull-Quotes · Optical Serif</span></div>
                <div class="sc-type-sample sample-fraunces">Clarity turns international ambition into action.</div>
              </div>
              <div class="sc-type-row">
                <div class="sc-type-meta"><strong>Space Mono</strong><span>Job Card Titles &amp; Tabular Telemetry</span></div>
                <div class="sc-type-sample sample-mono">SENIOR UX DESIGNER · 3h ago · €115,000</div>
              </div>
            </div>
          </div>

          <div class="sc-ds-block">
            <div class="sc-ds-label">04 · Interactive UI Components, Shadows &amp; Iconography</div>
            <div class="sc-comp-playground">
              <div class="sc-comp-panel">
                <h4>Buttons &amp; Actions</h4>
                <div class="sc-comp-row">
                  <button type="button" class="sc-ui-btn ui-primary" data-copy-token="Primary Apply CTA">Apply directly ↗</button>
                  <button type="button" class="sc-ui-btn ui-dark" data-copy-token="Secondary Action">View role</button>
                  <button type="button" class="sc-ui-btn ui-ghost" data-copy-token="Ghost CTA">Copy link</button>
                  <button type="button" class="sc-ui-btn ui-ghost" data-copy-token="Company CTA">More at Elastic</button>
                </div>
                <h4 style="margin-top:22px;">Search Bar &amp; Inputs</h4>
                <div class="sc-ui-searchbar">
                  <input type="text" value="Product Designer · Germany" aria-label="Design system search input specimen">
                  <select aria-label="Country specimen"><option>All countries</option><option>Germany</option><option>Netherlands</option></select>
                  <select aria-label="Timeframe specimen"><option>Any time</option><option>Last 24h</option><option>14d</option></select>
                </div>
              </div>

              <div class="sc-comp-panel">
                <h4>Unified Monochrome Iconography</h4>
                <div class="sc-icon-grid">
                  <div><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 21s7-5.7 7-11a7 7 0 1 0-14 0c0 5.3 7 11 7 11Z"/><circle cx="12" cy="10" r="2.5"/></svg><span>Location</span></div>
                  <div><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg><span>Work Mode</span></div>
                  <div><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5a2.5 2.5 0 0 0-5 0c0 2.5 5 1.5 5 4.5a2.5 2.5 0 0 1-5 0M12 6v12"/></svg><span>Compensation</span></div>
                  <div><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c1-3 3.2-4.5 6-4.5s5 1.5 6 4.5M15 15.2c2.2.3 4 1.6 5 3.8"/></svg><span>Team</span></div>
                  <div><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7.5.5l2.5-2.5a5 5 0 0 0-7-7l-1.5 1.5"/><path d="M14 11a5 5 0 0 0-7.5-.5L4 13a5 5 0 0 0 7 7l1.5-1.5"/></svg><span>Careers Link</span></div>
                  <div><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16"/><circle cx="12" cy="12" r="9"/></svg><span>Global Visa</span></div>
                </div>
                <h4 style="margin-top:22px;">Elevation &amp; Surface Effects</h4>
                <div class="sc-effects-row">
                  <div class="sc-eff eff-flat">Flat Surface</div>
                  <div class="sc-eff eff-glass">Glass Blur Nav</div>
                  <div class="sc-eff eff-lift">Hover Elevation</div>
                </div>
              </div>
            </div>
          </div>

          <div class="sc-ds-block">
            <div class="sc-ds-row-head">
              <div class="sc-ds-label" style="margin:0">05 · Responsive Grid Architecture</div>
              <div class="sc-seg sc-seg-light">
                <button type="button" class="${activeGridCols === 12 ? 'is-on' : ''}" data-grid-cols="12">Desktop · 12 Col</button>
                <button type="button" class="${activeGridCols === 8 ? 'is-on' : ''}" data-grid-cols="8">Tablet · 8 Col</button>
                <button type="button" class="${activeGridCols === 4 ? 'is-on' : ''}" data-grid-cols="4">Mobile · 4 Col</button>
              </div>
            </div>
            <div class="sc-grid-viz" style="grid-template-columns:repeat(${activeGridCols}, 1fr)">
              ${Array.from({ length: activeGridCols }, (_, i) => `<div><span>${i + 1}</span></div>`).join('')}
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter09Implementation(): string {
    const baEvidence = state.evidence.find((e) => e.beforeData && e.fileData);
    const handoff = state.sections.handoff?.content ?? {};
    const handoffList: { item: string; done: boolean }[] = Array.isArray(handoff.handoffChecklist) ? handoff.handoffChecklist : [];
    const qaList: { item: string; done: boolean }[] = Array.isArray(handoff.qaChecklist) ? handoff.qaChecklist : [];

    return `
      <section class="sc-chapter sc-theme-slate" id="ch-09">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">09</span>
            <div class="sc-ch-meta">
              <span>Technical Implementation &amp; Iterations</span>
              <span aria-hidden="true">·</span>
              <span>Before / After Craft &amp; Engineering Handoff</span>
            </div>
          </div>

          <h2 class="sc-display">Every design decision shipped directly in production code.</h2>

          <div class="sc-ba-showcase">
            <div class="sc-ba-header">
              <div>
                <span class="sc-mono-kicker">Interactive Comparison · Drag Slider</span>
                <h3>${baEvidence ? esc(baEvidence.title) : 'Iteration Spotlight: Job Detail & Hierarchy Redesign'}</h3>
              </div>
              ${isAdmin ? '<button type="button" class="sc-inline-edit-dark" data-open-studio="evidence">Upload Before / After Screenshot →</button>' : ''}
            </div>

            <div class="sc-ba-stage">
              ${
                baEvidence
                  ? `<div class="sc-ba-img-wrap">
                      <img src="${esc(baEvidence.fileData)}" alt="After: ${esc(baEvidence.title)}" class="sc-ba-after">
                      <div class="sc-ba-before-clip" style="clip-path:inset(0 ${100 - baSplit}% 0 0)">
                        <img src="${esc(baEvidence.beforeData)}" alt="Before: ${esc(baEvidence.title)}">
                      </div>
                      <div class="sc-ba-divider" style="left:${baSplit}%"></div>
                      <span class="sc-ba-tag tag-left">BEFORE</span>
                      <span class="sc-ba-tag tag-right">AFTER</span>
                    </div>`
                  : `<div class="sc-ba-img-wrap sc-ba-mock-wrap">
                      <div class="sc-ba-mock mock-after">
                        <div class="sc-ba-col">
                          <span class="sc-mono-kicker">AFTER · REDESIGNED LIVE INTERFACE</span>
                          <h4>Senior Product Designer — Search</h4>
                          <div class="sc-ba-meta-clean">Uncluttered editorial hierarchy · Boilerplate disclaimers removed · Unified monochrome metadata icons</div>
                        </div>
                        <div class="sc-ba-col">
                          <div class="sc-ba-spec-box">
                            <div class="sc-ba-spec-row"><span>Location &amp; Mode</span><strong>Spain · On-site</strong></div>
                            <div class="sc-ba-spec-row"><span>Compensation</span><strong>€90,400 – €143,100 EUR</strong></div>
                            <div class="sc-ba-spec-row"><span>Team &amp; ATS</span><strong>Customer Architects · jobs.elastic.co</strong></div>
                          </div>
                          <div class="sc-ba-ctas">
                            <span class="ghost">Copy link</span>
                            <span class="ghost">More at Elastic</span>
                            <span class="primary">Apply directly ↗</span>
                          </div>
                        </div>
                      </div>
                      <div class="sc-ba-before-clip" style="clip-path:inset(0 ${100 - baSplit}% 0 0)">
                        <div class="sc-ba-mock mock-before">
                          <div class="sc-ba-col">
                            <span class="sc-mono-kicker">BEFORE · EARLIER CLUTTERED LAYOUT</span>
                            <h4>Senior Product Designer — Search</h4>
                            <p>Role overview: Not stated — the ad doesn’t say. Ask the company before applying. MadeVisa doesn’t issue visas or act as an immigration adviser...</p>
                            <div class="sc-ba-ctas-old"><span>Apply</span><span>Copy</span><span>More</span></div>
                          </div>
                          <div class="sc-ba-col">
                            <div class="sc-ba-old-box">
                              <strong>Old Metadata Sidebar</strong>
                              <span>• Mixed icon tint colors across rows</span>
                              <span>• Uneven button sizing &amp; hierarchy</span>
                              <span>• Repetitive legal disclaimers above fold</span>
                            </div>
                          </div>
                        </div>
                      </div>
                      <div class="sc-ba-divider" style="left:${baSplit}%"></div>
                      <span class="sc-ba-tag tag-left">BEFORE</span>
                      <span class="sc-ba-tag tag-right">AFTER</span>
                    </div>`
              }
              <input type="range" class="sc-ba-range" min="10" max="90" value="${baSplit}" aria-label="Before and after comparison position">
            </div>
          </div>

          <div class="sc-decisions-deck">
            ${state.decisions
              .map((d) => {
                const open = expandedDecisionId === d.id;
                return `<article class="sc-dec-card ${open ? 'is-open' : ''}">
                  <button type="button" class="sc-dec-head" data-toggle-dec="${esc(d.id)}">
                    <div>
                      <span class="sc-mono-kicker">${esc(d.feature || 'Product Decision')}</span>
                      <h4>${esc(d.title)}</h4>
                    </div>
                    <span class="sc-dec-plus">${open ? '−' : '+'}</span>
                  </button>
                  <p class="sc-dec-summary">${esc(d.rationale)}</p>
                  ${
                    open
                      ? `<div class="sc-dec-body">
                          <p><strong>Problem:</strong> ${esc(d.problem)}</p>
                          <p><strong>Alternatives Considered:</strong> ${esc(d.alternatives)}</p>
                          <p><strong>Planned Evolution:</strong> ${esc(d.improvements)}</p>
                          ${d.aiSuggestions ? `<div class="sc-ai-critique"><strong>UX Critique Notes:</strong><pre>${esc(d.aiSuggestions)}</pre></div>` : ''}
                          ${
                            isAdmin
                              ? `<div class="sc-dec-actions">
                                  <button type="button" class="sc-cta sc-cta-outline" data-critique-dec="${esc(d.id)}">Run Gemini UX Critique</button>
                                </div>`
                              : ''
                          }
                        </div>`
                      : ''
                  }
                </article>`;
              })
              .join('')}
          </div>

          <div class="sc-handoff-grid">
            <div class="sc-check-panel">
              <h4>Developer Handoff Readiness (${handoffList.filter((x) => x.done).length}/${handoffList.length})</h4>
              <ul>
                ${handoffList
                  .map(
                    (c, idx) => `<li><label><input type="checkbox" ${isAdmin ? `data-check-group="handoffChecklist" data-check-idx="${idx}"` : 'disabled'} ${c.done ? 'checked' : ''}><span>${esc(c.item)}</span></label></li>`
                  )
                  .join('')}
              </ul>
            </div>
            <div class="sc-check-panel">
              <h4>Production Design QA (${qaList.filter((x) => x.done).length}/${qaList.length})</h4>
              <ul>
                ${qaList
                  .map(
                    (c, idx) => `<li><label><input type="checkbox" ${isAdmin ? `data-check-group="qaChecklist" data-check-idx="${idx}"` : 'disabled'} ${c.done ? 'checked' : ''}><span>${esc(c.item)}</span></label></li>`
                  )
                  .join('')}
              </ul>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  function renderChapter10Results(): string {
    const m = state.liveMetrics;
    const t = m.totals;
    const maxCountry = Math.max(1, ...(m.topCountries ?? []).map((c: any) => c.total));

    return `
      <section class="sc-chapter sc-theme-ocean" id="ch-10">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">10</span>
            <div class="sc-ch-meta">
              <span>Results, Evidence &amp; Metrics</span>
              <span aria-hidden="true">·</span>
              <span>Live Cloudflare D1 + Dated Historical Milestones</span>
            </div>
          </div>

          <h2 class="sc-display">Transparent numbers. Zero invented conversion claims.</h2>

          <div class="sc-metrics-split">
            <div class="sc-metric-group">
              <span class="sc-tier-kicker">LIVE DATABASE METRICS · CLOUDFLARE D1 (${esc(m.dateRange.windowLabel)})</span>
              <div class="sc-big-numbers">
                <div><b>${fmt(t.liveJobs)}</b><span>Currently indexed live jobs</span></div>
                <div><b>${fmt(t.visaJobs)}</b><span>Explicit visa sponsorship (${m.percentages.visaRate}%)</span></div>
                <div><b>${fmt(t.companies)}</b><span>Active employer ATS feeds</span></div>
                <div><b>${fmt(t.countries)}</b><span>Countries with live roles</span></div>
              </div>
            </div>

            <div class="sc-metric-group is-historical">
              <span class="sc-tier-kicker">HISTORICAL PRODUCT MILESTONES · PREVIOUS FULL PLATFORM (DATED)</span>
              <div class="sc-big-numbers">
                <div><b>3,000+</b><span>Company career pages crawled</span></div>
                <div><b>300+</b><span>Organic candidate signups</span></div>
                <div><b>2</b><span>Early paying customers</span></div>
                <div><b>${t.visaGuideCount}</b><span>Country work-visa guides authored</span></div>
              </div>
            </div>
          </div>

          ${
            (m.topCountries ?? []).length
              ? `<div class="sc-country-bars">
                  <div class="sc-ds-row-head">
                    <span class="sc-mono-kicker">Verified Live Country Distribution (Cloudflare D1)</span>
                    ${isAdmin ? '<button type="button" class="sc-inline-edit-dark" data-refresh-state>Refresh Live D1 ↻</button>' : ''}
                  </div>
                  <div class="sc-bars-grid">
                    ${(m.topCountries ?? [])
                      .slice(0, 8)
                      .map(
                        (c: any) => `<div class="sc-bar-row">
                          <span class="sc-bar-name">${esc(c.name)}</span>
                          <div class="sc-bar-track"><div class="sc-bar-fill" style="width:${Math.max(5, Math.round((c.total / maxCountry) * 100))}%"></div></div>
                          <span class="sc-bar-val">${fmt(c.total)} jobs · ${fmt(c.visa)} visa</span>
                        </div>`
                      )
                      .join('')}
                  </div>
                </div>`
              : ''
          }

          ${
            state.manualMetrics.length
              ? `<div class="sc-logged-metrics">
                  <span class="sc-mono-kicker">Additional Verified Metrics Logged in D1</span>
                  <div class="sc-logged-grid">
                    ${state.manualMetrics
                      .map(
                        (mm) => `<div class="sc-logged-tile">
                          <b>${esc(mm.value)}${mm.unit ? ` <small>${esc(mm.unit)}</small>` : ''}</b>
                          <strong>${esc(mm.name)}</strong>
                          <span>${esc(mm.source)}${mm.dateRange ? ` · ${esc(mm.dateRange)}` : ''}</span>
                        </div>`
                      )
                      .join('')}
                  </div>
                </div>`
              : ''
          }

          <div class="sc-honest-note">
            <strong>Measurement Integrity Disclosure:</strong> Outbound Apply CTR, client-side search query volume, and Google Search Console clicks are not currently tracked in D1 and are intentionally left unfabricated.${isAdmin ? ' You can log verified external metrics with dates &amp; sources anytime in the Studio drawer.' : ''}
          </div>

          ${
            isAdmin || state.evidence.length > 0 || state.figmaLinks.length > 0
              ? `<div class="sc-gallery-block">
                  <div class="sc-ds-row-head">
                    <div>
                      <span class="sc-mono-kicker">Visual Evidence Gallery &amp; Figma Artifacts</span>
                      <h3>Uploaded Screenshots, Annotations &amp; Linked Design Files (${state.evidence.length + state.figmaLinks.length})</h3>
                    </div>
                    ${
                      isAdmin
                        ? `<div class="sc-sec-actions">
                            <button type="button" class="sc-cta sc-cta-outline" data-open-studio="evidence">+ Upload Screenshot / Evidence</button>
                            <button type="button" class="sc-cta sc-cta-subtle" data-open-studio="figma">Link Figma File</button>
                          </div>`
                        : ''
                    }
                  </div>

                  ${
                    state.evidence.length
                      ? `<div class="sc-ev-gallery">
                          ${state.evidence
                            .map(
                              (e) => `<figure class="sc-ev-tile">
                                ${
                                  e.fileData && e.fileMime.startsWith('image/')
                                    ? `<div class="sc-ev-img" data-open-lightbox="${esc(e.id)}">
                                        <img src="${esc(e.fileData)}" alt="${esc(e.title)}">
                                        ${e.annotations.map((a, i) => `<span class="sc-pin" style="left:${a.x}%;top:${a.y}%" title="${esc(a.label)}">${i + 1}</span>`).join('')}
                                      </div>`
                                    : `<div class="sc-ev-placeholder">${esc(e.category.toUpperCase())}</div>`
                                }
                                <figcaption>
                                  <strong>${esc(e.title)}</strong>
                                  <span>${esc(e.category)} · ${esc(e.verificationStatus)}${e.evidenceDate ? ` · ${esc(e.evidenceDate)}` : ''}</span>
                                  <div class="sc-ev-tile-actions">
                                    ${isAdmin && e.fileData && e.fileMime.startsWith('image/') ? `<button type="button" data-open-annot="${esc(e.id)}">Annotate (${e.annotations.length})</button>` : ''}
                                    ${e.sourceUrl ? `<a href="${esc(e.sourceUrl)}" target="_blank" rel="noopener">Source ↗</a>` : ''}
                                  </div>
                                </figcaption>
                              </figure>`
                            )
                            .join('')}
                        </div>`
                      : isAdmin
                        ? `<div class="sc-ev-empty">
                            <p>No custom screenshots uploaded yet — your live MadeVisa site is already embedded above, and you can upload high-res desktop/mobile captures, Figma frames, or Before/After images here to annotate with UX callout pins.</p>
                            <button type="button" class="sc-cta sc-cta-bright" data-open-studio="evidence">Upload First Screenshot</button>
                          </div>`
                        : ''
                  }

                  ${
                    state.figmaLinks.length
                      ? `<div class="sc-figma-strip">
                          ${state.figmaLinks
                            .map(
                              (f) => `<a class="sc-figma-chip" href="${esc(f.figmaUrl)}" target="_blank" rel="noopener">
                                <strong>${esc(f.fileName)} ↗</strong>
                                <span>${esc(f.componentName || f.sectionSlug)}</span>
                              </a>`
                            )
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>
      </section>
    `;
  }

  function renderChapter11Future(): string {
    const proposals: any[] = Array.isArray(state.sections.experiments?.content?.proposals)
      ? state.sections.experiments.content.proposals
      : [];

    return `
      <section class="sc-chapter sc-theme-sunrise" id="ch-11">
        <div class="sc-container">
          <div class="sc-ch-head">
            <span class="sc-ch-num">11</span>
            <div class="sc-ch-meta">
              <span>Future Opportunities &amp; Indeed Fit</span>
              <span aria-hidden="true">·</span>
              <span>Conceptual / Planned Experiments (Not Yet Executed)</span>
            </div>
          </div>

          <h2 class="sc-display">High-leverage experiments ready for scale.</h2>
          <p class="sc-body-lg">Every proposal below is explicitly marked as a conceptual hypothesis — demonstrating structured experimentation thinking tailored for Indeed’s search &amp; discovery scale.</p>

          <div class="sc-exp-cards">
            ${proposals
              .map(
                (exp, idx) => `<article class="sc-future-card">
                  <div class="sc-future-top">
                    <span class="sc-future-idx">EXP 0${idx + 1}</span>
                    <span class="sc-future-tag">Conceptual · Not Yet Run</span>
                  </div>
                  <h3>${esc(exp.title)}</h3>
                  <p class="sc-future-hyp">${esc(exp.hypothesis)}</p>
                  <div class="sc-future-meta">
                    <div><span>Primary Metric</span><strong>${esc(exp.primaryMetric)}</strong></div>
                    <div><span>Validation</span><strong>${esc(exp.validationMethod)}</strong></div>
                  </div>
                </article>`
              )
              .join('')}
          </div>

          <div class="sc-finale-banner">
            <div>
              <span class="sc-mono-kicker">Ready to Present to Indeed Design Leadership</span>
              <h3>Export this showcase or present the 14-slide keynote deck.</h3>
              <p>Every section stays synced with Cloudflare D1, powered by live Gemini product analysis, and sanitized for external portfolio sharing.</p>
            </div>
            <div class="sc-finale-actions">
              <button type="button" class="sc-cta sc-cta-bright" data-global-present>Launch 14-Slide Deck</button>
              <a class="sc-cta sc-cta-blue" href="${pdfHref}" target="_blank" rel="noopener">Export Visual PDF ↗</a>
              <button type="button" class="sc-cta sc-cta-outline-dark" data-download-md>Download Markdown</button>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ---------------------------------------------------------------------------
  // Slide-Over Studio Drawer (Preserves 100% of AI, Evidence, Metrics, Figma & Editing)
  // ---------------------------------------------------------------------------

  function renderStudioDrawer(): string {
    if (!isAdmin || !studioOpen) return '';
    const sec = state.sections[editorSlug];
    const content = sec?.content ?? {};
    const an = state.sections.analysis?.content ?? {};

    return `
      <div class="sc-drawer-backdrop" data-close-studio>
        <aside class="sc-drawer" role="dialog" aria-modal="true" aria-label="Case Study Studio and AI Tools" data-stop-prop>
          <div class="sc-drawer-head">
            <div>
              <span class="sc-mono-kicker">Case Study Studio · Cloudflare D1</span>
              <h3>AI Analysis, Evidence &amp; Content Controls</h3>
            </div>
            <button type="button" class="sc-close-btn" data-close-studio aria-label="Close studio">✕</button>
          </div>

          <div class="sc-drawer-tabs">
            <button type="button" class="${studioTab === 'ai' ? 'is-on' : ''}" data-studio-tab="ai">Gemini AI</button>
            <button type="button" class="${studioTab === 'evidence' ? 'is-on' : ''}" data-studio-tab="evidence">Evidence (${state.evidence.length})</button>
            <button type="button" class="${studioTab === 'metrics' ? 'is-on' : ''}" data-studio-tab="metrics">Metrics (${state.manualMetrics.length})</button>
            <button type="button" class="${studioTab === 'figma' ? 'is-on' : ''}" data-studio-tab="figma">Figma (${state.figmaLinks.length})</button>
            <button type="button" class="${studioTab === 'editor' ? 'is-on' : ''}" data-studio-tab="editor">Edit Copy</button>
          </div>

          <div class="sc-drawer-body">
            ${
              studioTab === 'ai'
                ? `<div class="sc-drawer-stack">
                    <div class="sc-status-row">
                      <span>Case Study Completeness: <strong>${state.completeness}%</strong></span>
                      <span>${state.capabilities.geminiConfigured ? 'Gemini Server Key Ready' : 'Set GEMINI_API_KEY in Worker secrets'}</span>
                    </div>
                    <button type="button" class="sc-cta sc-cta-blue sc-full" data-run-analysis>Run Full Gemini Product Analysis</button>
                    <button type="button" class="sc-cta sc-cta-dark sc-full" data-build-deck>Regenerate 14-Slide Indeed Deck with Gemini</button>
                    <button type="button" class="sc-cta sc-cta-outline-dark sc-full" data-ai-organize>Auto-Organize Uploaded Evidence with Gemini</button>

                    <div class="sc-drawer-box">
                      <h4>Latest Verified vs. Missing Product Audit</h4>
                      <p class="small"><strong>Verified:</strong> ${(an.verifiedItems ?? []).slice(0, 3).join(' · ') || 'Run analysis to populate.'}</p>
                      <p class="small"><strong>Missing Evidence:</strong> ${(an.missingItems ?? []).slice(0, 3).join(' · ') || 'None listed.'}</p>
                    </div>
                  </div>`
                : ''
            }

            ${
              studioTab === 'evidence'
                ? `<form id="ux-evidence-form" class="sc-drawer-form">
                    <label><span>Title *</span><input type="text" name="title" required placeholder="e.g., Homepage Desktop 1440px"></label>
                    <label><span>Category</span>
                      <select name="category">
                        <option value="screenshot">UI Screenshot</option>
                        <option value="before_after">Before / After</option>
                        <option value="figma">Figma Export</option>
                        <option value="research">Research Note</option>
                        <option value="metric">Analytics Export</option>
                        <option value="pdf">PDF Document</option>
                      </select>
                    </label>
                    <label><span>Attach to Section</span>
                      <select name="sectionSlug">
                        ${state.sectionMeta.map((m) => `<option value="${esc(m.slug)}">${esc(m.shortTitle)}</option>`).join('')}
                      </select>
                    </label>
                    <label><span>Verification Status</span>
                      <select name="verificationStatus">
                        <option value="verified">Verified Evidence</option>
                        <option value="needs_review">Needs Review</option>
                        <option value="inferred">Concept / Hypothesis</option>
                      </select>
                    </label>
                    <label><span>Date</span><input type="date" name="evidenceDate" value="${new Date().toISOString().slice(0, 10)}"></label>
                    <label><span>Source URL (optional)</span><input type="url" name="sourceUrl" placeholder="https://madevisa.com/..."></label>
                    <label><span>Primary Image / PDF (max 2 MB)</span><input type="file" name="primaryFile" accept="image/png,image/jpeg,image/webp,application/pdf"></label>
                    <label><span>Optional "Before" Image (Comparison Slider)</span><input type="file" name="beforeFile" accept="image/png,image/jpeg,image/webp"></label>
                    <label><span>Description</span><textarea name="description" rows="2"></textarea></label>
                    <button type="submit" class="sc-cta sc-cta-blue sc-full">Save to Evidence Library</button>
                  </form>
                  ${
                    state.evidence.length
                      ? `<div class="sc-drawer-list">${state.evidence
                          .map(
                            (e) => `<div class="sc-drawer-item">
                              <div><strong>${esc(e.title)}</strong><span>${esc(e.category)} · ${e.annotations.length} pins</span></div>
                              <div>
                                ${e.fileData && e.fileMime.startsWith('image/') ? `<button type="button" data-open-annot="${esc(e.id)}">Pins</button>` : ''}
                                <button type="button" class="danger" data-delete-ev="${esc(e.id)}">Delete</button>
                              </div>
                            </div>`
                          )
                          .join('')}</div>`
                      : ''
                  }`
                : ''
            }

            ${
              studioTab === 'metrics'
                ? `<form id="ux-metric-form" class="sc-drawer-form">
                    <label><span>Metric Name *</span><input type="text" name="name" required placeholder="e.g., Organic Signups (v1)"></label>
                    <label><span>Value *</span><input type="text" name="value" required placeholder="e.g., 300+"></label>
                    <label><span>Unit</span><input type="text" name="unit" placeholder="signups, clicks, ms"></label>
                    <label><span>Date Range</span><input type="text" name="dateRange" placeholder="e.g., Q1–Q3 2025"></label>
                    <label><span>Verified Data Source *</span><input type="text" name="source" required placeholder="e.g., Supabase Export / Search Console"></label>
                    <label><span>Notes</span><input type="text" name="notes" placeholder="Optional context"></label>
                    <button type="submit" class="sc-cta sc-cta-blue sc-full">Log Verified Metric</button>
                  </form>
                  <div class="sc-drawer-list">
                    ${state.manualMetrics
                      .map(
                        (mm) => `<div class="sc-drawer-item">
                          <div><strong>${esc(mm.name)}: ${esc(mm.value)} ${esc(mm.unit)}</strong><span>${esc(mm.source)} · ${esc(mm.dateRange)}</span></div>
                          <button type="button" class="danger" data-delete-metric="${esc(mm.id)}">Remove</button>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }

            ${
              studioTab === 'figma'
                ? `<p class="small" style="margin-top:0">${
                    state.capabilities.figmaConfigured
                      ? 'FIGMA_ACCESS_TOKEN active — file metadata syncs live.'
                      : 'Manual Figma Link Mode (add FIGMA_ACCESS_TOKEN as a Worker secret for live API metadata sync).'
                  }</p>
                  <form id="ux-figma-form" class="sc-drawer-form">
                    <label><span>Figma URL *</span><input type="url" name="figmaUrl" required placeholder="https://www.figma.com/design/..."></label>
                    <label><span>File / Frame Name</span><input type="text" name="fileName" placeholder="MadeVisa Brand Guidelines"></label>
                    <label><span>Component / Frame</span><input type="text" name="componentName" placeholder="Job Card / Search Bar"></label>
                    <label><span>Section</span>
                      <select name="sectionSlug">
                        ${state.sectionMeta.map((m) => `<option value="${esc(m.slug)}">${esc(m.shortTitle)}</option>`).join('')}
                      </select>
                    </label>
                    <button type="submit" class="sc-cta sc-cta-blue sc-full">Link Figma Artifact</button>
                  </form>
                  <div class="sc-drawer-list">
                    ${state.figmaLinks
                      .map(
                        (f) => `<div class="sc-drawer-item">
                          <div><strong>${esc(f.fileName)}</strong><span>${esc(f.componentName || f.sectionSlug)}</span></div>
                          <button type="button" class="danger" data-delete-figma="${esc(f.id)}">Remove</button>
                        </div>`
                      )
                      .join('')}
                  </div>`
                : ''
            }

            ${
              studioTab === 'editor'
                ? `<div class="sc-drawer-form" id="ux-copy-editor">
                    <label><span>Select Section</span>
                      <select id="ux-editor-slug">
                        ${state.sectionMeta.map((m) => `<option value="${esc(m.slug)}"${m.slug === editorSlug ? ' selected' : ''}>${esc(m.title)}</option>`).join('')}
                      </select>
                    </label>
                    <label><span>Section Readiness Status</span>
                      <select id="ux-editor-status">
                        ${(['analyzed', 'evidence_available', 'needs_review', 'missing_evidence', 'ready'] as SectionStatus[])
                          .map((st) => `<option value="${st}"${st === (sec?.status ?? 'needs_review') ? ' selected' : ''}>${st.replace('_', ' ')}</option>`)
                          .join('')}
                      </select>
                    </label>
                    <label><span>Headline / Title</span><input type="text" id="ux-ed-headline" value="${esc(content.headline ?? '')}"></label>
                    <label><span>Summary Narrative</span><textarea id="ux-ed-summary" rows="4">${esc(content.summary ?? content.whatItDoes ?? '')}</textarea></label>
                    <label><span>Author Guidance for Gemini</span><textarea id="ux-ed-notes" rows="2" placeholder="Optional angle for Gemini drafting...">${esc(content.authorNotes ?? '')}</textarea></label>
                    <div class="sc-drawer-btn-row">
                      <button type="button" class="sc-cta sc-cta-outline-dark" data-ai-draft-current>Draft with Gemini</button>
                      <button type="button" class="sc-cta sc-cta-blue" data-save-copy-current>Save to D1</button>
                    </div>
                  </div>`
                : ''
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
            <span>Indeed UX Designer Application · MadeVisa Case Study</span>
          </div>
          <div class="sc-present-controls">
            <span>${String(presentIdx + 1).padStart(2, '0')} / ${slides.length}</span>
            <a class="sc-btn sc-btn-primary" href="${pdfHref}" target="_blank" rel="noopener">Export PDF ↗</a>
            <button type="button" class="sc-close-btn" data-close-present aria-label="Exit presentation">✕</button>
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
              <div><strong>Screenshot Pin Annotator · ${esc(ev.title)}</strong><span>Click anywhere on the screenshot to place numbered UX callout pins</span></div>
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
                ${
                  ev.annotations.length
                    ? ev.annotations
                        .map(
                          (a, i) => `<div class="sc-annot-row">
                            <div class="sc-annot-row-top"><strong>Pin #${i + 1}</strong><button type="button" data-remove-pin="${i}">Remove</button></div>
                            <input type="text" value="${esc(a.label)}" placeholder="Short callout title" data-pin-field="label" data-pin-idx="${i}">
                            <textarea rows="2" placeholder="UX insight or annotation note" data-pin-field="note" data-pin-idx="${i}">${esc(a.note)}</textarea>
                          </div>`
                        )
                        .join('')
                    : '<p class="small">Click directly on the image to place your first UX pin.</p>'
                }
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
      ${toast ? `<div class="sc-toast ${toast.tone === 'err' ? 'is-err' : 'is-ok'}" role="status">${esc(toast.text)}</div>` : ''}
      ${busyMessage ? `<div class="sc-busy" role="status"><span class="sc-spinner"></span>${esc(busyMessage)}</div>` : ''}

      <aside class="sc-rail" aria-label="Chapter progress">
        ${CHAPTERS.map((c) => `<a href="#${c.id}" title="${c.num}. ${esc(c.label)}"><span>${c.num}</span><em>${esc(c.label)}</em></a>`).join('')}
      </aside>

      <main class="sc-main">
        ${renderHero()}
        ${renderChapter01Vision()}
        ${renderChapter02Problem()}
        ${renderChapter03Strategy()}
        ${renderChapter04Architecture()}
        ${renderChapter05Discovery()}
        ${renderChapter06Search()}
        ${renderChapter07Candidate()}
        ${renderChapter08DesignSystem()}
        ${renderChapter09Implementation()}
        ${renderChapter10Results()}
        ${renderChapter11Future()}
      </main>

      ${renderStudioDrawer()}
      ${renderPresentationOverlay()}
      ${renderLightboxAndAnnotator()}
    `;
  }

  // Global Header buttons live outside #ux-app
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

  root.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;

    const tierBtn = target.closest<HTMLElement>('[data-tier]');
    if (tierBtn) {
      activeTier = (tierBtn.dataset.tier as typeof activeTier) || 'all';
      render();
      return;
    }

    const archBtn = target.closest<HTMLElement>('[data-arch-idx]');
    if (archBtn) {
      activeArchIdx = Number(archBtn.dataset.archIdx) || 0;
      render();
      return;
    }

    const liveScr = target.closest<HTMLElement>('[data-live-screen]');
    if (liveScr) {
      activeLiveScreen = Number(liveScr.dataset.liveScreen) || 0;
      render();
      return;
    }

    const vpBtn = target.closest<HTMLElement>('[data-vp]');
    if (vpBtn) {
      liveViewport = (vpBtn.dataset.vp as typeof liveViewport) || 'desktop';
      render();
      return;
    }

    const jBtn = target.closest<HTMLElement>('[data-j-idx]');
    if (jBtn) {
      activeJourneyIdx = Number(jBtn.dataset.jIdx) || 0;
      render();
      return;
    }

    const sbTog = target.closest<HTMLElement>('[data-sb-toggle]');
    if (sbTog) {
      const key = sbTog.dataset.sbToggle;
      if (key === 'visa') sbVisa = !sbVisa;
      if (key === 'remote') sbRemote = !sbRemote;
      if (key === 'salary') sbSalary = !sbSalary;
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

    const copyBtn = target.closest<HTMLElement>('[data-copy-token]');
    if (copyBtn) {
      const val = copyBtn.dataset.copyToken || '';
      navigator.clipboard?.writeText(val).catch(() => {});
      showToast(`Copied: ${val}`);
      return;
    }

    const gridBtn = target.closest<HTMLElement>('[data-grid-cols]');
    if (gridBtn) {
      activeGridCols = (Number(gridBtn.dataset.gridCols) as 12 | 8 | 4) || 12;
      render();
      return;
    }

    const decBtn = target.closest<HTMLElement>('[data-toggle-dec]');
    if (decBtn) {
      const id = decBtn.dataset.toggleDec!;
      expandedDecisionId = expandedDecisionId === id ? null : id;
      render();
      return;
    }

    const critiqueBtn = isAdmin ? target.closest<HTMLElement>('[data-critique-dec]') : null;
    if (critiqueBtn) {
      const id = critiqueBtn.dataset.critiqueDec!;
      const dec = state.decisions.find((d) => d.id === id);
      if (dec) {
        await withBusy('Generating Gemini UX critique…', async () => {
          await api('/decisions/suggest', {
            method: 'POST',
            body: JSON.stringify({ id: dec.id, feature: dec.feature || dec.title, problem: dec.problem, originalDecision: dec.originalDecision }),
          });
          await refreshState();
          expandedDecisionId = id;
          showToast('Gemini UX critique saved.');
        });
      }
      return;
    }

    const editSlugBtn = isAdmin ? target.closest<HTMLElement>('[data-edit-slug]') : null;
    if (editSlugBtn) {
      editorSlug = editSlugBtn.dataset.editSlug || 'overview';
      studioTab = 'editor';
      studioOpen = true;
      render();
      return;
    }

    if (target.closest('[data-close-studio]') && !target.closest('[data-stop-prop]')) {
      studioOpen = false;
      render();
      return;
    }
    if (target.closest('.sc-close-btn[data-close-studio]')) {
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

    if (isAdmin && target.closest('[data-run-analysis]')) {
      await withBusy('Running live Gemini Product Analysis…', async () => {
        await api('/analyze', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('AI Product Analysis updated in D1.');
      });
      return;
    }

    if (target.closest('[data-build-deck]')) {
      await withBusy('Refreshing 14-slide Indeed deck with Gemini…', async () => {
        await api('/indeed-deck', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('14-slide Indeed presentation refreshed.');
      });
      return;
    }

    if (target.closest('[data-ai-organize]')) {
      await withBusy('Auto-organizing uploaded evidence with Gemini…', async () => {
        await api('/evidence/organize', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('Evidence organized across case study sections.');
      });
      return;
    }

    if (target.closest('[data-refresh-state]')) {
      await withBusy('Refreshing live Cloudflare D1 supply metrics…', async () => {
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
        showToast('Section updated by Gemini and saved to D1.');
      });
      return;
    }

    if (target.closest('[data-save-copy-current]')) {
      const existing = { ...(state.sections[editorSlug]?.content ?? {}) };
      const headline = (document.getElementById('ux-ed-headline') as HTMLInputElement | null)?.value.trim() ?? '';
      const summary = (document.getElementById('ux-ed-summary') as HTMLTextAreaElement | null)?.value.trim() ?? '';
      const authorNotes = (document.getElementById('ux-ed-notes') as HTMLTextAreaElement | null)?.value.trim() ?? '';
      const status = ((document.getElementById('ux-editor-status') as unknown as HTMLSelectElement | null)?.value ?? 'needs_review') as SectionStatus;
      if (headline) existing.headline = headline;
      if (editorSlug === 'analysis') existing.whatItDoes = summary;
      else existing.summary = summary;
      existing.authorNotes = authorNotes;
      await withBusy('Saving edits to Cloudflare D1…', async () => {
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
        showToast('Evidence removed.');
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

    const openAn = isAdmin ? target.closest<HTMLElement>('[data-open-annot]') : null;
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
        const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
        const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
        ev.annotations.push({
          id: `pin_${Date.now().toString(36)}`,
          x: Math.max(2, Math.min(98, x)),
          y: Math.max(2, Math.min(98, y)),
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
          await api('/evidence', {
            method: 'POST',
            body: JSON.stringify({
              id: ev.id,
              title: ev.title,
              description: ev.description,
              category: ev.category,
              evidenceType: ev.evidenceType,
              sourceUrl: ev.sourceUrl,
              relatedFeature: ev.relatedFeature,
              sectionSlug: ev.sectionSlug,
              verificationStatus: ev.verificationStatus,
              evidenceDate: ev.evidenceDate,
              annotations: ev.annotations,
            }),
          });
          annotatingEvId = null;
          await refreshState();
          showToast('Annotations saved to D1.');
        });
      }
      return;
    }

    if (target.closest('[data-close-present]')) {
      presentOpen = false;
      render();
      return;
    }
    const pStep = target.closest<HTMLElement>('[data-present-step]');
    if (pStep) {
      const delta = Number(pStep.dataset.presentStep) || 0;
      presentIdx = Math.max(0, Math.min(state.indeedDeck.length - 1, presentIdx + delta));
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
  });

  root.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement | HTMLTextAreaElement;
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
    if (t.classList.contains('sc-ba-range')) {
      baSplit = Number(t.value) || 50;
      const clip = root.querySelector<HTMLElement>('.sc-ba-before-clip');
      const div = root.querySelector<HTMLElement>('.sc-ba-divider');
      if (clip) clip.style.clipPath = `inset(0 ${100 - baSplit}% 0 0)`;
      if (div) div.style.left = `${baSplit}%`;
      return;
    }
    if (t.dataset.pinField && annotatingEvId) {
      const ev = state.evidence.find((x) => x.id === annotatingEvId);
      const idx = Number(t.dataset.pinIdx);
      if (ev && ev.annotations[idx]) {
        ev.annotations[idx][t.dataset.pinField as 'label' | 'note'] = t.value;
      }
    }
  });

  root.addEventListener('change', async (e) => {
    const t = e.target as HTMLInputElement | HTMLSelectElement;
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
    if (t.id === 'ux-editor-slug') {
      editorSlug = t.value;
      render();
      return;
    }
    if (isAdmin && t.dataset.checkGroup) {
      const group = t.dataset.checkGroup;
      const idx = Number(t.dataset.checkIdx);
      const sec = state.sections.handoff;
      if (sec && Array.isArray(sec.content[group]) && sec.content[group][idx]) {
        sec.content[group][idx].done = (t as HTMLInputElement).checked;
        await api('/section', { method: 'PUT', body: JSON.stringify({ slug: 'handoff', status: sec.status, content: sec.content }) }).catch(() => {});
        render();
      }
    }
  });

  root.addEventListener('submit', async (e) => {
    if (!isAdmin) return;
    const form = e.target as HTMLFormElement;
    if (form.id === 'ux-evidence-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const primaryFile = (form.querySelector<HTMLInputElement>('[name="primaryFile"]')?.files ?? [])[0];
      const beforeFile = (form.querySelector<HTMLInputElement>('[name="beforeFile"]')?.files ?? [])[0];
      await withBusy('Uploading evidence to D1…', async () => {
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
            verificationStatus: fd.get('verificationStatus'),
            evidenceDate: fd.get('evidenceDate'),
            fileData,
            beforeData,
            annotations: [],
          }),
        });
        await refreshState();
        showToast('Evidence added to Showcase Gallery.');
      });
      return;
    }
    if (form.id === 'ux-metric-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Logging verified metric…', async () => {
        await api('/metrics', {
          method: 'POST',
          body: JSON.stringify({
            name: fd.get('name'),
            value: fd.get('value'),
            unit: fd.get('unit'),
            dateRange: fd.get('dateRange'),
            source: fd.get('source'),
            notes: fd.get('notes'),
          }),
        });
        await refreshState();
        showToast('Verified metric logged.');
      });
      return;
    }
    if (form.id === 'ux-figma-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Linking Figma artifact…', async () => {
        const res = await api<{ apiConnected: boolean }>('/figma', {
          method: 'POST',
          body: JSON.stringify({
            figmaUrl: fd.get('figmaUrl'),
            fileName: fd.get('fileName'),
            componentName: fd.get('componentName'),
            sectionSlug: fd.get('sectionSlug'),
          }),
        });
        await refreshState();
        showToast(res.apiConnected ? 'Figma file synced via API.' : 'Figma URL linked.');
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
    if (e.key === 'Escape' && (studioOpen || lightboxEvId || annotatingEvId)) {
      studioOpen = false;
      lightboxEvId = null;
      annotatingEvId = null;
      render();
    }
  });

  render();
}
