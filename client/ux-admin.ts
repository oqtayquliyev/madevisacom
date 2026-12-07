// MadeVisa Admin — Interactive 12-Tab UX Case Study & Design Evidence Center.
// Communicates strictly with authenticated /admin/api/ux/* routes and persists all data to Cloudflare D1.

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

const TABS = [
  { id: 'overview', label: 'Overview', slug: 'overview' },
  { id: 'analysis', label: 'AI Product Analysis', slug: 'analysis' },
  { id: 'research', label: 'UX Research', slug: 'research' },
  { id: 'search', label: 'Search & Discovery', slug: 'search' },
  { id: 'journey', label: 'Candidate Journey', slug: 'journey' },
  { id: 'design-system', label: 'Design System', slug: 'design-system' },
  { id: 'decisions', label: 'Design Decisions', slug: 'decisions' },
  { id: 'handoff', label: 'Dev & Handoff', slug: 'handoff' },
  { id: 'analytics', label: 'Analytics & Metrics', slug: 'analytics' },
  { id: 'experiments', label: 'Experiments', slug: 'experiments' },
  { id: 'evidence', label: 'Evidence Library', slug: '' },
  { id: 'presentation', label: 'Presentation Builder', slug: '' },
] as const;

const STATUS_META: Record<SectionStatus, { label: string; cls: string }> = {
  analyzed: { label: 'Analyzed', cls: 'st-analyzed' },
  evidence_available: { label: 'Evidence available', cls: 'st-evidence' },
  needs_review: { label: 'Needs review', cls: 'st-review' },
  missing_evidence: { label: 'Missing evidence', cls: 'st-missing' },
  ready: { label: 'Ready to publish', cls: 'st-ready' },
};

const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

const fmt = (n: number) => (Number(n) || 0).toLocaleString('en-US');

const root = document.getElementById('ux-app');
const bootstrapEl = document.getElementById('ux-bootstrap');

