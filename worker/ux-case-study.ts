// MadeVisa Admin — UX Case Study & Design Evidence Center (backend router, D1 persistence, Figma sync, and PDF export).
// Every route in this module is invoked ONLY after Cloudflare Access authentication in worker/admin.ts succeeds.

import type { Env } from './db';
import { esc, BRAND_EMBLEM } from './html';
import { BUILD } from './build-id';
import {
  PRODUCT_INVENTORY,
  CASE_STUDY_SECTIONS,
  collectLiveMetrics,
  defaultSectionContent,
  buildDefaultIndeedDeck,
  type SectionStatus,
  type IndeedSlide,
} from './ux-inventory';
import {
  getGeminiApiKey,
  aiRunProductAnalysis,
  aiWriteCaseStudySection,
  aiSuggestDesignImprovements,
  aiOrganizeEvidence,
  aiBuildIndeedDeck,
} from './ux-ai';

export type EvidenceAnnotation = {
  id: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  label: string;
  note: string;
};

export type EvidenceItem = {
  id: string;
  title: string;
  description: string;
  category: string;
  evidenceType: string;
  sourceUrl: string;
  fileMime: string;
  fileData: string;
  beforeData: string;
  annotations: EvidenceAnnotation[];
  relatedFeature: string;
  sectionSlug: string;
  verificationStatus: string;
  evidenceDate: string;
  createdAt: string;
};

export type DesignDecision = {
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

export type ManualMetric = {
  id: string;
  name: string;
  value: string;
  unit: string;
  dateRange: string;
  source: string;
  notes: string;
  createdAt: string;
};

export type FigmaLink = {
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

export type StoredSection = {
  slug: string;
  title: string;
  status: SectionStatus;
  content: Record<string, unknown>;
  aiGenerated: boolean;
  updatedAt: string;
};

const VALID_STATUSES: SectionStatus[] = ['analyzed', 'evidence_available', 'needs_review', 'missing_evidence', 'ready'];
const VALID_SECTION_SLUGS = new Set([...CASE_STUDY_SECTIONS.map((s) => s.slug), 'indeed_deck']);
const ALLOWED_DATA_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'application/pdf']);
const MAX_DATA_URL_CHARS = 2_800_000; // ~2 MB raw file

function getFigmaToken(env: Env): string {
  const fromEnv = (env.FIGMA_ACCESS_TOKEN ?? '').trim();
  if (fromEnv) return fromEnv;
  if (typeof process !== 'undefined' && process.env?.FIGMA_ACCESS_TOKEN) {
    return String(process.env.FIGMA_ACCESS_TOKEN).trim();
  }
  return '';
}

function makeId(prefix: string): string {
  const rand = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function safeHttpUrl(raw: unknown): string {
  const s = String(raw ?? '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol === 'https:' || u.protocol === 'http:') return u.toString();
  } catch {
    /* ignore invalid URL */
  }
  return '';
}

function safeDataUrl(raw: unknown): { mime: string; data: string } {
  const s = String(raw ?? '').trim();
  if (!s) return { mime: '', data: '' };
  if (s.length > MAX_DATA_URL_CHARS) {
    throw new Error('Uploaded file is too large (max ~2 MB per image/PDF). Please compress it and try again.');
  }
  const m = s.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,[A-Za-z0-9+/=]+$/i);
  if (!m) throw new Error('Invalid file format. Allowed formats: PNG, JPEG, WebP, or PDF.');
  const mime = m[1].toLowerCase();
  if (!ALLOWED_DATA_MIMES.has(mime)) {
    throw new Error('Unsupported file MIME type. Allowed formats: PNG, JPEG, WebP, or PDF.');
  }
  return { mime, data: s };
}

function sanitizeAnnotations(raw: unknown): EvidenceAnnotation[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 25)
    .map((item, idx) => {
      const obj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const x = Math.min(100, Math.max(0, Number(obj.x) || 0));
      const y = Math.min(100, Math.max(0, Number(obj.y) || 0));
      return {
        id: String(obj.id ?? `pin_${idx + 1}`).slice(0, 40),
        x: Math.round(x * 10) / 10,
        y: Math.round(y * 10) / 10,
        label: String(obj.label ?? '').trim().slice(0, 100),
        note: String(obj.note ?? '').trim().slice(0, 600),
      };
    })
    .filter((a) => a.label || a.note);
}

function extractFigmaFileKey(rawUrl: string): string {
  const safe = safeHttpUrl(rawUrl);
  if (!safe) return '';
  try {
    const u = new URL(safe);
    if (!/(^|\.)figma\.com$/i.test(u.hostname)) return '';
    const m = u.pathname.match(/^\/(?:file|design|board|proto)\/([A-Za-z0-9_-]{10,64})(?:\/|$)/);
    return m ? m[1] : '';
  } catch {
    return '';
  }
}

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

function safeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