if (root && bootstrapEl) {
  let state: WorkspaceState = JSON.parse(bootstrapEl.textContent || '{}');
  let activeTab: string = new URLSearchParams(location.search).get('tab') || 'overview';
  if (!TABS.some((t) => t.id === activeTab)) activeTab = 'overview';

  let activeJourneyIdx = 0;
  let activeSlideIdx = 0;
  let presentMode = false;
  let evidenceFilter = 'all';
  let searchAuditFilter = 'all';
  let annotatingEvidenceId: string | null = null;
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
    }, 5000);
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

  function statusBadge(status: SectionStatus): string {
    const m = STATUS_META[status] ?? STATUS_META.needs_review;
    return `<span class="ux-badge ${m.cls}">${esc(m.label)}</span>`;
  }

  function statusSelect(slug: string, current: SectionStatus): string {
    return `<select class="ux-select ux-status-sel" data-section-status="${esc(slug)}" aria-label="Section status">
      ${(Object.keys(STATUS_META) as SectionStatus[])
        .map((k) => `<option value="${k}"${k === current ? ' selected' : ''}>${esc(STATUS_META[k].label)}</option>`)
        .join('')}
    </select>`;
  }

  function sectionToolbar(slug: string, title: string, subtitle: string): string {
    const sec = state.sections[slug];
    const aiLabel = state.capabilities.geminiConfigured ? 'Draft / Refine with Gemini' : 'Run Gemini Writer';
    return `<div class="ux-sec-head">
      <div>
        <h2>${esc(title)}</h2>
        <p class="muted">${esc(subtitle)}</p>
      </div>
      <div class="ux-sec-actions">
        ${sec ? statusSelect(slug, sec.status) : ''}
        <button type="button" class="btn ghost" data-ai-section="${esc(slug)}">${esc(aiLabel)}</button>
        <button type="button" class="btn primary" data-save-section="${esc(slug)}">Save Changes</button>
      </div>
    </div>`;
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

  // ---------------------------------------------------------------------------
  // Tab Renderers
  // ---------------------------------------------------------------------------

  function renderOverviewTab(): string {
    const ov = state.sections.overview?.content ?? {};
    const t = state.liveMetrics.totals;
    const readyCount = Object.values(state.sections).filter((s) => s.status === 'ready' || s.status === 'evidence_available').length;

    return `
      <div class="ux-grid-top">
        <div class="card ux-completeness-card">
          <div class="ux-comp-head">
            <div>
              <span class="ux-eyebrow">Indeed UX/UI Application Readiness</span>
              <h2>Case Study Completeness</h2>
            </div>
            <div class="ux-comp-score">${state.completeness}%</div>
          </div>
          <div class="ux-progress"><div class="ux-progress-bar" style="width:${state.completeness}%"></div></div>
          <div class="ux-comp-meta">
            <span>${readyCount} / ${state.sectionMeta.length} sections with evidence or ready</span>
            <span>${state.evidence.length} evidence artifacts</span>
            <span>${state.decisions.length} logged decisions</span>
            <span>14-slide Indeed deck ready</span>
          </div>
          <div class="ux-quick-actions">
            <button type="button" class="btn primary" data-run-analysis>Run AI Product Analysis</button>
            <button type="button" class="btn ghost" data-build-deck>Refresh Indeed 14-Slide Deck</button>
            <button type="button" class="btn ghost" data-jump-tab="presentation">Open Presentation Builder →</button>
            <a class="btn ghost" href="/admin/ux-case-study/export/indeed-pdf" target="_blank" rel="noopener">Export PDF Deck ↗</a>
          </div>
        </div>

        <div class="card ux-supply-card">
          <span class="ux-eyebrow">Verified Live Product Signals (${esc(state.capabilities.databaseType)})</span>
          <div class="ux-mini-kpis">
            <div><b>${fmt(t.liveJobs)}</b><span>Live jobs</span></div>
            <div><b>${fmt(t.visaJobs)}</b><span>Visa sponsored</span></div>
            <div><b>${fmt(t.companies)}</b><span>Employers</span></div>
            <div><b>${fmt(t.countries)}</b><span>Countries</span></div>
            <div><b>${fmt(t.visaGuideCount)}</b><span>Visa guides</span></div>
            <div><b>0</b><span>Candidate accounts (by design)</span></div>
          </div>
          <p class="muted small">Window: ${esc(state.liveMetrics.dateRange.windowLabel)} · Every metric is queried directly from D1; untracked behavioral metrics are marked Unavailable.</p>
        </div>
      </div>

      <section class="card">
        <div class="card-h">
          <h2>Case Study Section Status Matrix</h2>
          <span class="muted small">Click any section to inspect, attach evidence, or edit</span>
        </div>
        <div class="ux-matrix">
          ${state.sectionMeta
            .map((m) => {
              const sec = state.sections[m.slug];
              const evCount = state.evidence.filter((e) => e.sectionSlug === m.slug).length;
              return `<button type="button" class="ux-matrix-row" data-jump-tab="${esc(m.tabId)}">
                <div class="ux-matrix-main">
                  <strong>${esc(m.title)}</strong>
                  <span>${esc(m.description)}</span>
                </div>
                <div class="ux-matrix-right">
                  <span class="ux-chip">${evCount} evidence</span>
                  ${sec?.aiGenerated ? '<span class="ux-chip ux-chip-ai">AI drafted</span>' : ''}
                  ${statusBadge(sec?.status ?? m.defaultStatus)}
                </div>
              </button>`;
            })
            .join('')}
        </div>
      </section>

      <section class="card" data-editor-form="overview">
        ${sectionToolbar('overview', 'A. Product Overview', 'Core positioning, problem statement, end-to-end ownership, and technology scope for your portfolio.')}
        <div class="ux-form-grid">
          <label class="ux-field ux-span-2"><span>Case Study Headline</span><input type="text" name="headline" value="${esc(ov.headline)}"></label>
          <label class="ux-field ux-span-2"><span>Product Introduction</span><textarea name="summary" rows="3">${esc(ov.summary)}</textarea></label>
          <label class="ux-field"><span>Problem Statement</span><textarea name="problemStatement" rows="3">${esc(ov.problemStatement)}</textarea></label>
          <label class="ux-field"><span>Target Audience</span><textarea name="targetAudience" rows="3">${esc(ov.targetAudience)}</textarea></label>
          <label class="ux-field"><span>Business Objectives</span><textarea name="businessObjectives" rows="3">${esc(ov.businessObjectives)}</textarea></label>
          <label class="ux-field"><span>My Role &amp; End-to-End Ownership</span><textarea name="roleAndOwnership" rows="3">${esc(ov.roleAndOwnership)}</textarea></label>
          <label class="ux-field ux-span-2"><span>Product Scope &amp; Technologies Used</span><textarea name="scopeAndStack" rows="2">${esc(ov.scopeAndStack)}</textarea></label>
          <label class="ux-field ux-span-2"><span>Author Guidance for Gemini (optional)</span><input type="text" name="authorNotes" value="${esc(ov.authorNotes)}" placeholder="e.g., Emphasize solo speed, zero-account UX trade-offs, and cross-border complexity"></label>
        </div>
      </section>
    `;
  }

  function renderAnalysisTab(): string {
    const an = state.sections.analysis?.content ?? {};
    const verified: string[] = Array.isArray(an.verifiedItems) ? an.verifiedItems : [];
    const inferred: string[] = Array.isArray(an.inferredItems) ? an.inferredItems : [];
    const missing: string[] = Array.isArray(an.missingItems) ? an.missingItems : [];

    return `
      <section class="card">
        <div class="ux-sec-head">
          <div>
            <h2>1. AI Product Analysis Engine</h2>
            <p class="muted">Audits all MadeVisa pages, search &amp; filter mechanics, D1 schema, responsive layouts, SEO, and admin flows — separating verified facts from hypotheses and missing evidence.</p>
          </div>
          <div class="ux-sec-actions">
            ${statusSelect('analysis', state.sections.analysis?.status ?? 'analyzed')}
            <button type="button" class="btn primary" data-run-analysis>Run Live Gemini Product Analysis</button>
          </div>
        </div>

        <div class="ux-truth-grid">
          <div class="ux-truth-col truth-verified">
            <h3>Verified Functionality</h3>
            <p class="small muted">Observed directly in MadeVisa code &amp; live Cloudflare D1</p>
            <ul>${verified.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>Run analysis to populate.</li>'}</ul>
          </div>
          <div class="ux-truth-col truth-inferred">
            <h3>Inferred / AI Hypotheses</h3>
            <p class="small muted">Reasoned UX hypotheses — not yet validated by user tests</p>
            <ul>${inferred.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>Run analysis to populate.</li>'}</ul>
          </div>
          <div class="ux-truth-col truth-missing">
            <h3>Missing Evidence &amp; Platform Gaps</h3>
            <p class="small muted">Explicitly absent features, analytics, or design artifacts</p>
            <ul>${missing.map((x) => `<li>${esc(x)}</li>`).join('') || '<li>None listed.</li>'}</ul>
          </div>
        </div>
      </section>

      <section class="card" data-editor-form="analysis">
        <div class="card-h">
          <h2>Structured 7-Part Product Breakdown</h2>
          <button type="button" class="btn primary" data-save-section="analysis">Save Edits</button>
        </div>
        <div class="ux-form-grid">
          <label class="ux-field"><span>1. What MadeVisa Does</span><textarea name="whatItDoes" rows="3">${esc(an.whatItDoes)}</textarea></label>
          <label class="ux-field"><span>2. What Problem It Solves</span><textarea name="problemSolved" rows="3">${esc(an.problemSolved)}</textarea></label>
          <label class="ux-field"><span>3. Target Users</span><textarea name="targetUsers" rows="3">${esc(an.targetUsers)}</textarea></label>
          <label class="ux-field"><span>4. Main User Journeys</span><textarea name="mainJourneys" rows="3">${esc(an.mainJourneys)}</textarea></label>
          <label class="ux-field"><span>5. Key Product Features</span><textarea name="keyFeatures" rows="3">${esc(an.keyFeatures)}</textarea></label>
          <label class="ux-field"><span>6. Technical Architecture (High Level)</span><textarea name="techArchitecture" rows="3">${esc(an.techArchitecture)}</textarea></label>
          <label class="ux-field ux-span-2"><span>7. My Actual Contribution (Solo End-to-End Ownership)</span><textarea name="creatorContribution" rows="2">${esc(an.creatorContribution)}</textarea></label>
        </div>
      </section>

      <section class="card">
        <div class="card-h">
          <h2>Audited Application Surface Map (${state.inventory.routes.length} Routes)</h2>
          <span class="ux-badge st-ready">Verified in worker/index.ts</span>
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>Route</th><th>Surface Name</th><th>Type</th><th>Code Reference</th></tr></thead>
            <tbody>
              ${state.inventory.routes
                .map((r: any) => `<tr><td><code>${esc(r.path)}</code></td><td><strong>${esc(r.name)}</strong></td><td>${esc(r.type)}</td><td class="muted small">${esc(r.codeRef)}</td></tr>`)
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderResearchTab(): string {
    const res = state.sections.research?.content ?? {};
    const personas: any[] = Array.isArray(res.personas) ? res.personas : [];
    const verifiedObs: string[] = Array.isArray(res.verifiedObservations) ? res.verifiedObservations : [];
    const hyps: string[] = Array.isArray(res.hypotheses) ? res.hypotheses : [];

    return `
      <section class="card" data-editor-form="research">
        ${sectionToolbar('research', 'B. UX Research & Product Thinking', 'Strictly separates verified codebase/supply observations from AI-generated candidate hypotheses.')}

        <div class="ux-callout ux-callout-warn">
          <strong>Research Integrity Guardrail:</strong> Personas and behavioral hypotheses below are labeled <em>AI Hypothesis</em> unless backed by uploaded interview/usability artifacts in the Evidence Library.
        </div>

        <h3 class="ux-subh">Candidate Personas (Evidence-Grounded Hypotheses)</h3>
        <div class="ux-cards-2">
          ${personas
            .map(
              (p) => `<div class="ux-subcard">
                <div class="ux-subcard-top">
                  <strong>${esc(p.name)}</strong>
                  <span class="ux-badge ${p.tag === 'verified' ? 'st-ready' : 'st-review'}">${p.tag === 'verified' ? 'Verified Research' : 'AI Hypothesis'}</span>
                </div>
                <p class="small">${esc(p.profile)}</p>
                <p class="small"><strong>Goals:</strong> ${esc(p.goals)}</p>
                <p class="small"><strong>Pain Points:</strong> ${esc(p.painPoints)}</p>
              </div>`
            )
            .join('')}
        </div>

        <div class="ux-form-grid" style="margin-top:18px;">
          <label class="ux-field">
            <span>Verified Product &amp; Supply Observations (1 per line)</span>
            <textarea name="verifiedObservations_lines" rows="5">${esc(verifiedObs.join('\n'))}</textarea>
          </label>
          <label class="ux-field">
            <span>AI-Generated UX Hypotheses &amp; Opportunity Areas (1 per line)</span>
            <textarea name="hypotheses_lines" rows="5">${esc(hyps.join('\n'))}</textarea>
          </label>
          <label class="ux-field ux-span-2">
            <span>Employer-Side Scope Note (Verified)</span>
            <textarea name="employerSideNotes" rows="2">${esc(res.employerSideNotes)}</textarea>
          </label>
          <label class="ux-field ux-span-2">
            <span>Author Research Notes (paste any real user feedback you collected)</span>
            <textarea name="authorNotes" rows="2" placeholder="Paste real candidate quotes, DMs, or usability notes to ground Gemini's next draft...">${esc(res.authorNotes)}</textarea>
          </label>
        </div>
      </section>
    `;
  }

  function renderSearchTab(): string {
    const sec = state.sections.search?.content ?? {};
    const mechs: any[] = state.inventory.searchAndFiltering ?? [];
    const filtered = searchAuditFilter === 'all' ? mechs : mechs.filter((m) => m.status === searchAuditFilter);

    return `
      <section class="card" data-editor-form="search">
        ${sectionToolbar('search', 'C & D. Search, Filtering & Job Discovery Experience', 'Deep Indeed-focused documentation of MadeVisa’s search architecture, filters, job cards, detail pages, and edge states.')}

        <div class="ux-form-grid">
          <label class="ux-field ux-span-2"><span>Search &amp; Filtering Architecture Narrative</span><textarea name="summary" rows="3">${esc(sec.summary)}</textarea></label>
          <label class="ux-field"><span>Job Card &amp; Visa Strip Visual Hierarchy</span><textarea name="cardHierarchyRationale" rows="3">${esc(sec.cardHierarchyRationale)}</textarea></label>
          <label class="ux-field"><span>Job Detail Page &amp; Apply Experience</span><textarea name="detailPageRationale" rows="3">${esc(sec.detailPageRationale)}</textarea></label>
          <label class="ux-field"><span>Verified UX Strengths (1 per line)</span><textarea name="keyStrengths_lines" rows="4">${esc((sec.keyStrengths ?? []).join('\n'))}</textarea></label>
          <label class="ux-field"><span>Identified Discovery Gaps &amp; Opportunities (1 per line)</span><textarea name="identifiedGaps_lines" rows="4">${esc((sec.identifiedGaps ?? []).join('\n'))}</textarea></label>
          <label class="ux-field ux-span-2"><span>Author Notes for Gemini</span><input type="text" name="authorNotes" value="${esc(sec.authorNotes)}" placeholder="e.g., Focus on how client-side JSON filtering achieves sub-150ms latency for international candidates"></label>
        </div>
      </section>

      <section class="card">
        <div class="card-h">
          <h2>14-Point Search &amp; Filtering Codebase Audit (Indeed Core Competency)</h2>
          <div class="ux-filter-pills">
            <button type="button" class="ux-pill-btn ${searchAuditFilter === 'all' ? 'is-on' : ''}" data-search-filter="all">All (${mechs.length})</button>
            <button type="button" class="ux-pill-btn ${searchAuditFilter === 'verified' ? 'is-on' : ''}" data-search-filter="verified">Verified (${mechs.filter((m) => m.status === 'verified').length})</button>
            <button type="button" class="ux-pill-btn ${searchAuditFilter === 'missing' ? 'is-on' : ''}" data-search-filter="missing">Missing / Gap (${mechs.filter((m) => m.status === 'missing').length})</button>
          </div>
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>Search / Filter Capability</th><th>Status</th><th>Actual Implementation</th><th>Indeed Portfolio Angle</th><th>Code Ref</th></tr></thead>
            <tbody>
              ${filtered
                .map(
                  (m) => `<tr>
                    <td><strong>${esc(m.aspect)}</strong></td>
                    <td><span class="ux-badge ${m.status === 'verified' ? 'st-ready' : 'st-missing'}">${m.status === 'verified' ? 'Verified' : 'Not Implemented'}</span></td>
                    <td>${esc(m.implementation)}</td>
                    <td class="small">${esc(m.indeedRelevance)}</td>
                    <td class="muted small"><code>${esc(m.codeRef)}</code></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function renderJourneyTab(): string {
    const stages: any[] = state.inventory.candidateJourney ?? [];
    const active = stages[activeJourneyIdx] ?? stages[0];
    const sec = state.sections.journey?.content ?? {};
    const bps: any[] = state.inventory.designSystem?.breakpoints ?? [];

    return `
      <section class="card">
        <div class="card-h">
          <h2>E. Interactive Candidate Journey Flow Diagram</h2>
          <span class="ux-badge st-ready">Verified End-to-End Flow · Zero Candidate Login</span>
        </div>

        <div class="ux-flow-diagram" role="list" aria-label="Candidate journey stages">
          ${stages
            .map(
              (st, idx) => `
              <button type="button" class="ux-flow-node ${idx === activeJourneyIdx ? 'is-active' : ''}" data-journey-idx="${idx}">
                <span class="ux-flow-step">0${st.step}</span>
                <strong>${esc(st.label)}</strong>
                <small>${esc(st.route)}</small>
              </button>
              ${idx < stages.length - 1 ? '<span class="ux-flow-arrow" aria-hidden="true">→</span>' : ''}
            `
            )
            .join('')}
        </div>

        ${
          active
            ? `<div class="ux-stage-detail">
                <div class="ux-stage-head">
                  <h3>Stage 0${active.step}: ${esc(active.label)}</h3>
                  <code>${esc(active.codeRef)}</code>
                </div>
                <div class="ux-cards-3">
                  <div class="ux-subcard"><span class="ux-eyebrow">Candidate Goal</span><p>${esc(active.userGoal)}</p></div>
                  <div class="ux-subcard"><span class="ux-eyebrow">Verified UI Implementation</span><p>${esc(active.actualUi)}</p></div>
                  <div class="ux-subcard"><span class="ux-eyebrow">Observed Friction / Opportunity</span><p>${esc(active.frictionPoint)}</p></div>
                </div>
              </div>`
            : ''
        }

        <div class="ux-callout" style="margin-top:16px;">
          <strong>Verified Missing Account Features (Intentional Trade-Off):</strong>
          ${(state.inventory.missingPlatformFeatures ?? []).map((x: string) => `<span class="ux-inline-tag">${esc(x.split('(')[0].trim())}</span>`).join(' ')}
        </div>
      </section>

      <section class="card">
        <div class="card-h">
          <h2>F. Responsive UX Comparison (Desktop · Tablet · Mobile)</h2>
          <span class="ux-badge st-analyzed">Audited in public/retro.css</span>
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>Viewport Tier</th><th>Breakpoint</th><th>Grid &amp; Layout Adaptation</th><th>Navigation Behavior</th><th>Search, Filters &amp; Cards</th></tr></thead>
            <tbody>
              ${bps
                .map(
                  (b) => `<tr>
                    <td><strong>${esc(b.viewport)}</strong></td>
                    <td><code>${esc(b.width)}</code></td>
                    <td>${esc(b.layoutChanges)}</td>
                    <td>${esc(b.navigationBehavior)}</td>
                    <td>${esc(b.filterAndCards)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" data-editor-form="journey">
        ${sectionToolbar('journey', 'Candidate Journey & Responsive Narrative', 'Editable synthesis for your portfolio narrative and Indeed slides.')}
        <div class="ux-form-grid">
          <label class="ux-field ux-span-2"><span>End-to-End Journey Summary</span><textarea name="summary" rows="3">${esc(sec.summary)}</textarea></label>
          <label class="ux-field"><span>Responsive UX Strategy</span><textarea name="responsiveNarrative" rows="3">${esc(sec.responsiveNarrative)}</textarea></label>
          <label class="ux-field"><span>Zero-Account Product Trade-Off</span><textarea name="accountTradeoff" rows="3">${esc(sec.accountTradeoff)}</textarea></label>
        </div>
      </section>
    `;
  }

  function renderDesignSystemTab(): string {
    const ds = state.inventory.designSystem;
    const sec = state.sections['design-system']?.content ?? {};

    return `
      <section class="card">
        <div class="card-h">
          <h2>G. Live Visual Component &amp; Token Inventory</h2>
          <span class="ux-badge st-evidence">Extracted from public/retro.css &amp; public/admin.css</span>
        </div>

        <h3 class="ux-subh">1. Color Tokens (Light &amp; Dark Mode)</h3>
        <div class="ux-swatches">
          ${(ds.colors ?? [])
            .map(
              (c: any) => `<div class="ux-swatch">
                <div class="ux-swatch-pair">
                  <span style="background:${esc(c.lightValue)}" title="Light: ${esc(c.lightValue)}"></span>
                  <span style="background:${esc(c.darkValue)}" title="Dark: ${esc(c.darkValue)}"></span>
                </div>
                <strong>${esc(c.name)}</strong>
                <code>${esc(c.lightValue)} / ${esc(c.darkValue)}</code>
                <small class="muted">${esc(c.usage)}</small>
              </div>`
            )
            .join('')}
        </div>

        <h3 class="ux-subh">2. Typography System</h3>
        <div class="ux-cards-2">
          ${(ds.typography ?? [])
            .map(
              (ty: any) => `<div class="ux-subcard">
                <span class="ux-eyebrow">${esc(ty.role)}</span>
                <div class="ux-type-specimen" style="font-family:${ty.family.includes('Mono') ? "'Space Mono', monospace" : "'Plus Jakarta Sans', sans-serif"}">
                  ${esc(ty.family)} — Aa Bb 0123
                </div>
                <p class="small muted">Weights: ${esc(ty.weights)} · ${esc(ty.usage)}</p>
              </div>`
            )
            .join('')}
        </div>

        <h3 class="ux-subh">3. Live Production UI Specimens</h3>
        <div class="ux-specimens">
          <div class="ux-spec-box">
            <span class="ux-eyebrow">Search &amp; Controls Specimen</span>
            <div class="ux-mock-search">
              <input type="text" readonly value="Senior UX Designer · Berlin" aria-label="Search bar specimen">
              <span class="ux-mock-sel">Germany ▾</span>
              <span class="ux-mock-sel">7d ▾</span>
            </div>
            <div class="ux-mock-chips">
              <span class="ux-tag-new">NEW</span>
              <span class="ux-tag-visa">VISA</span>
              <span class="ux-tag-remote">REMOTE</span>
              <span class="btn primary" style="pointer-events:none">Apply directly</span>
              <span class="btn ghost" style="pointer-events:none">Copy link</span>
            </div>
          </div>

          <div class="ux-spec-box">
            <span class="ux-eyebrow">Notched Job Card Specimen</span>
            <div class="ux-mock-card">
              <div class="ux-mock-notch"><b>3h</b><small>ago</small></div>
              <div class="ux-mock-chips"><span class="ux-tag-new">NEW</span><span class="ux-tag-visa">VISA</span></div>
              <div class="ux-mock-title">Senior Product Designer — Search</div>
              <div class="muted small">Acme Global · Berlin, Germany · remote</div>
            </div>
          </div>
        </div>

        <h3 class="ux-subh">4. Audited Component Inventory &amp; Known Inconsistencies</h3>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>Component</th><th>Category</th><th>States Covered</th><th>Documented UI Debt / Inconsistency</th><th>Code Ref</th></tr></thead>
            <tbody>
              ${(ds.components ?? [])
                .map(
                  (c: any) => `<tr>
                    <td><strong>${esc(c.name)}</strong><div class="small muted">${esc(c.implementation)}</div></td>
                    <td><span class="ux-chip">${esc(c.category)}</span></td>
                    <td class="small">${esc(c.states)}</td>
                    <td class="small">${esc(c.inconsistencyNote)}</td>
                    <td class="muted small"><code>${esc(c.codeRef)}</code></td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card" data-editor-form="design-system">
        ${sectionToolbar('design-system', 'Design System Narrative & Governance', 'Explain how tokens scale and how remaining UI debt will be consolidated.')}
        <div class="ux-form-grid">
          <label class="ux-field ux-span-2"><span>Design System Summary</span><textarea name="summary" rows="3">${esc(sec.summary)}</textarea></label>
          <label class="ux-field ux-span-2"><span>Governance &amp; Consolidation Plan</span><textarea name="governanceNotes" rows="3">${esc(sec.governanceNotes)}</textarea></label>
        </div>
      </section>
    `;
  }

  function renderDecisionsTab(): string {
    const imgEvidence = state.evidence.filter((e) => e.fileData && e.fileMime.startsWith('image/'));
    const evMap = new Map(state.evidence.map((e) => [e.id, e]));

    return `
      <section class="card">
        <div class="ux-sec-head">
          <div>
            <h2>H. Design Decisions &amp; Iterations Log</h2>
            <p class="muted">Document real product trade-offs, attach Before/After screenshots from your Evidence Library, and run Gemini UX critiques.</p>
          </div>
          <div class="ux-sec-actions">
            ${statusSelect('decisions', state.sections.decisions?.status ?? 'needs_review')}
          </div>
        </div>

        <div class="ux-decisions-list">
          ${state.decisions
            .map((d) => {
              const bef = d.beforeEvidenceId ? evMap.get(d.beforeEvidenceId) : undefined;
              const aft = d.afterEvidenceId ? evMap.get(d.afterEvidenceId) : undefined;
              return `<article class="ux-decision-card">
                <div class="ux-subcard-top">
                  <div>
                    <span class="ux-eyebrow">${esc(d.feature || 'Core UX')}</span>
                    <h3>${esc(d.title)}</h3>
                  </div>
                  <div class="ux-sec-actions">
                    ${statusBadge(d.status)}
                    <button type="button" class="btn ghost" data-critique-decision="${esc(d.id)}">AI UX Critique</button>
                    <button type="button" class="btn ghost ux-danger" data-delete-decision="${esc(d.id)}">Delete</button>
                  </div>
                </div>
                <div class="ux-cards-2">
                  <div>
                    <p class="small"><strong>Problem:</strong> ${esc(d.problem)}</p>
                    <p class="small"><strong>Original Decision:</strong> ${esc(d.originalDecision)}</p>
                    <p class="small"><strong>Alternatives Considered:</strong> ${esc(d.alternatives)}</p>
                  </div>
                  <div>
                    <p class="small"><strong>Rationale:</strong> ${esc(d.rationale)}</p>
                    <p class="small"><strong>Next Improvements:</strong> ${esc(d.improvements)}</p>
                  </div>
                </div>
                ${
                  bef?.fileData || aft?.fileData
                    ? `<div class="ux-ba-grid">
                        <figure>${bef?.fileData ? `<img src="${esc(bef.fileData)}" alt="Before: ${esc(bef.title)}">` : '<div class="ux-ba-empty">No Before screenshot attached</div>'}<figcaption>Before${bef ? `: ${esc(bef.title)}` : ''}</figcaption></figure>
                        <figure>${aft?.fileData ? `<img src="${esc(aft.fileData)}" alt="After: ${esc(aft.title)}">` : '<div class="ux-ba-empty">No After screenshot attached</div>'}<figcaption>After${aft ? `: ${esc(aft.title)}` : ''}</figcaption></figure>
                      </div>`
                    : ''
                }
                ${d.aiSuggestions ? `<div class="ux-ai-box"><strong>Gemini UX Critique &amp; Suggestions:</strong><pre>${esc(d.aiSuggestions)}</pre></div>` : ''}
              </article>`;
            })
            .join('')}
        </div>
      </section>

      <section class="card">
        <div class="card-h"><h2>Add New Design Decision / Iteration</h2></div>
        <form id="ux-decision-form" class="ux-form-grid">
          <label class="ux-field"><span>Decision Title *</span><input type="text" name="title" required placeholder="e.g., Simplified Visa Strip Card Hierarchy"></label>
          <label class="ux-field"><span>Feature / Page</span><input type="text" name="feature" placeholder="e.g., /jobs/visa-sponsorship"></label>
          <label class="ux-field"><span>Problem Identified</span><textarea name="problem" rows="2"></textarea></label>
          <label class="ux-field"><span>Original Design Decision</span><textarea name="originalDecision" rows="2"></textarea></label>
          <label class="ux-field"><span>Alternatives Considered</span><textarea name="alternatives" rows="2"></textarea></label>
          <label class="ux-field"><span>Rationale for Final Choice</span><textarea name="rationale" rows="2"></textarea></label>
          <label class="ux-field ux-span-2"><span>Planned Future Improvements</span><textarea name="improvements" rows="2"></textarea></label>
          <label class="ux-field">
            <span>Before Screenshot (from Evidence Library)</span>
            <select name="beforeEvidenceId">
              <option value="">— None —</option>
              ${imgEvidence.map((e) => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join('')}
            </select>
          </label>
          <label class="ux-field">
            <span>After Screenshot (from Evidence Library)</span>
            <select name="afterEvidenceId">
              <option value="">— None —</option>
              ${imgEvidence.map((e) => `<option value="${esc(e.id)}">${esc(e.title)}</option>`).join('')}
            </select>
          </label>
          <div class="ux-span-2"><button type="submit" class="btn primary">Save Design Decision</button></div>
        </form>
      </section>
    `;
  }

  function renderHandoffTab(): string {
    const sec = state.sections.handoff?.content ?? {};
    const handoffList: { item: string; done: boolean }[] = Array.isArray(sec.handoffChecklist) ? sec.handoffChecklist : [];
    const qaList: { item: string; done: boolean }[] = Array.isArray(sec.qaChecklist) ? sec.qaChecklist : [];

    return `
      <section class="card">
        <div class="card-h">
          <h2>I. Production Architecture &amp; Engineering Alignment</h2>
          <span class="ux-badge st-ready">Verified Solo End-to-End Delivery</span>
        </div>

        <div class="ux-arch-flow">
          <div class="ux-arch-box"><span>Ingestion</span><strong>GitHub Actions (15m)</strong><small>fetcher/run.ts -> ATS APIs</small></div>
          <span class="ux-flow-arrow">→</span>
          <div class="ux-arch-box"><span>Storage</span><strong>Cloudflare D1 SQLite</strong><small>jobs · blobs · runs · ux_*</small></div>
          <span class="ux-flow-arrow">→</span>
          <div class="ux-arch-box"><span>Edge SSR</span><strong>Cloudflare Worker</strong><small>HTML SSR + 5m Edge Cache + SEO</small></div>
          <span class="ux-flow-arrow">→</span>
          <div class="ux-arch-box"><span>Browser UX</span><strong>esbuild TypeScript</strong><small>Instant Filter + Local CV Match</small></div>
        </div>

        <div class="ux-cards-2" style="margin-top:18px;">
          <div class="ux-subcard">
            <div class="card-h"><h3>Developer Handoff Checklist</h3><span class="small muted">${handoffList.filter((i) => i.done).length}/${handoffList.length}</span></div>
            <ul class="ux-checklist">
              ${handoffList
                .map(
                  (c, idx) => `<li><label><input type="checkbox" data-check-group="handoffChecklist" data-check-idx="${idx}" ${c.done ? 'checked' : ''}><span>${esc(c.item)}</span></label></li>`
                )
                .join('')}
            </ul>
          </div>
          <div class="ux-subcard">
            <div class="card-h"><h3>Design QA Checklist</h3><span class="small muted">${qaList.filter((i) => i.done).length}/${qaList.length}</span></div>
            <ul class="ux-checklist">
              ${qaList
                .map(
                  (c, idx) => `<li><label><input type="checkbox" data-check-group="qaChecklist" data-check-idx="${idx}" ${c.done ? 'checked' : ''}><span>${esc(c.item)}</span></label></li>`
                )
                .join('')}
            </ul>
          </div>
        </div>
      </section>

      <section class="card" data-editor-form="handoff">
        ${sectionToolbar('handoff', 'Ownership & Cross-Functional Readiness Narrative', 'Be transparent about solo ownership while showing readiness to partner with Indeed engineers.')}
        <div class="ux-form-grid">
          <label class="ux-field ux-span-2"><span>Verified Solo Ownership Scope</span><textarea name="ownershipModel" rows="3">${esc(sec.ownershipModel)}</textarea></label>
          <label class="ux-field ux-span-2"><span>Engineering Collaboration &amp; Handoff Practice</span><textarea name="collaborationReadiness" rows="3">${esc(sec.collaborationReadiness)}</textarea></label>
        </div>
      </section>
    `;
  }

  function renderAnalyticsTab(): string {
    const m = state.liveMetrics;
    const t = m.totals;
    const maxCountry = Math.max(1, ...(m.topCountries ?? []).map((c: any) => c.total));
    const maxPlat = Math.max(1, ...(m.platforms ?? []).map((p: any) => p.total));

    return `
      <section class="card">
        <div class="ux-sec-head">
          <div>
            <h2>J. Verified Product Analytics &amp; Supply Outcomes</h2>
            <p class="muted">Source: <strong>${esc(m.dataSource)}</strong> · Date range: <strong>${esc(m.dateRange.windowLabel)}</strong></p>
          </div>
          <div class="ux-sec-actions">
            ${statusSelect('analytics', state.sections.analytics?.status ?? 'evidence_available')}
            <button type="button" class="btn ghost" data-refresh-state>Refresh Live D1 Data</button>
          </div>
        </div>

        <div class="kpis" style="margin-top:12px;">
          <div class="kpi"><span class="kpi-l">Live Jobs (D1)</span><span class="kpi-v">${fmt(t.liveJobs)}</span><span class="kpi-s">+${fmt(t.new7d)} posted in 7d</span></div>
          <div class="kpi"><span class="kpi-l">Visa Sponsorship</span><span class="kpi-v">${fmt(t.visaJobs)}</span><span class="kpi-s">${m.percentages.visaRate}% explicitly offered</span></div>
          <div class="kpi"><span class="kpi-l">Remote Roles</span><span class="kpi-v">${fmt(t.remoteJobs)}</span><span class="kpi-s">${m.percentages.remoteRate}% of supply</span></div>
          <div class="kpi"><span class="kpi-l">Salary Disclosed</span><span class="kpi-v">${fmt(t.salaryShown)}</span><span class="kpi-s">${m.percentages.salaryRate}% transparent pay</span></div>
          <div class="kpi"><span class="kpi-l">Employers / Countries</span><span class="kpi-v">${fmt(t.companies)}</span><span class="kpi-s">across ${fmt(t.countries)} countries</span></div>
          <div class="kpi"><span class="kpi-l">Ingestion Runs</span><span class="kpi-v">${fmt(t.runsRecorded)}</span><span class="kpi-s">${t.visaGuideCount} country visa guides</span></div>
        </div>

        <div class="grid2" style="margin-top:18px;">
          <div class="ux-subcard">
            <div class="card-h"><h3>Top Countries by Live Jobs</h3><span class="small muted">Solid bars · D1 verified</span></div>
            <div class="ux-hbar-list">
              ${(m.topCountries ?? [])
                .slice(0, 8)
                .map(
                  (c: any) => `<div class="ux-hbar-row">
                    <span class="ux-hbar-label">${esc(c.name)}</span>
                    <div class="ux-hbar-track"><div class="ux-hbar-fill" style="width:${Math.max(4, Math.round((c.total / maxCountry) * 100))}%"></div></div>
                    <span class="ux-hbar-val">${fmt(c.total)} <small class="muted">(${fmt(c.visa)} visa)</small></span>
                  </div>`
                )
                .join('') || '<p class="muted small">No country rows in this local D1 database yet.</p>'}
            </div>
          </div>

          <div class="ux-subcard">
            <div class="card-h"><h3>ATS Platform Distribution</h3><span class="small muted">Direct employer feeds</span></div>
            <div class="ux-hbar-list">
              ${(m.platforms ?? [])
                .slice(0, 8)
                .map(
                  (p: any) => `<div class="ux-hbar-row">
                    <span class="ux-hbar-label">${esc(p.label)}</span>
                    <div class="ux-hbar-track"><div class="ux-hbar-fill ux-hbar-emerald" style="width:${Math.max(4, Math.round((p.total / maxPlat) * 100))}%"></div></div>
                    <span class="ux-hbar-val">${fmt(p.total)} <small class="muted">(${fmt(p.companies)} co.)</small></span>
                  </div>`
                )
                .join('') || '<p class="muted small">No platform rows in this local D1 database yet.</p>'}
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="card-h">
          <h2>Explicitly Unavailable / Untracked Metrics (Never Fabricated)</h2>
          <span class="ux-badge st-missing">Transparent Disclosure</span>
        </div>
        <div class="tbl-wrap">
          <table>
            <thead><tr><th>Metric</th><th>Status</th><th>Why It Is Unavailable</th><th>How to Measure / Enter</th></tr></thead>
            <tbody>
              ${(m.unavailableMetrics ?? [])
                .map(
                  (u: any) => `<tr>
                    <td><strong>${esc(u.metric)}</strong></td>
                    <td><span class="ux-badge st-missing">${esc(u.status)}</span></td>
                    <td class="small">${esc(u.reason)}</td>
                    <td class="small muted">${esc(u.recommendedSource)}</td>
                  </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="card-h">
          <h2>Verified Manual Metrics Log (e.g., Search Console, Cloudflare Analytics, Lighthouse)</h2>
          <span class="small muted">${state.manualMetrics.length} logged</span>
        </div>
        ${
          state.manualMetrics.length
            ? `<div class="tbl-wrap" style="margin-bottom:16px;"><table>
                <thead><tr><th>Metric</th><th>Value</th><th>Date Range</th><th>Verified Source</th><th>Notes</th><th></th></tr></thead>
                <tbody>
                  ${state.manualMetrics
                    .map(
                      (mm) => `<tr>
                        <td><strong>${esc(mm.name)}</strong></td>
                        <td><strong>${esc(mm.value)}</strong> ${esc(mm.unit)}</td>
                        <td class="small">${esc(mm.dateRange || '—')}</td>
                        <td class="small">${esc(mm.source)}</td>
                        <td class="small muted">${esc(mm.notes)}</td>
                        <td><button type="button" class="btn ghost ux-danger" data-delete-metric="${esc(mm.id)}">Remove</button></td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table></div>`
            : '<p class="muted small" style="margin-bottom:14px;">No manual external metrics recorded yet. Only enter real numbers with exact source and date range.</p>'
        }
        <form id="ux-metric-form" class="ux-form-grid">
          <label class="ux-field"><span>Metric Name *</span><input type="text" name="name" required placeholder="e.g., Mobile Lighthouse Performance"></label>
          <label class="ux-field"><span>Value *</span><input type="text" name="value" required placeholder="e.g., 96"></label>
          <label class="ux-field"><span>Unit</span><input type="text" name="unit" placeholder="e.g., / 100, clicks, ms"></label>
          <label class="ux-field"><span>Date Range</span><input type="text" name="dateRange" placeholder="e.g., Nov 1–30, 2026"></label>
          <label class="ux-field"><span>Verified Data Source *</span><input type="text" name="source" required placeholder="e.g., Google Search Console / PageSpeed Insights"></label>
          <label class="ux-field"><span>Context Notes</span><input type="text" name="notes" placeholder="Optional methodology or segment"></label>
          <div class="ux-span-2"><button type="submit" class="btn primary">Log Verified Metric</button></div>
        </form>
      </section>
    `;
  }

  function renderExperimentsTab(): string {
    const sec = state.sections.experiments?.content ?? {};
    const proposals: any[] = Array.isArray(sec.proposals) ? sec.proposals : [];

    return `
      <section class="card">
        <div class="ux-sec-head">
          <div>
            <h2>K. Proposed UX Experiments &amp; Roadmap</h2>
            <p class="muted">Every item below is explicitly labeled as a <strong>Proposed Experiment</strong> (not a completed A/B test) to showcase hypothesis-driven UX thinking for Indeed.</p>
          </div>
          <div class="ux-sec-actions">
            ${statusSelect('experiments', state.sections.experiments?.status ?? 'needs_review')}
            <button type="button" class="btn ghost" data-ai-section="experiments">Generate More with Gemini</button>
          </div>
        </div>

        <div class="ux-exp-grid">
          ${proposals
            .map(
              (exp, idx) => `<article class="ux-exp-card">
                <div class="ux-subcard-top">
                  <h3>${esc(exp.title)}</h3>
                  <div class="ux-sec-actions">
                    <span class="ux-badge st-review">${esc(exp.status || 'Proposed — Not Yet Executed')}</span>
                    <button type="button" class="btn ghost ux-danger" data-delete-exp="${idx}">Remove</button>
                  </div>
                </div>
                <dl class="ux-exp-dl">
                  <div><dt>Problem</dt><dd>${esc(exp.problem)}</dd></div>
                  <div><dt>Hypothesis</dt><dd>${esc(exp.hypothesis)}</dd></div>
                  <div><dt>Proposed UX Change</dt><dd>${esc(exp.proposedChange)}</dd></div>
                  <div><dt>Expected Impact</dt><dd>${esc(exp.expectedImpact)}</dd></div>
                  <div><dt>Primary Metric</dt><dd><strong>${esc(exp.primaryMetric)}</strong></dd></div>
                  <div><dt>Secondary Metric</dt><dd>${esc(exp.secondaryMetric)}</dd></div>
                  <div><dt>Validation Method</dt><dd>${esc(exp.validationMethod)}</dd></div>
                </dl>
              </article>`
            )
            .join('')}
        </div>
      </section>

      <section class="card">
        <div class="card-h"><h2>Add Proposed UX Experiment</h2></div>
        <form id="ux-exp-form" class="ux-form-grid">
          <label class="ux-field ux-span-2"><span>Experiment Title *</span><input type="text" name="title" required placeholder="e.g., Sticky Mobile Filter Bar on Country SEO Pages"></label>
          <label class="ux-field"><span>Problem</span><textarea name="problem" rows="2" required></textarea></label>
          <label class="ux-field"><span>Hypothesis</span><textarea name="hypothesis" rows="2" required></textarea></label>
          <label class="ux-field"><span>Proposed UX Change</span><textarea name="proposedChange" rows="2" required></textarea></label>
          <label class="ux-field"><span>Expected Impact</span><textarea name="expectedImpact" rows="2"></textarea></label>
          <label class="ux-field"><span>Primary Metric</span><input type="text" name="primaryMetric" required placeholder="e.g., Filter-to-job-click conversion rate"></label>
          <label class="ux-field"><span>Secondary Metric</span><input type="text" name="secondaryMetric" placeholder="e.g., Bounce rate / scroll depth"></label>
          <label class="ux-field ux-span-2"><span>Validation Method</span><input type="text" name="validationMethod" placeholder="e.g., 14-day 50/50 split test + 5 unmoderated usability tests"></label>
          <div class="ux-span-2"><button type="submit" class="btn primary">Add Proposed Experiment</button></div>
        </form>
      </section>
    `;
  }

  function renderEvidenceTab(): string {
    const items =
      evidenceFilter === 'all'
        ? state.evidence
        : state.evidence.filter((e) => e.category === evidenceFilter || e.sectionSlug === evidenceFilter);

    const annotItem = annotatingEvidenceId ? state.evidence.find((e) => e.id === annotatingEvidenceId) : null;

    return `
      <div class="ux-grid-2-wide">
        <section class="card">
          <div class="card-h">
            <h2>Upload Design Evidence Artifact</h2>
            <span class="small muted">Screenshots (PNG/JPG/WebP), Figma exports, PDFs, URLs, Before/After</span>
          </div>
          <form id="ux-evidence-form" class="ux-form-grid">
            <label class="ux-field"><span>Title *</span><input type="text" name="title" required placeholder="e.g., Search Bar & Filter Row (Desktop 1440px)"></label>
            <label class="ux-field">
              <span>Category</span>
              <select name="category">
                <option value="screenshot">UI Screenshot</option>
                <option value="before_after">Before / After Comparison</option>
                <option value="figma">Figma Export / Frame</option>
                <option value="research">Research / Usability Note</option>
                <option value="metric">Analytics / Lighthouse Export</option>
                <option value="code_ref">Code / Architecture Ref</option>
                <option value="pdf">PDF Document</option>
              </select>
            </label>
            <label class="ux-field">
              <span>Attach to Case Study Section</span>
              <select name="sectionSlug">
                ${state.sectionMeta.map((m) => `<option value="${esc(m.slug)}">${esc(m.title)}</option>`).join('')}
              </select>
            </label>
            <label class="ux-field">
              <span>Verification Status</span>
              <select name="verificationStatus">
                <option value="verified">Verified Evidence</option>
                <option value="needs_review">Needs Review</option>
                <option value="inferred">Hypothesis / Concept</option>
              </select>
            </label>
            <label class="ux-field"><span>Related Feature</span><input type="text" name="relatedFeature" placeholder="e.g., Job Cards, Filter Bar, CV Match"></label>
            <label class="ux-field"><span>Date</span><input type="date" name="evidenceDate" value="${new Date().toISOString().slice(0, 10)}"></label>
            <label class="ux-field ux-span-2"><span>Source URL (optional: live page, Figma URL, PR, doc)</span><input type="url" name="sourceUrl" placeholder="https://madevisa.com/... or https://www.figma.com/design/..."></label>
            <label class="ux-field"><span>Primary Image / PDF (max 2 MB)</span><input type="file" name="primaryFile" accept="image/png,image/jpeg,image/webp,application/pdf"></label>
            <label class="ux-field"><span>Optional "Before" Image (for Before/After)</span><input type="file" name="beforeFile" accept="image/png,image/jpeg,image/webp"></label>
            <label class="ux-field ux-span-2"><span>Description / UX Context</span><textarea name="description" rows="2" placeholder="What does this artifact prove for the Indeed case study?"></textarea></label>
            <div class="ux-span-2 ux-sec-actions">
              <button type="submit" class="btn primary">Save to Evidence Library</button>
              <button type="button" class="btn ghost" data-ai-organize>Auto-Organize Evidence with Gemini</button>
            </div>
          </form>
        </section>

        <section class="card">
          <div class="card-h">
            <h2>Figma Integration &amp; Missing Evidence Checklist</h2>
            <span class="ux-badge ${state.capabilities.figmaConfigured ? 'st-ready' : 'st-review'}">
              ${state.capabilities.figmaConfigured ? 'Figma REST API Connected' : 'Manual Figma Link Mode'}
            </span>
          </div>
          <p class="small muted">
            ${
              state.capabilities.figmaConfigured
                ? 'FIGMA_ACCESS_TOKEN is active on the server. Linked Figma files automatically fetch real file names and thumbnails.'
                : 'No Figma API token is configured on the server. You can link Figma design/frame URLs manually below (and optionally add FIGMA_ACCESS_TOKEN as a Worker secret for live metadata sync). We never fabricate Figma data.'
            }
          </p>

          <form id="ux-figma-form" class="ux-form-grid" style="margin-top:12px;">
            <label class="ux-field ux-span-2"><span>Figma File / Frame URL *</span><input type="url" name="figmaUrl" required placeholder="https://www.figma.com/design/..."></label>
            <label class="ux-field"><span>File / Frame Name</span><input type="text" name="fileName" placeholder="e.g., MadeVisa Design System v2"></label>
            <label class="ux-field"><span>Linked Component / Frame</span><input type="text" name="componentName" placeholder="e.g., Job Card / Filter Bar"></label>
            <label class="ux-field">
              <span>Map to Section</span>
              <select name="sectionSlug">
                ${state.sectionMeta.map((m) => `<option value="${esc(m.slug)}">${esc(m.shortTitle)}</option>`).join('')}
              </select>
            </label>
            <label class="ux-field"><span>Notes</span><input type="text" name="notes" placeholder="Optional context"></label>
            <div class="ux-span-2"><button type="submit" class="btn primary">Link Figma Artifact</button></div>
          </form>

          ${
            state.figmaLinks.length
              ? `<ul class="ux-figma-list">${state.figmaLinks
                  .map(
                    (f) => `<li>
                      <div>
                        <strong><a href="${esc(f.figmaUrl)}" target="_blank" rel="noopener">${esc(f.fileName)} ↗</a></strong>
                        <div class="small muted">${esc(f.componentName || f.frameName || 'Linked frame')} · Section: ${esc(f.sectionSlug)} · Status: ${esc(f.status)}</div>
                      </div>
                      <button type="button" class="btn ghost ux-danger" data-delete-figma="${esc(f.id)}">Remove</button>
                    </li>`
                  )
                  .join('')}</ul>`
              : ''
          }

          <h3 class="ux-subh" style="margin-top:18px;">Missing Evidence Checklist</h3>
          <ul class="ux-checklist">
            ${state.missingEvidenceChecklist
              .map(
                (item) => `<li class="${item.done ? 'is-done' : ''}">
                  <span>${item.done ? '✓' : '○'} ${esc(item.label)}</span>
                </li>`
              )
              .join('')}
          </ul>
        </section>
      </div>

      <section class="card">
        <div class="card-h">
          <h2>Stored Evidence Library (${items.length})</h2>
          <div class="ux-filter-pills">
            ${['all', 'screenshot', 'before_after', 'figma', 'research', 'metric', 'pdf']
              .map((cat) => `<button type="button" class="ux-pill-btn ${evidenceFilter === cat ? 'is-on' : ''}" data-ev-filter="${cat}">${esc(cat.replace('_', ' '))}</button>`)
              .join('')}
          </div>
        </div>

        ${
          items.length
            ? `<div class="ux-ev-grid">
                ${items
                  .map(
                    (e) => `<article class="ux-ev-card">
                      ${
                        e.fileData && e.fileMime.startsWith('image/')
                          ? `<div class="ux-ev-thumb">
                              <img src="${esc(e.fileData)}" alt="${esc(e.title)}">
                              ${e.annotations.map((a, i) => `<span class="ux-pin-dot" style="left:${a.x}%;top:${a.y}%" title="${esc(a.label)}: ${esc(a.note)}">${i + 1}</span>`).join('')}
                            </div>`
                          : e.fileMime === 'application/pdf'
                            ? `<div class="ux-ev-pdf">PDF Artifact · ${esc(e.title)}</div>`
                            : `<div class="ux-ev-pdf">${esc(e.category.toUpperCase())} LINK</div>`
                      }
                      <div class="ux-ev-body">
                        <div class="ux-subcard-top">
                          <strong>${esc(e.title)}</strong>
                          <span class="ux-badge ${e.verificationStatus === 'verified' ? 'st-ready' : 'st-review'}">${esc(e.verificationStatus)}</span>
                        </div>
                        <p class="small muted">${esc(e.description || 'No description yet.')}</p>
                        <div class="ux-ev-meta">
                          <span class="ux-chip">${esc(e.category)}</span>
                          <span class="ux-chip">Section: ${esc(e.sectionSlug)}</span>
                          ${e.annotations.length ? `<span class="ux-chip">${e.annotations.length} pins</span>` : ''}
                          ${e.evidenceDate ? `<span class="small muted">${esc(e.evidenceDate)}</span>` : ''}
                        </div>
                        <div class="ux-ev-actions">
                          ${e.fileData && e.fileMime.startsWith('image/') ? `<button type="button" class="btn ghost" data-annotate-ev="${esc(e.id)}">Annotate Pins (${e.annotations.length})</button>` : ''}
                          ${e.sourceUrl ? `<a class="btn ghost" href="${esc(e.sourceUrl)}" target="_blank" rel="noopener">Open URL ↗</a>` : ''}
                          <button type="button" class="btn ghost ux-danger" data-delete-ev="${esc(e.id)}">Delete</button>
                        </div>
                      </div>
                    </article>`
                  )
                  .join('')}
              </div>`
            : '<p class="muted">No evidence uploaded yet. Upload your MadeVisa desktop/mobile screenshots, before/after comparisons, or Figma exports above to annotate and embed them into your case study.</p>'
        }
      </section>

      ${
        annotItem
          ? `<div class="ux-modal-backdrop" role="dialog" aria-modal="true" aria-label="Annotate screenshot">
              <div class="ux-modal">
                <div class="ux-sec-head">
                  <div>
                    <h3>Interactive Screenshot Pin Annotator — ${esc(annotItem.title)}</h3>
                    <p class="small muted">Click anywhere on the screenshot to drop a numbered UX callout pin, then save.</p>
                  </div>
                  <div class="ux-sec-actions">
                    <button type="button" class="btn primary" data-save-pins="${esc(annotItem.id)}">Save Pins</button>
                    <button type="button" class="btn ghost" data-close-annotator>Close</button>
                  </div>
                </div>
                <div class="ux-annot-layout">
                  <div class="ux-annot-stage" id="ux-annot-stage">
                    <img src="${esc(annotItem.fileData)}" alt="${esc(annotItem.title)}">
                    ${annotItem.annotations
                      .map((a, i) => `<span class="ux-pin-dot ux-pin-lg" style="left:${a.x}%;top:${a.y}%" title="${esc(a.label)}">${i + 1}</span>`)
                      .join('')}
                  </div>
                  <div class="ux-annot-list">
                    <h4>Callout Pins (${annotItem.annotations.length})</h4>
                    ${
                      annotItem.annotations.length
                        ? annotItem.annotations
                            .map(
                              (a, i) => `<div class="ux-annot-item">
                                <div class="ux-subcard-top">
                                  <strong>#${i + 1} (${a.x}%, ${a.y}%)</strong>
                                  <button type="button" class="btn ghost ux-danger" data-remove-pin="${i}">×</button>
                                </div>
                                <input type="text" value="${esc(a.label)}" placeholder="Pin title" data-pin-field="label" data-pin-idx="${i}">
                                <textarea rows="2" placeholder="UX callout note" data-pin-field="note" data-pin-idx="${i}">${esc(a.note)}</textarea>
                              </div>`
                            )
                            .join('')
                        : '<p class="small muted">Click on the image to place your first UX annotation pin.</p>'
                    }
                  </div>
                </div>
              </div>
            </div>`
          : ''
      }
    `;
  }

  function renderPresentationTab(): string {
    const slides = state.indeedDeck ?? [];
    const slide = slides[activeSlideIdx] ?? slides[0];

    return `
      <section class="card ${presentMode ? 'ux-present-fullscreen' : ''}">
        <div class="ux-sec-head">
          <div>
            <span class="ux-eyebrow">Indeed-Specific Presentation Profile</span>
            <h2>Indeed UX Designer Application | MadeVisa Case Study</h2>
            <p class="muted">14-slide portfolio presentation prioritizing search UX, filtering craft, candidate journey, design systems, and data honesty.</p>
          </div>
          <div class="ux-sec-actions">
            <button type="button" class="btn ghost" data-build-deck>Regenerate Deck with Gemini</button>
            <button type="button" class="btn ghost" data-download-md>Download Markdown</button>
            <a class="btn ghost" href="/admin/ux-case-study/export/indeed-pdf" target="_blank" rel="noopener">Export PDF / Print ↗</a>
            <button type="button" class="btn primary" data-toggle-present>${presentMode ? 'Exit Present Mode (Esc)' : 'Full-Screen Present'}</button>
          </div>
        </div>

        <div class="ux-deck-shell">
          <aside class="ux-slide-rail" aria-label="14 slides">
            ${slides
              .map(
                (s, idx) => `<button type="button" class="ux-slide-thumb ${idx === activeSlideIdx ? 'is-active' : ''}" data-slide-idx="${idx}">
                  <span class="ux-slide-num">${String(s.number).padStart(2, '0')}</span>
                  <span class="ux-slide-name">${esc(s.title)}</span>
                </button>`
              )
              .join('')}
          </aside>

          ${
            slide
              ? `<div class="ux-slide-stage">
                  <div class="ux-slide-canvas">
                    <div class="ux-slide-top">
                      <span class="ux-slide-kicker">SLIDE ${String(slide.number).padStart(2, '0')} / ${slides.length} · INDEED UX CASE STUDY</span>
                      <span class="ux-badge ${slide.tag === 'Verified' ? 'st-ready' : slide.tag === 'Proposed' ? 'st-analyzed' : 'st-review'}">${esc(slide.tag)}</span>
                    </div>
                    <h2 class="ux-slide-title">${esc(slide.title)}</h2>
                    <p class="ux-slide-sub">${esc(slide.subtitle)}</p>
                    <p class="ux-slide-headline">${esc(slide.headline)}</p>
                    <ul class="ux-slide-bullets">
                      ${slide.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}
                    </ul>
                    <div class="ux-slide-cue"><strong>Visual / Evidence Placement:</strong> ${esc(slide.evidenceCue)}</div>
                  </div>

                  <div class="ux-slide-nav">
                    <button type="button" class="btn ghost" data-slide-step="-1" ${activeSlideIdx === 0 ? 'disabled' : ''}>← Previous Slide</button>
                    <span class="small muted">Slide ${activeSlideIdx + 1} of ${slides.length} (Arrow keys supported)</span>
                    <button type="button" class="btn ghost" data-slide-step="1" ${activeSlideIdx >= slides.length - 1 ? 'disabled' : ''}>Next Slide →</button>
                  </div>

                  ${
                    !presentMode
                      ? `<div class="ux-slide-editor" data-slide-editor="${activeSlideIdx}">
                          <h4>Edit Slide ${slide.number} &amp; Speaker Notes</h4>
                          <div class="ux-form-grid">
                            <label class="ux-field ux-span-2"><span>Headline</span><input type="text" name="headline" value="${esc(slide.headline)}"></label>
                            <label class="ux-field ux-span-2"><span>Bullets (1 per line)</span><textarea name="bullets" rows="4">${esc(slide.bullets.join('\n'))}</textarea></label>
                            <label class="ux-field"><span>Evidence Visual Cue</span><input type="text" name="evidenceCue" value="${esc(slide.evidenceCue)}"></label>
                            <label class="ux-field"><span>Speaker Notes</span><textarea name="speakerNotes" rows="2">${esc(slide.speakerNotes)}</textarea></label>
                            <div class="ux-span-2"><button type="button" class="btn primary" data-save-deck>Save Slide Deck to D1</button></div>
                          </div>
                        </div>`
                      : `<div class="ux-present-notes"><strong>Speaker Notes:</strong> ${esc(slide.speakerNotes)}</div>`
                  }
                </div>`
              : ''
          }
        </div>
      </section>
    `;
  }

  function renderActiveTab(): string {
    switch (activeTab) {
      case 'overview':
        return renderOverviewTab();
      case 'analysis':
        return renderAnalysisTab();
      case 'research':
        return renderResearchTab();
      case 'search':
        return renderSearchTab();
      case 'journey':
        return renderJourneyTab();
      case 'design-system':
        return renderDesignSystemTab();
      case 'decisions':
        return renderDecisionsTab();
      case 'handoff':
        return renderHandoffTab();
      case 'analytics':
        return renderAnalyticsTab();
      case 'experiments':
        return renderExperimentsTab();
      case 'evidence':
        return renderEvidenceTab();
      case 'presentation':
        return renderPresentationTab();
      default:
        return renderOverviewTab();
    }
  }

  function render() {
    if (!root) return;
    root.innerHTML = `
      <section class="head ux-page-head">
        <div>
          <h1>UX Case Study &amp; Design Evidence Center</h1>
          <p class="muted">AI-powered product audit, evidence library, and Indeed UX/UI Designer presentation builder · Integrated with Cloudflare D1</p>
        </div>
        <div class="ux-head-right">
          <span class="ux-completeness-pill">Completeness: <b>${state.completeness}%</b></span>
          <span class="ux-badge ${state.capabilities.geminiConfigured ? 'st-ready' : 'st-review'}">${state.capabilities.geminiConfigured ? 'Gemini AI Ready' : 'Gemini Key Needed'}</span>
        </div>
      </section>

      ${toast ? `<div class="ux-toast ${toast.tone === 'err' ? 'is-err' : 'is-ok'}" role="status">${esc(toast.text)}</div>` : ''}
      ${busyMessage ? `<div class="ux-busy" role="status"><span class="ux-spinner"></span> ${esc(busyMessage)}</div>` : ''}

      <nav class="ux-tabs" aria-label="UX Case Study Sections">
        ${TABS.map((t) => {
          const sec = t.slug ? state.sections[t.slug] : null;
          const dotCls = sec ? STATUS_META[sec.status]?.cls ?? '' : '';
          return `<button type="button" class="ux-tab ${activeTab === t.id ? 'is-active' : ''}" data-tab="${t.id}">
            ${dotCls ? `<i class="ux-dot ${dotCls}"></i>` : ''}
            <span>${esc(t.label)}</span>
          </button>`;
        }).join('')}
      </nav>

      <div class="ux-panel">
        ${renderActiveTab()}
      </div>
    `;
  }

  function collectFormContent(slug: string): Record<string, unknown> {
    const existing = { ...(state.sections[slug]?.content ?? {}) };
    const container = root?.querySelector<HTMLElement>(`[data-editor-form="${slug}"]`);
    if (!container) return existing;

    container.querySelectorAll('[name]').forEach((node) => {
      const el = node as unknown as HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
      const name = el.name;
      if (name.endsWith('_lines')) {
        const key = name.slice(0, -6);
        existing[key] = el.value
          .split('\n')
          .map((x: string) => x.trim())
          .filter(Boolean);
      } else {
        existing[name] = el.value.trim();
      }
    });
    return existing;
  }

  function downloadMarkdown() {
    const t = state.liveMetrics.totals;
    const lines: string[] = [
      '# Indeed UX Designer Application | MadeVisa Case Study',
      '',
      `> Exported: ${new Date().toISOString().slice(0, 10)} · Verified Live Supply: ${fmt(t.liveJobs)} jobs, ${fmt(t.visaJobs)} visa-sponsored, ${fmt(t.companies)} companies, ${fmt(t.countries)} countries (Source: ${state.liveMetrics.dataSource}).`,
      '',
      '---',
      '',
    ];
    for (const s of state.indeedDeck) {
      lines.push(`## Slide ${s.number}: ${s.title} [${s.tag}]`);
      lines.push(`*${s.subtitle}*`);
      lines.push('');
      lines.push(`**${s.headline}**`);
      lines.push('');
      for (const b of s.bullets) lines.push(`- ${b}`);
      lines.push('');
      lines.push(`> Visual Cue: ${s.evidenceCue}`);
      lines.push('');
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Indeed-UX-Case-Study-MadeVisa.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    showToast('Downloaded Markdown case study report.');
  }

  // Event delegation
  root.addEventListener('click', async (e) => {
    const target = e.target as HTMLElement;

    const tabBtn = target.closest<HTMLElement>('[data-tab],[data-jump-tab]');
    if (tabBtn) {
      activeTab = tabBtn.dataset.tab || tabBtn.dataset.jumpTab || 'overview';
      presentMode = false;
      const u = new URL(location.href);
      u.searchParams.set('tab', activeTab);
      history.replaceState(null, '', u.toString());
      render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.closest('[data-run-analysis]')) {
      await withBusy('Running live Gemini Product Analysis against MadeVisa codebase & D1 metrics…', async () => {
        await api('/analyze', { method: 'POST', body: '{}' });
        await refreshState();
        activeTab = 'analysis';
        showToast('AI Product Analysis completed and saved to D1.');
      });
      return;
    }

    const aiSecBtn = target.closest<HTMLElement>('[data-ai-section]');
    if (aiSecBtn) {
      const slug = aiSecBtn.dataset.aiSection!;
      const content = collectFormContent(slug);
      await withBusy(`Drafting "${slug}" with Gemini Writing Assistant…`, async () => {
        await api('/generate-section', {
          method: 'POST',
          body: JSON.stringify({ slug, authorNotes: String(content.authorNotes ?? '') }),
        });
        await refreshState();
        showToast('Section updated by Gemini and saved to D1.');
      });
      return;
    }

    const saveSecBtn = target.closest<HTMLElement>('[data-save-section]');
    if (saveSecBtn) {
      const slug = saveSecBtn.dataset.saveSection!;
      const content = collectFormContent(slug);
      const status = state.sections[slug]?.status ?? 'needs_review';
      await withBusy('Saving section edits to D1…', async () => {
        await api('/section', { method: 'PUT', body: JSON.stringify({ slug, status, content }) });
        await refreshState();
        showToast('Section saved to D1.');
      });
      return;
    }

    if (target.closest('[data-build-deck]')) {
      await withBusy('Building 14-slide Indeed presentation deck with Gemini…', async () => {
        await api('/indeed-deck', { method: 'POST', body: '{}' });
        await refreshState();
        activeTab = 'presentation';
        showToast('14-slide Indeed presentation deck refreshed and saved.');
      });
      return;
    }

    if (target.closest('[data-refresh-state]')) {
      await withBusy('Refreshing live Cloudflare D1 metrics…', async () => {
        await refreshState();
        showToast('Live D1 metrics refreshed.');
      });
      return;
    }

    const sf = target.closest<HTMLElement>('[data-search-filter]');
    if (sf) {
      searchAuditFilter = sf.dataset.searchFilter || 'all';
      render();
      return;
    }

    const ef = target.closest<HTMLElement>('[data-ev-filter]');
    if (ef) {
      evidenceFilter = ef.dataset.evFilter || 'all';
      render();
      return;
    }

    const jNode = target.closest<HTMLElement>('[data-journey-idx]');
    if (jNode) {
      activeJourneyIdx = Number(jNode.dataset.journeyIdx) || 0;
      render();
      return;
    }

    const sThumb = target.closest<HTMLElement>('[data-slide-idx]');
    if (sThumb) {
      activeSlideIdx = Number(sThumb.dataset.slideIdx) || 0;
      render();
      return;
    }

    const sStep = target.closest<HTMLElement>('[data-slide-step]');
    if (sStep) {
      const delta = Number(sStep.dataset.slideStep) || 0;
      activeSlideIdx = Math.max(0, Math.min(state.indeedDeck.length - 1, activeSlideIdx + delta));
      render();
      return;
    }

    if (target.closest('[data-toggle-present]')) {
      presentMode = !presentMode;
      render();
      return;
    }

    if (target.closest('[data-download-md]')) {
      downloadMarkdown();
      return;
    }

    if (target.closest('[data-save-deck]')) {
      const ed = root.querySelector<HTMLElement>('[data-slide-editor]');
      if (ed && state.indeedDeck[activeSlideIdx]) {
        const s = state.indeedDeck[activeSlideIdx];
        s.headline = ed.querySelector<HTMLInputElement>('[name="headline"]')?.value.trim() || s.headline;
        s.bullets = (ed.querySelector<HTMLTextAreaElement>('[name="bullets"]')?.value || '')
          .split('\n')
          .map((x) => x.trim())
          .filter(Boolean);
        s.evidenceCue = ed.querySelector<HTMLInputElement>('[name="evidenceCue"]')?.value.trim() || s.evidenceCue;
        s.speakerNotes = ed.querySelector<HTMLTextAreaElement>('[name="speakerNotes"]')?.value.trim() || s.speakerNotes;
      }
      await withBusy('Saving 14-slide Indeed deck to D1…', async () => {
        await api('/section', {
          method: 'PUT',
          body: JSON.stringify({ slug: 'indeed_deck', status: 'ready', content: { slides: state.indeedDeck } }),
        });
        await refreshState();
        showToast('Slide deck saved to D1.');
      });
      return;
    }

    const critiqueBtn = target.closest<HTMLElement>('[data-critique-decision]');
    if (critiqueBtn) {
      const id = critiqueBtn.dataset.critiqueDecision!;
      const dec = state.decisions.find((d) => d.id === id);
      if (dec) {
        await withBusy('Generating Gemini UX critique for this decision…', async () => {
          await api('/decisions/suggest', {
            method: 'POST',
            body: JSON.stringify({ id: dec.id, feature: dec.feature || dec.title, problem: dec.problem, originalDecision: dec.originalDecision }),
          });
          await refreshState();
          showToast('Gemini UX critique saved.');
        });
      }
      return;
    }

    const delDec = target.closest<HTMLElement>('[data-delete-decision]');
    if (delDec) {
      const id = delDec.dataset.deleteDecision!;
      await withBusy('Deleting design decision…', async () => {
        await api(`/decisions?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Design decision deleted.');
      });
      return;
    }

    const delMet = target.closest<HTMLElement>('[data-delete-metric]');
    if (delMet) {
      const id = delMet.dataset.deleteMetric!;
      await withBusy('Removing manual metric…', async () => {
        await api(`/metrics?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Manual metric removed.');
      });
      return;
    }

    const delExp = target.closest<HTMLElement>('[data-delete-exp]');
    if (delExp) {
      const idx = Number(delExp.dataset.deleteExp);
      const proposals = [...(state.sections.experiments?.content?.proposals ?? [])];
      proposals.splice(idx, 1);
      await withBusy('Updating proposed experiments…', async () => {
        await api('/section', {
          method: 'PUT',
          body: JSON.stringify({
            slug: 'experiments',
            status: state.sections.experiments?.status ?? 'needs_review',
            content: { ...(state.sections.experiments?.content ?? {}), proposals },
          }),
        });
        await refreshState();
        showToast('Proposed experiment removed.');
      });
      return;
    }

    const delEv = target.closest<HTMLElement>('[data-delete-ev]');
    if (delEv) {
      const id = delEv.dataset.deleteEv!;
      await withBusy('Deleting evidence artifact…', async () => {
        await api(`/evidence?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Evidence deleted.');
      });
      return;
    }

    const delFig = target.closest<HTMLElement>('[data-delete-figma]');
    if (delFig) {
      const id = delFig.dataset.deleteFigma!;
      await withBusy('Removing Figma link…', async () => {
        await api(`/figma?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshState();
        showToast('Figma link removed.');
      });
      return;
    }

    if (target.closest('[data-ai-organize]')) {
      await withBusy('Categorizing uploaded evidence into case study sections with Gemini…', async () => {
        await api('/evidence/organize', { method: 'POST', body: '{}' });
        await refreshState();
        showToast('Evidence auto-organized across case study sections.');
      });
      return;
    }

    const annotBtn = target.closest<HTMLElement>('[data-annotate-ev]');
    if (annotBtn) {
      annotatingEvidenceId = annotBtn.dataset.annotateEv || null;
      render();
      return;
    }

    if (target.closest('[data-close-annotator]')) {
      annotatingEvidenceId = null;
      render();
      return;
    }

    const stage = target.closest<HTMLElement>('#ux-annot-stage');
    if (stage && annotatingEvidenceId && !target.closest('.ux-pin-dot')) {
      const item = state.evidence.find((ev) => ev.id === annotatingEvidenceId);
      if (item) {
        const rect = stage.getBoundingClientRect();
        const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000) / 10;
        const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000) / 10;
        item.annotations.push({
          id: `pin_${Date.now().toString(36)}`,
          x: Math.max(2, Math.min(98, x)),
          y: Math.max(2, Math.min(98, y)),
          label: `Callout ${item.annotations.length + 1}`,
          note: '',
        });
        render();
      }
      return;
    }

    const remPin = target.closest<HTMLElement>('[data-remove-pin]');
    if (remPin && annotatingEvidenceId) {
      const item = state.evidence.find((ev) => ev.id === annotatingEvidenceId);
      if (item) {
        item.annotations.splice(Number(remPin.dataset.removePin), 1);
        render();
      }
      return;
    }

    const savePins = target.closest<HTMLElement>('[data-save-pins]');
    if (savePins) {
      const id = savePins.dataset.savePins!;
      const item = state.evidence.find((ev) => ev.id === id);
      if (item) {
        await withBusy('Saving screenshot annotations to D1…', async () => {
          await api('/evidence', {
            method: 'POST',
            body: JSON.stringify({
              id: item.id,
              title: item.title,
              description: item.description,
              category: item.category,
              evidenceType: item.evidenceType,
              sourceUrl: item.sourceUrl,
              relatedFeature: item.relatedFeature,
              sectionSlug: item.sectionSlug,
              verificationStatus: item.verificationStatus,
              evidenceDate: item.evidenceDate,
              annotations: item.annotations,
            }),
          });
          annotatingEvidenceId = null;
          await refreshState();
          showToast('Screenshot pin annotations saved.');
        });
      }
      return;
    }
  });

  root.addEventListener('change', async (e) => {
    const target = e.target as HTMLInputElement | HTMLSelectElement;

    if (target.dataset.sectionStatus) {
      const slug = target.dataset.sectionStatus;
      const status = target.value as SectionStatus;
      const content = state.sections[slug]?.content ?? {};
      await withBusy('Updating section readiness status…', async () => {
        await api('/section', { method: 'PUT', body: JSON.stringify({ slug, status, content }) });
        await refreshState();
        showToast(`Status updated to ${STATUS_META[status]?.label ?? status}.`);
      });
      return;
    }

    if (target.dataset.checkGroup) {
      const group = target.dataset.checkGroup;
      const idx = Number(target.dataset.checkIdx);
      const sec = state.sections.handoff;
      if (sec && Array.isArray(sec.content[group]) && sec.content[group][idx]) {
        sec.content[group][idx].done = (target as HTMLInputElement).checked;
        await api('/section', {
          method: 'PUT',
          body: JSON.stringify({ slug: 'handoff', status: sec.status, content: sec.content }),
        }).catch(() => {});
        render();
      }
      return;
    }
  });

  root.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement | HTMLTextAreaElement;
    if (target.dataset.pinField && annotatingEvidenceId) {
      const item = state.evidence.find((ev) => ev.id === annotatingEvidenceId);
      const idx = Number(target.dataset.pinIdx);
      if (item && item.annotations[idx]) {
        const field = target.dataset.pinField as 'label' | 'note';
        item.annotations[idx][field] = target.value;
      }
    }
  });

  root.addEventListener('submit', async (e) => {
    const form = e.target as HTMLFormElement;

    if (form.id === 'ux-decision-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Saving design decision to D1…', async () => {
        await api('/decisions', {
          method: 'POST',
          body: JSON.stringify({
            title: fd.get('title'),
            feature: fd.get('feature'),
            problem: fd.get('problem'),
            originalDecision: fd.get('originalDecision'),
            alternatives: fd.get('alternatives'),
            rationale: fd.get('rationale'),
            improvements: fd.get('improvements'),
            beforeEvidenceId: fd.get('beforeEvidenceId'),
            afterEvidenceId: fd.get('afterEvidenceId'),
            status: 'evidence_available',
          }),
        });
        await refreshState();
        showToast('Design decision saved.');
      });
      return;
    }

    if (form.id === 'ux-metric-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Logging verified metric to D1…', async () => {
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

    if (form.id === 'ux-exp-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const proposals = [...(state.sections.experiments?.content?.proposals ?? [])];
      proposals.unshift({
        id: `exp_${Date.now().toString(36)}`,
        title: String(fd.get('title') ?? '').trim(),
        status: 'Proposed — Not Yet Executed',
        problem: String(fd.get('problem') ?? '').trim(),
        hypothesis: String(fd.get('hypothesis') ?? '').trim(),
        proposedChange: String(fd.get('proposedChange') ?? '').trim(),
        expectedImpact: String(fd.get('expectedImpact') ?? '').trim(),
        primaryMetric: String(fd.get('primaryMetric') ?? '').trim(),
        secondaryMetric: String(fd.get('secondaryMetric') ?? '').trim(),
        validationMethod: String(fd.get('validationMethod') ?? '').trim(),
      });
      await withBusy('Saving proposed experiment to D1…', async () => {
        await api('/section', {
          method: 'PUT',
          body: JSON.stringify({
            slug: 'experiments',
            status: state.sections.experiments?.status ?? 'needs_review',
            content: { ...(state.sections.experiments?.content ?? {}), proposals },
          }),
        });
        await refreshState();
        showToast('Proposed experiment added.');
      });
      return;
    }

    if (form.id === 'ux-evidence-form') {
      e.preventDefault();
      const fd = new FormData(form);
      const primaryFile = (form.querySelector<HTMLInputElement>('[name="primaryFile"]')?.files ?? [])[0];
      const beforeFile = (form.querySelector<HTMLInputElement>('[name="beforeFile"]')?.files ?? [])[0];
      await withBusy('Uploading and persisting evidence artifact to D1…', async () => {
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
            relatedFeature: fd.get('relatedFeature'),
            sectionSlug: fd.get('sectionSlug'),
            verificationStatus: fd.get('verificationStatus'),
            evidenceDate: fd.get('evidenceDate'),
            fileData,
            beforeData,
            annotations: [],
          }),
        });
        await refreshState();
        showToast('Evidence saved to Evidence Library.');
      });
      return;
    }

    if (form.id === 'ux-figma-form') {
      e.preventDefault();
      const fd = new FormData(form);
      await withBusy('Linking Figma artifact…', async () => {
        const res = await api<{ status: string; apiConnected: boolean }>('/figma', {
          method: 'POST',
          body: JSON.stringify({
            figmaUrl: fd.get('figmaUrl'),
            fileName: fd.get('fileName'),
            componentName: fd.get('componentName'),
            sectionSlug: fd.get('sectionSlug'),
            notes: fd.get('notes'),
          }),
        });
        await refreshState();
        showToast(res.apiConnected ? 'Figma file linked & metadata synced via API.' : 'Figma URL linked (manual mode).');
      });
      return;
    }
  });

  document.addEventListener('keydown', (e) => {
    if (activeTab !== 'presentation') return;
    if ((e.target as HTMLElement)?.matches('input,textarea,select')) return;
    if (e.key === 'ArrowRight') {
      activeSlideIdx = Math.min(state.indeedDeck.length - 1, activeSlideIdx + 1);
      render();
    } else if (e.key === 'ArrowLeft') {
      activeSlideIdx = Math.max(0, activeSlideIdx - 1);
      render();
    } else if (e.key === 'Escape' && presentMode) {
      presentMode = false;
      render();
    }
  });

  render();
}