async function ensureUxTables(db: D1Database): Promise<void> {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS ux_sections (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'needs_review',
      content_json TEXT NOT NULL,
      ai_generated INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ux_evidence (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'screenshot',
      evidence_type TEXT NOT NULL DEFAULT 'screenshot',
      source_url TEXT NOT NULL DEFAULT '',
      file_mime TEXT NOT NULL DEFAULT '',
      file_data TEXT NOT NULL DEFAULT '',
      before_data TEXT NOT NULL DEFAULT '',
      annotations_json TEXT NOT NULL DEFAULT '[]',
      related_feature TEXT NOT NULL DEFAULT '',
      section_slug TEXT NOT NULL DEFAULT 'overview',
      verification_status TEXT NOT NULL DEFAULT 'verified',
      evidence_date TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ux_decisions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      feature TEXT NOT NULL DEFAULT '',
      problem TEXT NOT NULL DEFAULT '',
      original_decision TEXT NOT NULL DEFAULT '',
      alternatives TEXT NOT NULL DEFAULT '',
      rationale TEXT NOT NULL DEFAULT '',
      improvements TEXT NOT NULL DEFAULT '',
      before_evidence_id TEXT NOT NULL DEFAULT '',
      after_evidence_id TEXT NOT NULL DEFAULT '',
      ai_suggestions TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'needs_review',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ux_manual_metrics (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      value TEXT NOT NULL,
      unit TEXT NOT NULL DEFAULT '',
      date_range TEXT NOT NULL DEFAULT '',
      source TEXT NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`),
    db.prepare(`CREATE TABLE IF NOT EXISTS ux_figma_links (
      id TEXT PRIMARY KEY,
      file_key TEXT NOT NULL DEFAULT '',
      file_name TEXT NOT NULL,
      figma_url TEXT NOT NULL,
      frame_name TEXT NOT NULL DEFAULT '',
      section_slug TEXT NOT NULL DEFAULT 'design-system',
      component_name TEXT NOT NULL DEFAULT '',
      thumbnail_url TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'linked',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    )`),
  ]);
}

const DEFAULT_DECISIONS_SEED: Omit<DesignDecision, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'dec_direct_jobs_first',
    title: 'Direct-to-Jobs Homepage (Removed Top Hero Banner)',
    feature: 'Homepage & Job Board (/)',
    problem: 'A traditional hero header pushed actual job cards below the fold, forcing candidates to scroll before seeing whether fresh roles existed.',
    originalDecision: 'Standard marketing hero block above search bar and job list.',
    alternatives: 'Collapsible hero banner, or compact 1-line announcement bar.',
    rationale: 'Merging the positioning headline directly into the "Newest jobs first" header and moving search + filters immediately beneath lets visitors scan live listings on first paint.',
    improvements: 'Add dismissible active filter chips and 1-click reset right below the filter bar.',
    beforeEvidenceId: '',
    afterEvidenceId: '',
    aiSuggestions: '',
    status: 'analyzed',
  },
  {
    id: 'dec_notch_freshness_cards',
    title: 'Notched Circular Freshness Badge & Full-Card Clickability',
    feature: 'Job Cards & Visa Strip Cards',
    problem: 'Candidates evaluating international jobs prioritize posting freshness above almost everything else, yet inline dates blended into secondary metadata.',
    originalDecision: 'Plain text timestamp beside company name with only the job title clickable.',
    alternatives: 'Colored freshness ribbon on left border, or relative badge inside footer.',
    rationale: 'A high-contrast black circular notch (e.g., 3h ago / 2d ago) creates instant visual scannability while full-card clickability increases desktop and mobile target ergonomics.',
    improvements: 'Run usability check on circular contrast in dark mode and add keyboard focus ring parity.',
    beforeEvidenceId: '',
    afterEvidenceId: '',
    aiSuggestions: '',
    status: 'analyzed',
  },
  {
    id: 'dec_focused_job_detail',
    title: 'Uncluttered Job Detail Hierarchy & Symmetrical CTAs',
    feature: 'Job Detail Page (/jobs/:slug/:id)',
    problem: 'Generic disclaimers, inconsistent icon colors, and mismatched button widths distracted candidates from reading role requirements and applying.',
    originalDecision: 'Mixed icon tints, verbose role disclaimer block, and uneven button alignment.',
    alternatives: 'Sticky bottom apply bar, or multi-tab job detail layout.',
    rationale: 'Unified monochrome grey metadata icons, bold readable title/description focus, and a symmetrical CTA group with a prominent right-aligned Apply Directly button clarify the primary action.',
    improvements: 'Instrument cookieless outbound Apply CTR to measure impact.',
    beforeEvidenceId: '',
    afterEvidenceId: '',
    aiSuggestions: '',
    status: 'analyzed',
  },
  {
    id: 'dec_calm_solid_infographics',
    title: 'Calm Solid Infographics on Market & Visa Pages',
    feature: 'Job Market (/job-market) & Work Visas (/destinations)',
    problem: 'Heavy multi-stop gradients and SVG-stretched typography made market trend charts noisy and harder to read across viewports.',
    originalDecision: 'High-gradient SVG charts with embedded SVG axis text.',
    alternatives: 'Heavy charting library (Chart.js / Recharts) adding client JS bundle weight.',
    rationale: 'Switching to calm solid-fill bars, crisp HTML axes, larger readable typography, and zero extra JS keeps pages fast and scannable.',
    improvements: 'Add interactive country hover tooltips without adding heavy dependencies.',
    beforeEvidenceId: '',
    afterEvidenceId: '',
    aiSuggestions: '',
    status: 'analyzed',
  },
];

async function loadWorkspaceState(env: Env) {
  await ensureUxTables(env.DB);
  const metrics = await collectLiveMetrics(env);

  const [secRows, evRows, decRows, metRows, figRows] = await Promise.all([
    env.DB.prepare('SELECT slug, title, status, content_json, ai_generated, updated_at FROM ux_sections').all<{
      slug: string;
      title: string;
      status: string;
      content_json: string;
      ai_generated: number;
      updated_at: string;
    }>(),
    env.DB.prepare(
      `SELECT id, title, description, category, evidence_type, source_url, file_mime, file_data, before_data,
              annotations_json, related_feature, section_slug, verification_status, evidence_date, created_at
       FROM ux_evidence ORDER BY created_at DESC LIMIT 120`
    ).all<Record<string, unknown>>(),
    env.DB.prepare(
      `SELECT id, title, feature, problem, original_decision, alternatives, rationale, improvements,
              before_evidence_id, after_evidence_id, ai_suggestions, status, created_at, updated_at
       FROM ux_decisions ORDER BY updated_at DESC LIMIT 80`
    ).all<Record<string, unknown>>(),
    env.DB.prepare(
      `SELECT id, name, value, unit, date_range, source, notes, created_at
       FROM ux_manual_metrics ORDER BY created_at DESC LIMIT 60`
    ).all<Record<string, unknown>>(),
    env.DB.prepare(
      `SELECT id, file_key, file_name, figma_url, frame_name, section_slug, component_name, thumbnail_url, status, notes, created_at
       FROM ux_figma_links ORDER BY created_at DESC LIMIT 60`
    ).all<Record<string, unknown>>(),
  ]);

  const storedMap = new Map<string, StoredSection>();
  for (const r of secRows.results) {
    let parsed: Record<string, unknown> = {};
    try {
      parsed = JSON.parse(r.content_json) as Record<string, unknown>;
    } catch {
      parsed = {};
    }
    const st = VALID_STATUSES.includes(r.status as SectionStatus) ? (r.status as SectionStatus) : 'needs_review';
    storedMap.set(r.slug, {
      slug: r.slug,
      title: r.title,
      status: st,
      content: parsed,
      aiGenerated: Boolean(r.ai_generated),
      updatedAt: r.updated_at,
    });
  }

  const evidence: EvidenceItem[] = evRows.results.map((r) => {
    let annotations: EvidenceAnnotation[] = [];
    try {
      annotations = sanitizeAnnotations(JSON.parse(String(r.annotations_json ?? '[]')));
    } catch {
      annotations = [];
    }
    return {
      id: String(r.id ?? ''),
      title: String(r.title ?? ''),
      description: String(r.description ?? ''),
      category: String(r.category ?? 'screenshot'),
      evidenceType: String(r.evidence_type ?? 'screenshot'),
      sourceUrl: String(r.source_url ?? ''),
      fileMime: String(r.file_mime ?? ''),
      fileData: String(r.file_data ?? ''),
      beforeData: String(r.before_data ?? ''),
      annotations,
      relatedFeature: String(r.related_feature ?? ''),
      sectionSlug: String(r.section_slug ?? 'overview'),
      verificationStatus: String(r.verification_status ?? 'verified'),
      evidenceDate: String(r.evidence_date ?? ''),
      createdAt: String(r.created_at ?? ''),
    };
  });

  // Seed default real design decisions on first visit if none exist yet
  let decisions: DesignDecision[] = decRows.results.map((r) => ({
    id: String(r.id ?? ''),
    title: String(r.title ?? ''),
    feature: String(r.feature ?? ''),
    problem: String(r.problem ?? ''),
    originalDecision: String(r.original_decision ?? ''),
    alternatives: String(r.alternatives ?? ''),
    rationale: String(r.rationale ?? ''),
    improvements: String(r.improvements ?? ''),
    beforeEvidenceId: String(r.before_evidence_id ?? ''),
    afterEvidenceId: String(r.after_evidence_id ?? ''),
    aiSuggestions: String(r.ai_suggestions ?? ''),
    status: VALID_STATUSES.includes(r.status as SectionStatus) ? (r.status as SectionStatus) : 'needs_review',
    createdAt: String(r.created_at ?? ''),
    updatedAt: String(r.updated_at ?? ''),
  }));

  if (!decisions.length) {
    const now = new Date().toISOString();
    await env.DB.batch(
      DEFAULT_DECISIONS_SEED.map((d) =>
        env.DB.prepare(
          `INSERT OR IGNORE INTO ux_decisions
           (id, title, feature, problem, original_decision, alternatives, rationale, improvements, before_evidence_id, after_evidence_id, ai_suggestions, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(
          d.id,
          d.title,
          d.feature,
          d.problem,
          d.originalDecision,
          d.alternatives,
          d.rationale,
          d.improvements,
          d.beforeEvidenceId,
          d.afterEvidenceId,
          d.aiSuggestions,
          d.status,
          now,
          now
        )
      )
    );
    decisions = DEFAULT_DECISIONS_SEED.map((d) => ({ ...d, createdAt: now, updatedAt: now }));
  }

  const manualMetrics: ManualMetric[] = metRows.results.map((r) => ({
    id: String(r.id ?? ''),
    name: String(r.name ?? ''),
    value: String(r.value ?? ''),
    unit: String(r.unit ?? ''),
    dateRange: String(r.date_range ?? ''),
    source: String(r.source ?? ''),
    notes: String(r.notes ?? ''),
    createdAt: String(r.created_at ?? ''),
  }));

  const figmaLinks: FigmaLink[] = figRows.results.map((r) => ({
    id: String(r.id ?? ''),
    fileKey: String(r.file_key ?? ''),
    fileName: String(r.file_name ?? ''),
    figmaUrl: String(r.figma_url ?? ''),
    frameName: String(r.frame_name ?? ''),
    sectionSlug: String(r.section_slug ?? 'design-system'),
    componentName: String(r.component_name ?? ''),
    thumbnailUrl: String(r.thumbnail_url ?? ''),
    status: String(r.status ?? 'linked'),
    notes: String(r.notes ?? ''),
    createdAt: String(r.created_at ?? ''),
  }));

  const sections: Record<string, StoredSection> = {};
  const rawContents: Record<string, Record<string, unknown>> = {};
  for (const meta of CASE_STUDY_SECTIONS) {
    const existing = storedMap.get(meta.slug);
    const evForSection = evidence.filter((e) => e.sectionSlug === meta.slug);
    if (existing) {
      sections[meta.slug] = existing;
      rawContents[meta.slug] = existing.content;
    } else {
      const def = defaultSectionContent(meta.slug, metrics);
      const status: SectionStatus = evForSection.length > 0 && meta.defaultStatus === 'needs_review' ? 'evidence_available' : meta.defaultStatus;
      sections[meta.slug] = {
        slug: meta.slug,
        title: meta.title,
        status,
        content: def,
        aiGenerated: false,
        updatedAt: '',
      };
      rawContents[meta.slug] = def;
    }
  }

  const storedDeck = storedMap.get('indeed_deck');
  const indeedDeck: IndeedSlide[] =
    storedDeck && Array.isArray(storedDeck.content.slides) && storedDeck.content.slides.length
      ? (storedDeck.content.slides as IndeedSlide[])
      : buildDefaultIndeedDeck(rawContents, metrics, evidence.length, decisions.length);

  // Completeness calculation
  const scoreMap: Record<SectionStatus, number> = {
    ready: 100,
    evidence_available: 82,
    analyzed: 68,
    needs_review: 45,
    missing_evidence: 20,
  };
  const sectionList = Object.values(sections);
  const avgSection = sectionList.reduce((acc, s) => acc + (scoreMap[s.status] ?? 40), 0) / Math.max(1, sectionList.length);
  const evidenceBonus = Math.min(10, evidence.length * 2);
  const completeness = Math.min(100, Math.round(avgSection * 0.9 + evidenceBonus));

  const missingEvidenceChecklist = [
    {
      id: 'ev_home_desktop',
      label: 'Desktop + Mobile screenshots of MadeVisa Homepage & Search Bar',
      done: evidence.some((e) => e.sectionSlug === 'search' || e.sectionSlug === 'overview'),
      sectionSlug: 'search',
    },
    {
      id: 'ev_job_detail',
      label: 'Annotated Job Card & Job Detail page screenshot',
      done: evidence.some((e) => e.annotations.length > 0 || /job detail|card/i.test(e.title + ' ' + e.relatedFeature)),
      sectionSlug: 'search',
    },
    {
      id: 'ev_before_after',
      label: 'At least 1 Before / After iteration comparison (e.g., Job Detail or Infographics)',
      done: evidence.some((e) => Boolean(e.beforeData) || e.category === 'before_after') || decisions.some((d) => Boolean(d.beforeEvidenceId && d.afterEvidenceId)),
      sectionSlug: 'decisions',
    },
    {
      id: 'ev_figma_link',
      label: 'Figma design file or component frame linked (optional if code-first)',
      done: figmaLinks.length > 0 || evidence.some((e) => e.category === 'figma'),
      sectionSlug: 'design-system',
    },
    {
      id: 'ev_external_metric',
      label: 'Verified external traffic/SEO metric (e.g., Search Console or Cloudflare Web Analytics)',
      done: manualMetrics.length > 0,
      sectionSlug: 'analytics',
    },
  ];

  return {
    inventory: PRODUCT_INVENTORY,
    sectionMeta: CASE_STUDY_SECTIONS,
    liveMetrics: metrics,
    sections,
    evidence,
    decisions,
    manualMetrics,
    figmaLinks,
    indeedDeck,
    indeedDeckUpdatedAt: storedDeck?.updatedAt ?? '',
    indeedDeckAiGenerated: Boolean(storedDeck?.aiGenerated),
    completeness,
    missingEvidenceChecklist,
    capabilities: {
      geminiConfigured: Boolean(getGeminiApiKey(env)),
      figmaConfigured: Boolean(getFigmaToken(env)),
      databaseType: 'Cloudflare D1',
    },
  };
}

export async function handleUxApi(req: Request, env: Env, subPath: string): Promise<Response> {
  try {
    await ensureUxTables(env.DB);
    const method = req.method.toUpperCase();

    if (subPath === '/state' && method === 'GET') {
      const state = await loadWorkspaceState(env);
      return jsonRes(state);
    }

    if (subPath === '/analyze' && method === 'POST') {
      const metrics = await collectLiveMetrics(env);
      const analysis = await aiRunProductAnalysis(env, metrics);
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO ux_sections (slug, title, status, content_json, ai_generated, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)
         ON CONFLICT(slug) DO UPDATE SET content_json = excluded.content_json, status = excluded.status, ai_generated = 1, updated_at = excluded.updated_at`
      )
        .bind('analysis', 'AI Product Analysis', 'analyzed', JSON.stringify(analysis), now)
        .run();
      return jsonRes({ ok: true, slug: 'analysis', content: analysis, updatedAt: now });
    }

    if (subPath === '/generate-section' && method === 'POST') {
      const body = (await req.json()) as { slug?: string; authorNotes?: string };
      const slug = String(body.slug ?? '').trim();
      const meta = CASE_STUDY_SECTIONS.find((s) => s.slug === slug);
      if (!meta) return jsonRes({ error: 'Unknown case study section.' }, 400);

      const state = await loadWorkspaceState(env);
      const existing = state.sections[slug]?.content ?? defaultSectionContent(slug, state.liveMetrics);
      const evSummaries = state.evidence
        .filter((e) => e.sectionSlug === slug)
        .map((e) => ({
          title: e.title,
          category: e.category,
          description: e.description,
          verificationStatus: e.verificationStatus,
        }));

      const generated = await aiWriteCaseStudySection(
        env,
        slug,
        meta.title,
        state.liveMetrics,
        evSummaries,
        existing,
        String(body.authorNotes ?? '').slice(0, 1500)
      );
      const now = new Date().toISOString();
      const nextStatus: SectionStatus = evSummaries.length > 0 ? 'evidence_available' : 'analyzed';
      await env.DB.prepare(
        `INSERT INTO ux_sections (slug, title, status, content_json, ai_generated, updated_at)
         VALUES (?, ?, ?, ?, 1, ?)
         ON CONFLICT(slug) DO UPDATE SET content_json = excluded.content_json, status = excluded.status, ai_generated = 1, updated_at = excluded.updated_at`
      )
        .bind(slug, meta.title, nextStatus, JSON.stringify(generated), now)
        .run();

      return jsonRes({ ok: true, slug, status: nextStatus, content: generated, updatedAt: now });
    }

    if (subPath === '/section' && (method === 'PUT' || method === 'POST')) {
      const body = (await req.json()) as { slug?: string; status?: string; content?: Record<string, unknown> };
      const slug = String(body.slug ?? '').trim();
      if (!VALID_SECTION_SLUGS.has(slug)) return jsonRes({ error: 'Invalid section slug.' }, 400);
      const status: SectionStatus = VALID_STATUSES.includes(body.status as SectionStatus) ? (body.status as SectionStatus) : 'needs_review';
      const meta = CASE_STUDY_SECTIONS.find((s) => s.slug === slug);
      const title = meta?.title ?? (slug === 'indeed_deck' ? 'Indeed UX Designer Application | MadeVisa Case Study' : slug);
      const content = body.content && typeof body.content === 'object' ? body.content : {};
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO ux_sections (slug, title, status, content_json, ai_generated, updated_at)
         VALUES (?, ?, ?, ?, 0, ?)
         ON CONFLICT(slug) DO UPDATE SET status = excluded.status, content_json = excluded.content_json, updated_at = excluded.updated_at`
      )
        .bind(slug, title, status, JSON.stringify(content), now)
        .run();
      return jsonRes({ ok: true, slug, status, updatedAt: now });
    }

    if (subPath === '/evidence' && method === 'POST') {
      const body = (await req.json()) as Record<string, unknown>;
      const id = String(body.id ?? '').trim() || makeId('ev');
      const title = String(body.title ?? '').trim().slice(0, 160);
      if (!title) return jsonRes({ error: 'Evidence title is required.' }, 400);

      const description = String(body.description ?? '').trim().slice(0, 2000);
      const category = String(body.category ?? 'screenshot').trim().slice(0, 40);
      const evidenceType = String(body.evidenceType ?? category).trim().slice(0, 40);
      const sourceUrl = safeHttpUrl(body.sourceUrl);
      const relatedFeature = String(body.relatedFeature ?? '').trim().slice(0, 160);
      const rawSlug = String(body.sectionSlug ?? 'overview').trim();
      const sectionSlug = VALID_SECTION_SLUGS.has(rawSlug) ? rawSlug : 'overview';
      const verificationStatus = ['verified', 'inferred', 'needs_review'].includes(String(body.verificationStatus))
        ? String(body.verificationStatus)
        : 'verified';
      const evidenceDate = String(body.evidenceDate ?? new Date().toISOString().slice(0, 10)).slice(0, 20);
      const annotations = sanitizeAnnotations(body.annotations);

      let fileMime = '';
      let fileData = '';
      if (body.fileData) {
        const validated = safeDataUrl(body.fileData);
        fileMime = validated.mime;
        fileData = validated.data;
      }
      let beforeData = '';
      if (body.beforeData) {
        beforeData = safeDataUrl(body.beforeData).data;
      }

      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO ux_evidence
         (id, title, description, category, evidence_type, source_url, file_mime, file_data, before_data, annotations_json, related_feature, section_slug, verification_status, evidence_date, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           description = excluded.description,
           category = excluded.category,
           evidence_type = excluded.evidence_type,
           source_url = excluded.source_url,
           file_mime = CASE WHEN excluded.file_mime != '' THEN excluded.file_mime ELSE ux_evidence.file_mime END,
           file_data = CASE WHEN excluded.file_data != '' THEN excluded.file_data ELSE ux_evidence.file_data END,
           before_data = CASE WHEN excluded.before_data != '' THEN excluded.before_data ELSE ux_evidence.before_data END,
           annotations_json = excluded.annotations_json,
           related_feature = excluded.related_feature,
           section_slug = excluded.section_slug,
           verification_status = excluded.verification_status,
           evidence_date = excluded.evidence_date`
      )
        .bind(
          id,
          title,
          description,
          category,
          evidenceType,
          sourceUrl,
          fileMime,
          fileData,
          beforeData,
          JSON.stringify(annotations),
          relatedFeature,
          sectionSlug,
          verificationStatus,
          evidenceDate,
          now
        )
        .run();

      return jsonRes({ ok: true, id });
    }

    if (subPath === '/evidence' && method === 'DELETE') {
      const url = new URL(req.url);
      const id = String(url.searchParams.get('id') ?? '').trim();
      if (!id) return jsonRes({ error: 'Missing evidence id.' }, 400);
      await env.DB.prepare('DELETE FROM ux_evidence WHERE id = ?').bind(id).run();
      return jsonRes({ ok: true });
    }

    if (subPath === '/evidence/organize' && method === 'POST') {
      const state = await loadWorkspaceState(env);
      if (!state.evidence.length) return jsonRes({ error: 'Add at least one evidence item before running AI organization.' }, 400);
      const result = await aiOrganizeEvidence(
        env,
        state.evidence.map((e) => ({
          id: e.id,
          title: e.title,
          description: e.description,
          category: e.category,
          relatedFeature: e.relatedFeature,
          evidenceType: e.evidenceType,
        }))
      );
      if (result.mappings.length) {
        await env.DB.batch(
          result.mappings.map((m) =>
            env.DB.prepare('UPDATE ux_evidence SET section_slug = ?, category = ? WHERE id = ?').bind(m.sectionSlug, m.category.slice(0, 40), m.id)
          )
        );
      }
      return jsonRes({ ok: true, mappings: result.mappings });
    }

    if (subPath === '/decisions' && method === 'POST') {
      const body = (await req.json()) as Record<string, unknown>;
      const id = String(body.id ?? '').trim() || makeId('dec');
      const title = String(body.title ?? '').trim().slice(0, 180);
      if (!title) return jsonRes({ error: 'Decision title is required.' }, 400);
      const now = new Date().toISOString();
      const status: SectionStatus = VALID_STATUSES.includes(body.status as SectionStatus) ? (body.status as SectionStatus) : 'needs_review';

      await env.DB.prepare(
        `INSERT INTO ux_decisions
         (id, title, feature, problem, original_decision, alternatives, rationale, improvements, before_evidence_id, after_evidence_id, ai_suggestions, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           title = excluded.title,
           feature = excluded.feature,
           problem = excluded.problem,
           original_decision = excluded.original_decision,
           alternatives = excluded.alternatives,
           rationale = excluded.rationale,
           improvements = excluded.improvements,
           before_evidence_id = excluded.before_evidence_id,
           after_evidence_id = excluded.after_evidence_id,
           ai_suggestions = excluded.ai_suggestions,
           status = excluded.status,
           updated_at = excluded.updated_at`
      )
        .bind(
          id,
          title,
          String(body.feature ?? '').trim().slice(0, 180),
          String(body.problem ?? '').trim().slice(0, 2000),
          String(body.originalDecision ?? '').trim().slice(0, 2000),
          String(body.alternatives ?? '').trim().slice(0, 2000),
          String(body.rationale ?? '').trim().slice(0, 2000),
          String(body.improvements ?? '').trim().slice(0, 2000),
          String(body.beforeEvidenceId ?? '').trim().slice(0, 80),
          String(body.afterEvidenceId ?? '').trim().slice(0, 80),
          String(body.aiSuggestions ?? '').trim().slice(0, 4000),
          status,
          now,
          now
        )
        .run();
      return jsonRes({ ok: true, id });
    }

    if (subPath === '/decisions' && method === 'DELETE') {
      const url = new URL(req.url);
      const id = String(url.searchParams.get('id') ?? '').trim();
      if (!id) return jsonRes({ error: 'Missing decision id.' }, 400);
      await env.DB.prepare('DELETE FROM ux_decisions WHERE id = ?').bind(id).run();
      return jsonRes({ ok: true });
    }

    if (subPath === '/decisions/suggest' && method === 'POST') {
      const body = (await req.json()) as { id?: string; feature?: string; problem?: string; originalDecision?: string };
      const metrics = await collectLiveMetrics(env);
      const critique = await aiSuggestDesignImprovements(
        env,
        String(body.feature ?? 'MadeVisa feature').slice(0, 180),
        String(body.problem ?? '').slice(0, 1200),
        String(body.originalDecision ?? '').slice(0, 1200),
        metrics
      );
      const formatted = `${critique.rationale}\n\nIndeed Portfolio Angle: ${critique.indeedAngle}\n\nSuggested Improvements:\n${critique.suggestions.map((s) => `• ${s}`).join('\n')}`;
      if (body.id) {
        await env.DB.prepare('UPDATE ux_decisions SET ai_suggestions = ?, updated_at = ? WHERE id = ?')
          .bind(formatted, new Date().toISOString(), String(body.id).trim())
          .run();
      }
      return jsonRes({ ok: true, critique, formatted });
    }

    if (subPath === '/metrics' && method === 'POST') {
      const body = (await req.json()) as Record<string, unknown>;
      const id = String(body.id ?? '').trim() || makeId('met');
      const name = String(body.name ?? '').trim().slice(0, 120);
      const value = String(body.value ?? '').trim().slice(0, 80);
      const source = String(body.source ?? '').trim().slice(0, 140);
      const dateRange = String(body.dateRange ?? '').trim().slice(0, 80);
      if (!name || !value || !source) {
        return jsonRes({ error: 'Metric name, value, and verified data source are required.' }, 400);
      }
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO ux_manual_metrics (id, name, value, unit, date_range, source, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET name = excluded.name, value = excluded.value, unit = excluded.unit, date_range = excluded.date_range, source = excluded.source, notes = excluded.notes`
      )
        .bind(id, name, value, String(body.unit ?? '').trim().slice(0, 40), dateRange, source, String(body.notes ?? '').trim().slice(0, 800), now)
        .run();
      return jsonRes({ ok: true, id });
    }

    if (subPath === '/metrics' && method === 'DELETE') {
      const url = new URL(req.url);
      const id = String(url.searchParams.get('id') ?? '').trim();
      if (!id) return jsonRes({ error: 'Missing metric id.' }, 400);
      await env.DB.prepare('DELETE FROM ux_manual_metrics WHERE id = ?').bind(id).run();
      return jsonRes({ ok: true });
    }

    if (subPath === '/figma' && method === 'POST') {
      const body = (await req.json()) as Record<string, unknown>;
      const figmaUrl = safeHttpUrl(body.figmaUrl);
      if (!figmaUrl) return jsonRes({ error: 'Enter a valid https://www.figma.com/... URL.' }, 400);
      const fileKey = extractFigmaFileKey(figmaUrl);
      if (!fileKey) return jsonRes({ error: 'URL must be a valid Figma file, design, or prototype link (figma.com/design/... or figma.com/file/...).' }, 400);

      let fileName = String(body.fileName ?? '').trim().slice(0, 160) || `Figma File (${fileKey.slice(0, 8)})`;
      let thumbnailUrl = '';
      let status = 'linked_manual';
      let syncNote = String(body.notes ?? '').trim().slice(0, 1000);

      // Optional live Figma REST API metadata sync if FIGMA_ACCESS_TOKEN is configured server-side (SSRF-safe hardcoded Figma host + strict validated fileKey)
      const token = getFigmaToken(env);
      if (token && body.syncLive !== false) {
        try {
          const figRes = await fetch(`https://api.figma.com/v1/files/${encodeURIComponent(fileKey)}?depth=1`, {
            headers: { 'X-Figma-Token': token },
          });
          if (figRes.ok) {
            const meta = (await figRes.json()) as { name?: string; thumbnailUrl?: string; lastModified?: string };
            if (meta.name) fileName = String(meta.name).slice(0, 160);
            if (meta.thumbnailUrl) thumbnailUrl = safeHttpUrl(meta.thumbnailUrl);
            status = 'synced_api';
            if (meta.lastModified && !syncNote) syncNote = `Last modified in Figma: ${meta.lastModified.slice(0, 10)}`;
          } else {
            status = `api_error_${figRes.status}`;
          }
        } catch {
          status = 'linked_manual';
        }
      }

      const id = String(body.id ?? '').trim() || makeId('fig');
      const rawSlug = String(body.sectionSlug ?? 'design-system').trim();
      const sectionSlug = VALID_SECTION_SLUGS.has(rawSlug) ? rawSlug : 'design-system';
      const now = new Date().toISOString();

      await env.DB.prepare(
        `INSERT INTO ux_figma_links (id, file_key, file_name, figma_url, frame_name, section_slug, component_name, thumbnail_url, status, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET file_name = excluded.file_name, figma_url = excluded.figma_url, frame_name = excluded.frame_name, section_slug = excluded.section_slug, component_name = excluded.component_name, thumbnail_url = excluded.thumbnail_url, status = excluded.status, notes = excluded.notes`
      )
        .bind(
          id,
          fileKey,
          fileName,
          figmaUrl,
          String(body.frameName ?? '').trim().slice(0, 160),
          sectionSlug,
          String(body.componentName ?? '').trim().slice(0, 160),
          thumbnailUrl,
          status,
          syncNote,
          now
        )
        .run();

      return jsonRes({ ok: true, id, status, fileName, apiConnected: Boolean(token) });
    }

    if (subPath === '/figma' && method === 'DELETE') {
      const url = new URL(req.url);
      const id = String(url.searchParams.get('id') ?? '').trim();
      if (!id) return jsonRes({ error: 'Missing Figma link id.' }, 400);
      await env.DB.prepare('DELETE FROM ux_figma_links WHERE id = ?').bind(id).run();
      return jsonRes({ ok: true });
    }

    if (subPath === '/indeed-deck' && method === 'POST') {
      const state = await loadWorkspaceState(env);
      const sectionContents: Record<string, Record<string, unknown>> = {};
      for (const [k, v] of Object.entries(state.sections)) sectionContents[k] = v.content;
      const slides = await aiBuildIndeedDeck(
        env,
        sectionContents,
        state.liveMetrics,
        state.evidence.map((e) => ({ title: e.title, sectionSlug: e.sectionSlug, category: e.category })),
        state.manualMetrics.map((m) => ({ name: m.name, value: m.value, unit: m.unit, dateRange: m.dateRange, source: m.source })),
        state.decisions.map((d) => ({ title: d.title, feature: d.feature, problem: d.problem, rationale: d.rationale }))
      );
      const now = new Date().toISOString();
      await env.DB.prepare(
        `INSERT INTO ux_sections (slug, title, status, content_json, ai_generated, updated_at)
         VALUES ('indeed_deck', 'Indeed UX Designer Application | MadeVisa Case Study', 'ready', ?, 1, ?)
         ON CONFLICT(slug) DO UPDATE SET content_json = excluded.content_json, status = 'ready', ai_generated = 1, updated_at = excluded.updated_at`
      )
        .bind(JSON.stringify({ slides }), now)
        .run();
      return jsonRes({ ok: true, slides, updatedAt: now });
    }

    return jsonRes({ error: 'Not found' }, 404);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = /GEMINI_API_KEY is not configured/i.test(msg) ? 503 : 500;
    return jsonRes({ error: msg }, status);
  }
}

export async function renderUxCaseStudyPage(env: Env, whoEmail: string): Promise<Response> {
  const state = await loadWorkspaceState(env);
  const repo = env.GITHUB_REPO ?? 'oqtayquliyev/madevisacom';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>UX Case Study &amp; Evidence Center · Admin · MadeVisa</title>
<link rel="icon" href="/favicon.ico?v=${BUILD}" sizes="any">
<link rel="icon" href="/favicon.png?v=${BUILD}" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=${BUILD}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap">
<script>try{if(localStorage.getItem('mv:theme')==='dark')document.documentElement.dataset.theme='dark';}catch{}</script>
<link rel="stylesheet" href="/admin.css?v=${BUILD}">
</head>
<body class="ux-body">
<header class="top">
  <div class="top-l">
    <a href="/" class="brand"><img src="${BRAND_EMBLEM}" alt="" width="36" height="36" referrerpolicy="no-referrer"><span class="brand-word">madevisa</span></a>
    <span class="pill">Admin</span>
    <nav class="admin-nav" aria-label="Admin sections">
      <a class="admin-nav-link" href="/admin">Overview</a>
      <a class="admin-nav-link is-active" href="/admin/ux-case-study" aria-current="page">UX Case Study</a>
    </nav>
  </div>
  <div class="top-r">
    <span class="who">${esc(whoEmail)}</span>
    <a class="btn ghost" href="/admin/ux-case-study/export/indeed-pdf" target="_blank" rel="noopener">Export PDF Deck ↗</a>
    <a class="btn ghost" href="/" target="_blank" rel="noopener">View site ↗</a>
    <a class="btn primary" href="https://github.com/${esc(repo)}/actions/workflows/daily-jobs.yml" target="_blank" rel="noopener">Run job fetch ↗</a>
    <button type="button" class="theme-btn" data-theme-toggle aria-label="Toggle dark mode">
      <svg class="ico-moon" width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.35 14.9A8.5 8.5 0 0 1 9.1 3.65a.75.75 0 0 0-.96-.96A9.75 9.75 0 1 0 21.31 15.86a.75.75 0 0 0-.96-.96Z"/></svg>
      <svg class="ico-sun" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
    </button>
  </div>
</header>

<main class="wrap ux-wrap">
  <div id="ux-app" class="ux-app">
    <div class="card"><p class="muted">Loading UX Case Study &amp; Design Evidence Center…</p></div>
  </div>
</main>

<script id="ux-bootstrap" type="application/json">${safeJsonForScript(state)}</script>
<script src="/js/ui.js?v=${BUILD}" defer></script>
<script src="/js/uxadmin.js?v=${BUILD}" defer></script>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

// Sanitized Print / Save-as-PDF Indeed 14-Slide Presentation & Case Study Export (strips private admin email and internal ops details).
export async function renderIndeedExportPage(env: Env): Promise<Response> {
  const state = await loadWorkspaceState(env);
  const t = state.liveMetrics.totals;
  const generatedDate = new Date().toISOString().slice(0, 10);

  const slidesHtml = state.indeedDeck
    .map(
      (s) => `
<section class="deck-slide">
  <div class="slide-top">
    <span class="slide-num">Slide ${String(s.number).padStart(2, '0')} / 14</span>
    <span class="slide-tag tag-${esc(s.tag.toLowerCase())}">${esc(s.tag)}</span>
  </div>
  <h2>${esc(s.title)}</h2>
  <p class="slide-sub">${esc(s.subtitle)}</p>
  <p class="slide-headline">${esc(s.headline)}</p>
  <ul class="slide-bullets">
    ${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}
  </ul>
  <div class="slide-footer">
    <div><strong>Visual / Evidence Cue:</strong> ${esc(s.evidenceCue)}</div>
    <div class="slide-notes"><strong>Speaker Notes:</strong> ${esc(s.speakerNotes)}</div>
  </div>
</section>`
    )
    .join('');

  const verifiedEvidence = state.evidence
    .filter((e) => e.fileData && e.fileMime.startsWith('image/'))
    .slice(0, 12)
    .map(
      (e) => `
<figure class="ev-print-card">
  <img src="${esc(e.fileData)}" alt="${esc(e.title)}">
  <figcaption><strong>${esc(e.title)}</strong> — ${esc(e.category)} (${esc(e.verificationStatus)})${e.description ? `<br>${esc(e.description)}` : ''}</figcaption>
</figure>`
    )
    .join('');

  const manualMetricsHtml = state.manualMetrics.length
    ? `<table class="print-table"><thead><tr><th>Metric</th><th>Value</th><th>Date Range</th><th>Source</th></tr></thead><tbody>${state.manualMetrics
        .map((m) => `<tr><td>${esc(m.name)}</td><td><strong>${esc(m.value)}${m.unit ? ` ${esc(m.unit)}` : ''}</strong></td><td>${esc(m.dateRange || '—')}</td><td>${esc(m.source)}</td></tr>`)
        .join('')}</tbody></table>`
    : '<p class="muted">No manual external metrics logged yet.</p>';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Indeed UX Designer Application | MadeVisa Case Study</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Space+Mono:wght@400;700&display=swap">
<style>
  :root { --bg: #f8fafc; --card: #ffffff; --ink: #0f172a; --muted: #475569; --line: #e2e8f0; --accent: #2563eb; --good: #059669; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: var(--bg); color: var(--ink); line-height: 1.55; }
  .toolbar { position: sticky; top: 0; z-index: 10; display: flex; justify-content: space-between; align-items: center; padding: 14px 24px; background: #0f172a; color: #fff; }
  .toolbar strong { font-size: 14px; letter-spacing: -0.01em; }
  .toolbar-actions { display: flex; gap: 10px; }
  .tbtn { border: 1px solid rgba(255,255,255,.25); background: transparent; color: #fff; padding: 8px 14px; border-radius: 8px; font: 600 13px/1 inherit; cursor: pointer; text-decoration: none; }
  .tbtn.primary { background: var(--accent); border-color: var(--accent); }
  .sheet { max-width: 960px; margin: 28px auto 64px; padding: 0 20px; display: flex; flex-direction: column; gap: 22px; }
  .cover { background: #0f172a; color: #fff; border-radius: 16px; padding: 36px 40px; }
  .cover-eyebrow { font: 700 11px/1 'Space Mono', monospace; text-transform: uppercase; letter-spacing: .12em; color: #93c5fd; margin-bottom: 12px; }
  .cover h1 { margin: 0 0 10px; font-size: 32px; letter-spacing: -0.03em; line-height: 1.15; }
  .cover p { margin: 0; color: #cbd5e1; max-width: 72ch; font-size: 15px; }
  .cover-stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-top: 24px; }
  .cover-stat { background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.12); border-radius: 10px; padding: 12px 14px; }
  .cover-stat b { display: block; font-size: 22px; font-weight: 800; color: #fff; }
  .cover-stat span { font-size: 12px; color: #94a3b8; }
  .deck-slide { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 28px 32px; page-break-inside: avoid; break-inside: avoid; }
  .slide-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .slide-num { font: 700 12px/1 'Space Mono', monospace; color: var(--accent); }
  .slide-tag { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; padding: 4px 10px; border-radius: 6px; }
  .tag-verified { background: #ecfdf5; color: #047857; }
  .tag-hypothesis { background: #fffbeb; color: #b45309; }
  .tag-proposed { background: #eff6ff; color: #1d4ed8; }
  .deck-slide h2 { margin: 0 0 4px; font-size: 22px; letter-spacing: -0.02em; }
  .slide-sub { margin: 0 0 14px; color: var(--muted); font-size: 13.5px; }
  .slide-headline { margin: 0 0 14px; font-size: 16px; font-weight: 700; color: var(--ink); border-left: 3px solid var(--accent); padding-left: 12px; }
  .slide-bullets { margin: 0 0 18px; padding-left: 20px; display: grid; gap: 8px; font-size: 14px; }
  .slide-footer { background: #f8fafc; border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; font-size: 12.5px; color: var(--muted); display: grid; gap: 6px; }
  .slide-notes { border-top: 1px solid var(--line); padding-top: 6px; }
  .appendix { background: var(--card); border: 1px solid var(--line); border-radius: 14px; padding: 26px 30px; }
  .appendix h2 { margin: 0 0 12px; font-size: 19px; }
  .ev-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }
  .ev-print-card { margin: 0; border: 1px solid var(--line); border-radius: 10px; overflow: hidden; break-inside: avoid; }
  .ev-print-card img { width: 100%; height: 220px; object-fit: cover; display: block; background: #f1f5f9; }
  .ev-print-card figcaption { padding: 10px 12px; font-size: 12px; color: var(--muted); }
  .print-table { width: 100%; border-collapse: collapse; font-size: 13px; }
  .print-table th, .print-table td { text-align: left; padding: 8px 10px; border-bottom: 1px solid var(--line); }
  .print-table th { font-size: 11px; text-transform: uppercase; letter-spacing: .05em; color: var(--muted); }
  .muted { color: var(--muted); font-size: 13px; }
  @media print {
    body { background: #fff; }
    .toolbar { display: none !important; }
    .sheet { max-width: 100%; margin: 0; padding: 0; }
    .deck-slide, .cover, .appendix { border-color: #cbd5e1; page-break-after: always; }
    .slide-notes { display: none; }
  }
</style>
</head>
<body>
<div class="toolbar">
  <strong>Indeed UX Designer Application | MadeVisa Case Study (Sanitized Export)</strong>
  <div class="toolbar-actions">
    <a class="tbtn" href="/admin/ux-case-study">← Back to Evidence Center</a>
    <button type="button" class="tbtn primary" onclick="window.print()">Print / Save as PDF</button>
  </div>
</div>
<main class="sheet">
  <section class="cover">
    <div class="cover-eyebrow">UX Portfolio Case Study · Sanitized Presentation Export · ${esc(generatedDate)}</div>
    <h1>Indeed UX Designer Application | MadeVisa Case Study</h1>
    <p>End-to-end UX architecture, search &amp; filtering experience, responsive design system, and evidence-backed product analysis of MadeVisa (madevisa.com). Private admin credentials and operational logs have been stripped from this export.</p>
    <div class="cover-stats">
      <div class="cover-stat"><b>${t.liveJobs.toLocaleString('en-US')}</b><span>Verified live jobs</span></div>
      <div class="cover-stat"><b>${t.visaJobs.toLocaleString('en-US')}</b><span>Visa-sponsored roles</span></div>
      <div class="cover-stat"><b>${t.companies.toLocaleString('en-US')}</b><span>Employer ATS feeds</span></div>
      <div class="cover-stat"><b>${t.countries.toLocaleString('en-US')}</b><span>Active countries</span></div>
    </div>
  </section>

  ${slidesHtml}

  <section class="appendix">
    <h2>Verified Supply Data &amp; Manual Metrics</h2>
    <p class="muted">Live supply source: ${esc(state.liveMetrics.dataSource)} · Window: ${esc(state.liveMetrics.dateRange.windowLabel)}. Untracked behavioral metrics (CTR, registrations, query logs) are intentionally omitted rather than estimated.</p>
    ${manualMetricsHtml}
  </section>

  ${verifiedEvidence ? `<section class="appendix"><h2>Attached Visual Evidence Appendix</h2><div class="ev-grid">${verifiedEvidence}</div></section>` : ''}
</main>
</body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}
