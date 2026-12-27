// Global Professional Intelligence Engine:
// Connects the unified profession/capability database (hx_roles, hx_role_caps, hx_capabilities, hx_future_roles,
// hx_project_blueprints) with live WhoIsMoth platform projects (products/seats) and professionals (users).
// Powers:
//  1. Landing Page Global Job Market live market stats
//  2. Detailed interactive tables for every infographic (Global Market, Employee Profession Outlook)
//  3. Employer Project Requirements Infographic (role graph, tiered capabilities, collaboration edges, missing specializations)
//  4. Employer Interactive Project Tables (save, edit, recruit/invite pros, launch into /submit)

import { getDb, nowIso, type Db } from '../db.ts';
import { randomId } from '../crypto.ts';
import { ROLES as RESEARCH, type Role } from '../humanJobs.ts';
import { change, outlook as outlookSeries, slugOf } from '../roleMarket.ts';
import { lensFor, PERSPECTIVE_OF, PERSPECTIVES, ROLES as CORE, type PerspectiveKey, type RoleKey } from '../roles.ts';
import { listPros, type ProCard } from '../pros.ts';
import { notify } from '../notify.ts';
import { CAP_SEED_BY_ID } from './capabilitySeed.ts';
import { IMPORTANCE, type Importance } from './families.ts';
import { deriveRoleCaps, OUTLOOK_LABEL, type Outlook } from './mapping.ts';
import { ensureHuman, hxIndex, listFutures, roleBrief, roleCaps, roleGrowth, searchRoles, similarRoles } from './store.ts';
import { PROJECT_BLUEPRINTS, type BlueprintEdgeDef, type BlueprintRoleDef, type ExtendedProjectBlueprint, type ProjectBlueprintSeed, type ProjectPhaseDef, type RecommendedAdditionDef } from './projectBlueprints.ts';
import type { GKind } from './graph.ts';

// ---------- Blueprints seeding & retrieval ----------

let blueprintsReady: Promise<void> | null = null;

export async function ensureProjectBlueprints(dbArg?: Db): Promise<void> {
  if (dbArg) {
    await seedBlueprints(dbArg);
    return;
  }
  if (!blueprintsReady) {
    blueprintsReady = (async () => {
      const db = await getDb();
      await seedBlueprints(db);
    })();
    blueprintsReady.catch(() => {
      blueprintsReady = null;
    });
  }
  await blueprintsReady;
}

async function seedBlueprints(db: Db): Promise<void> {
  const existing = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM hx_project_blueprints WHERE origin = 'seed'");
  const sample = await db.get<{ phases_json: string | null }>("SELECT phases_json FROM hx_project_blueprints WHERE id = 'bp-saas-product'");
  if (Number(existing?.n ?? 0) >= PROJECT_BLUEPRINTS.length && sample?.phases_json && sample.phases_json !== '[]') {
    return;
  }

  const now = nowIso();
  const CHUNK = db.kind === 'postgres' ? 100 : 25;
  for (let i = 0; i < PROJECT_BLUEPRINTS.length; i += CHUNK) {
    const slice = PROJECT_BLUEPRINTS.slice(i, i + CHUNK);
    const placeholders = slice.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed', 'published', ?)").join(', ');
    const params: unknown[] = [];
    for (const bp of slice) {
      params.push(
        bp.id,
        bp.slug,
        bp.name,
        bp.category,
        bp.summary,
        bp.workOrder,
        JSON.stringify(bp.objectives),
        JSON.stringify(bp.outcomes),
        JSON.stringify(bp.roles),
        JSON.stringify(bp.edges),
        JSON.stringify(bp.recommendedAdditions),
        bp.keywords,
        JSON.stringify(bp.phases ?? []),
        bp.typicalBudgetCents ?? bp.roles.reduce((s, r) => s + r.budgetCents, 0),
        bp.typicalWeeks ?? 6,
        now,
      );
    }
    await db.run(
      `INSERT INTO hx_project_blueprints (
        id, slug, name, category, summary, work_order,
        objectives_json, outcomes_json, roles_json, edges_json, recommended_additions_json,
        keywords, phases_json, typical_budget_cents, typical_weeks, origin, status, updated_at
      ) VALUES ${placeholders}
      ON CONFLICT (id) DO UPDATE SET
        name = excluded.name,
        category = excluded.category,
        summary = excluded.summary,
        work_order = excluded.work_order,
        objectives_json = excluded.objectives_json,
        outcomes_json = excluded.outcomes_json,
        roles_json = excluded.roles_json,
        edges_json = excluded.edges_json,
        recommended_additions_json = excluded.recommended_additions_json,
        keywords = excluded.keywords,
        phases_json = excluded.phases_json,
        typical_budget_cents = excluded.typical_budget_cents,
        typical_weeks = excluded.typical_weeks,
        updated_at = excluded.updated_at
      WHERE hx_project_blueprints.origin = 'seed'`,
      params,
    );
  }
}

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function listProjectBlueprints(): Promise<ExtendedProjectBlueprint[]> {
  try {
    await ensureProjectBlueprints();
    const db = await getDb();
    const rows = await db.all<{
      id: string;
      slug: string;
      name: string;
      category: string;
      summary: string;
      work_order: 'sequential' | 'parallel';
      objectives_json: string;
      outcomes_json: string;
      roles_json: string;
      edges_json: string;
      recommended_additions_json: string;
      keywords: string;
      phases_json: string | null;
      typical_budget_cents: number | null;
      typical_weeks: number | null;
    }>("SELECT * FROM hx_project_blueprints WHERE status = 'published' ORDER BY category, name");
    if (!rows.length) return PROJECT_BLUEPRINTS;
    return rows.map((r) => {
      const roles = parseJson<BlueprintRoleDef[]>(r.roles_json, []);
      return {
        id: r.id,
        slug: r.slug,
        name: r.name,
        category: r.category,
        summary: r.summary,
        workOrder: r.work_order === 'parallel' ? 'parallel' : 'sequential',
        objectives: parseJson<string[]>(r.objectives_json, []),
        outcomes: parseJson<string[]>(r.outcomes_json, []),
        roles,
        edges: parseJson<BlueprintEdgeDef[]>(r.edges_json, []),
        recommendedAdditions: parseJson<RecommendedAdditionDef[]>(r.recommended_additions_json, []),
        keywords: r.keywords ?? '',
        phases: parseJson<ProjectPhaseDef[]>(r.phases_json, []),
        typicalBudgetCents: Number(r.typical_budget_cents ?? 0) || roles.reduce((s, x) => s + x.budgetCents, 0),
        typicalWeeks: Number(r.typical_weeks ?? 6) || 6,
      };
    });
  } catch {
    return PROJECT_BLUEPRINTS;
  }
}

// ---------- Global Live Market Overview (for Landing Page & Research Platform) ----------

export interface GlobalMarketOverview {
  totalRoles: number;
  industriesCount: number;
  capabilitiesCount: number;
  familiesCount: number;
  futureRolesCount: number;
  growingPct: number;
  openProjectsCount: number;
  openSeatsCount: number;
  activeProsCount: number;
  templatesCount: number;
  assessmentsCount: number;
}

export async function getGlobalMarketOverview(): Promise<GlobalMarketOverview> {
  const { ensureAssessments, ASSESSMENT_SEED } = await import('./assessments.ts');
  await Promise.all([
    ensureHuman(),
    ensureProjectBlueprints().catch(() => undefined),
    ensureAssessments().catch(() => undefined),
  ]);
  const db = await getDb();
  const [idx, futures, roleAgg, liveAgg] = await Promise.all([
    hxIndex(),
    listFutures(),
    db.get<{ total: number; inds: number; growing: number }>(
      `SELECT COUNT(*) AS total,
              COUNT(DISTINCT industry_slug) AS inds,
              SUM(CASE WHEN outlook IN ('growing', 'specialized') THEN 1 ELSE 0 END) AS growing
       FROM hx_roles WHERE status = 'published'`,
    ),
    Promise.all([
      db.get<{ n: number }>("SELECT COUNT(*) AS n FROM products WHERE status = 'open' AND visibility = 'public'"),
      db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats s JOIN products p ON p.id = s.product_id WHERE p.status = 'open' AND p.visibility = 'public' AND s.status = 'open'"),
      db.get<{ n: number }>("SELECT COUNT(*) AS n FROM users WHERE account_type = 'pro' OR skills <> ''"),
      db.get<{ n: number }>("SELECT COUNT(*) AS n FROM hx_project_blueprints WHERE status = 'published'").catch(() => ({ n: PROJECT_BLUEPRINTS.length })),
      db.get<{ n: number }>('SELECT COUNT(*) AS n FROM hx_assessments WHERE published = 1').catch(() => ({ n: ASSESSMENT_SEED.length })),
    ]),
  ]);
  const totalRoles = Number(roleAgg?.total ?? 0);
  const growing = Number(roleAgg?.growing ?? 0);
  return {
    totalRoles,
    industriesCount: Number(roleAgg?.inds ?? 0),
    capabilitiesCount: idx.list.length,
    familiesCount: idx.families.length,
    futureRolesCount: futures.length,
    growingPct: totalRoles ? Math.round((growing / totalRoles) * 100) : 0,
    openProjectsCount: Number(liveAgg[0]?.n ?? 0),
    openSeatsCount: Number(liveAgg[1]?.n ?? 0),
    activeProsCount: Number(liveAgg[2]?.n ?? 0),
    templatesCount: Number(liveAgg[3]?.n ?? 0) || PROJECT_BLUEPRINTS.length,
    assessmentsCount: Number(liveAgg[4]?.n ?? 0) || ASSESSMENT_SEED.length,
  };
}

export interface ProjectSearchHit {
  kind: 'template' | 'open_project';
  id: string;
  label: string;
  sub: string;
  href: string;
  meta?: string;
}

export async function searchProjectsAndTemplates(q: string, limit = 6): Promise<ProjectSearchHit[]> {
  await ensureProjectBlueprints().catch(() => undefined);
  const db = await getDb();
  const clean = q.trim().toLowerCase();
  const like = `%${clean}%`;
  const templateFallback = () => {
    const matched = clean
      ? PROJECT_BLUEPRINTS.filter(
          (b) =>
            b.name.toLowerCase().includes(clean) ||
            b.category.toLowerCase().includes(clean) ||
            b.summary.toLowerCase().includes(clean) ||
            b.keywords.toLowerCase().includes(clean),
        )
      : PROJECT_BLUEPRINTS;
    return matched.slice(0, limit).map((b) => ({
      slug: b.slug,
      name: b.name,
      category: b.category,
      summary: b.summary,
      typical_weeks: b.typicalWeeks ?? 6,
      typical_budget_cents: b.typicalBudgetCents ?? 0,
    }));
  };
  const [templates, openProjects] = await Promise.all([
    (clean
      ? db.all<{ slug: string; name: string; category: string; summary: string; typical_weeks: number; typical_budget_cents: number }>(
          `SELECT slug, name, category, summary, typical_weeks, typical_budget_cents
           FROM hx_project_blueprints
           WHERE status = 'published'
             AND (LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(summary) LIKE ? OR LOWER(keywords) LIKE ?)
           ORDER BY CASE WHEN LOWER(name) LIKE ? THEN 0 ELSE 1 END, name
           LIMIT ?`,
          [like, like, like, like, `${clean}%`, limit],
        )
      : db.all<{ slug: string; name: string; category: string; summary: string; typical_weeks: number; typical_budget_cents: number }>(
          `SELECT slug, name, category, summary, typical_weeks, typical_budget_cents
           FROM hx_project_blueprints
           WHERE status = 'published'
           ORDER BY CASE WHEN id IN ('bp-saas-product','bp-ai-system','bp-website-redesign','bp-security-audit','bp-mobile-app','bp-market-strategy') THEN 0 ELSE 1 END, name
           LIMIT ?`,
          [limit],
        )
    ).catch(templateFallback),
    (clean
      ? db.all<{ slug: string; name: string; category: string; tagline: string; budget_cents: number }>(
          `SELECT slug, name, category, tagline, budget_cents
           FROM products
           WHERE status = 'open' AND visibility = 'public'
             AND (LOWER(name) LIKE ? OR LOWER(tagline) LIKE ? OR LOWER(category) LIKE ?)
           ORDER BY created_at DESC
           LIMIT ?`,
          [like, like, like, Math.max(3, Math.ceil(limit / 2))],
        )
      : db.all<{ slug: string; name: string; category: string; tagline: string; budget_cents: number }>(
          `SELECT slug, name, category, tagline, budget_cents
           FROM products
           WHERE status = 'open' AND visibility = 'public'
           ORDER BY created_at DESC
           LIMIT ?`,
          [Math.max(3, Math.ceil(limit / 2))],
        )
    ).catch(() => []),
  ]);

  const out: ProjectSearchHit[] = [];
  for (const t of templates) {
    out.push({
      kind: 'template',
      id: t.slug,
      label: t.name,
      sub: `${t.category} · ${t.typical_weeks || 6}w`,
      href: `/project-planner?type=${encodeURIComponent(t.slug)}`,
      meta: t.summary,
    });
  }
  for (const p of openProjects) {
    out.push({
      kind: 'open_project',
      id: p.slug,
      label: p.name,
      sub: `Open project · ${p.category || 'Multi-role'}`,
      href: `/p/${p.slug}`,
      meta: p.tagline,
    });
  }
  return out;
}

// ---------- Role Enrichment from Global Professional Intelligence Database ----------

export interface TieredCapability {
  id: string;
  name: string;
  importance: Importance;
  explanation: string;
}

export interface MatchedProSummary {
  id: string;
  name: string;
  handle: string;
  headline: string;
  country: string | null;
  rateCents: number | null;
  hourlyRateCents: number | null;
  specializations: string[];
  humanSkills: string[];
  approved: number;
  successRate: number | null;
  available: boolean;
  matchScore: number;
  matchReasons: string[];
}

export interface ProjectPlanRole {
  uid: string;
  roleId: number | null;
  title: string;
  specialization: string;
  lens: RoleKey;
  perspective: PerspectiveKey;
  color: string;
  industry: string;
  outlook: Outlook;
  outlookLabel: string;
  growth2030: number;
  aiExposure: string;
  stage: 'discover' | 'design' | 'build' | 'verify' | 'launch';
  budgetCents: number;
  pricing: 'fixed' | 'hourly';
  responsibilities: string;
  requirements: string;
  deliverables: string;
  technicalSkills: string[];
  capabilities: {
    essential: TieredCapability[];
    valuable: TieredCapability[];
    complementary: TieredCapability[];
  };
  matchedPros: MatchedProSummary[];
  invitedProIds?: string[];
}

export interface ProjectPlanEdge {
  fromUid: string;
  toUid: string;
  fromTitle: string;
  toTitle: string;
  label: string;
  kind: 'handoff' | 'collaborates' | 'verifies';
}

export interface MissingSpecializationRec {
  title: string;
  specialization: string;
  perspective: PerspectiveKey;
  reason: string;
  budgetCents: number;
  deliverables: string;
  priority: 'high' | 'recommended';
}

export interface TeamSynergyNote {
  pair: string;
  why: string;
}

export interface ProjectPlanResponse {
  planId?: string;
  blueprintSlug: string;
  title: string;
  projectType: string;
  category: string;
  summary: string;
  workOrder: 'sequential' | 'parallel';
  objectives: string[];
  outcomes: string[];
  brief: string;
  constraints?: string;
  targetBudgetCents?: number;
  deadline?: string;
  typicalWeeks?: number;
  totalBudgetCents: number;
  phases: ProjectPhaseDef[];
  roles: ProjectPlanRole[];
  edges: ProjectPlanEdge[];
  perspectiveCoverage: { key: PerspectiveKey; name: string; color: string; count: number }[];
  missingSpecializations: MissingSpecializationRec[];
  synergies: TeamSynergyNote[];
}

function findResearchRole(title: string): Role | undefined {
  const q = title.trim().toLowerCase();
  if (!q) return undefined;
  const exact = RESEARCH.find((r) => r.type !== 'Reclassified' && r.title.toLowerCase() === q);
  if (exact) return exact;
  const starts = RESEARCH.find((r) => r.type !== 'Reclassified' && (r.title.toLowerCase().includes(q) || q.includes(r.title.toLowerCase())));
  if (starts) return starts;
  const words = q.split(/[\s/,-]+/).filter((w) => w.length >= 3);
  if (!words.length) return undefined;
  let best: { r: Role; hits: number } | undefined;
  for (const r of RESEARCH) {
    if (r.type === 'Reclassified') continue;
    const hay = `${r.title} ${r.existing} ${r.skills}`.toLowerCase();
    const hits = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
    if (hits > 0 && (!best || hits > best.hits)) best = { r, hits };
  }
  return best?.r;
}

export async function enrichRoleIntelligence(
  input: {
    uid?: string;
    title: string;
    specialization?: string;
    budgetCents?: number;
    pricing?: 'fixed' | 'hourly';
    responsibilities?: string;
    requirements?: string;
    deliverables?: string;
    stage?: 'discover' | 'design' | 'build' | 'verify' | 'launch';
  },
  allPros?: ProCard[],
): Promise<ProjectPlanRole> {
  await ensureHuman();
  const matched = findResearchRole(input.title);
  const title = input.title.trim() || matched?.title || 'Specialist';
  const lens = lensFor(title);
  const perspective = PERSPECTIVE_OF[lens];
  const color = CORE[lens].color;
  const uid = input.uid || `role_${slugOf(title)}_${randomId(4)}`;

  let capList: TieredCapability[] = [];
  let outlook: Outlook = 'stable';
  let growth2030 = 6;
  let aiExposure = 'Moderate';
  let industry = 'Technology & Product';
  let technicalSkills: string[] = [];

  if (matched) {
    const [brief, dbCaps] = await Promise.all([roleBrief(matched.id), roleCaps(matched.id)]);
    outlook = brief?.outlook ?? 'stable';
    growth2030 = roleGrowth(matched.id);
    aiExposure = matched.exposure;
    industry = matched.industry;
    technicalSkills = matched.skills
      .split(/,\s*/)
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 8);
    if (dbCaps.length) {
      capList = dbCaps.map((c) => ({
        id: c.capability_id,
        name: c.cap.name,
        importance: c.importance,
        explanation: c.explanation || c.cap.definition,
      }));
    } else {
      capList = deriveRoleCaps(matched).map((c) => ({
        id: c.capabilityId,
        name: CAP_SEED_BY_ID.get(c.capabilityId)?.name ?? c.capabilityId.replace(/-/g, ' '),
        importance: c.importance,
        explanation: c.explanation,
      }));
    }
  } else {
    // Fallback grounded in the lens perspective & core capabilities
    const idx = await hxIndex();
    const fallbackCapIds =
      lens === 'designer'
        ? ['visual-judgment', 'empathy', 'creative-direction', 'system-thinking', 'user-advocacy', 'aesthetic-taste']
        : lens === 'developer'
          ? ['systems-architecture', 'root-cause-diagnosis', 'trade-off-judgment', 'debugging-intuition', 'security-mindset', 'technical-ownership']
          : lens === 'copywriter'
            ? ['editorial-judgment', 'persuasive-storytelling', 'audience-empathy', 'voice-craft', 'clarity-editing', 'brand-stewardship']
            : lens === 'breaker' || lens === 'tester'
              ? ['adversarial-thinking', 'edge-case-intuition', 'risk-judgment', 'verification-rigor', 'accountability', 'quality-stewardship']
              : ['strategic-judgment', 'stakeholder-alignment', 'problem-framing', 'decision-ownership', 'critical-thinking', 'synthesis'];
    const seeded = idx.list
      .filter((c) => fallbackCapIds.some((fid) => c.id.includes(fid.split('-')[0])))
      .slice(0, 9);
    capList = seeded.map((c, i) => ({
      id: c.id,
      name: c.name,
      importance: i < 3 ? 'essential' : i < 6 ? 'valuable' : 'complementary',
      explanation: c.definition,
    }));
    technicalSkills = CORE[lens].looksAt.slice(0, 6);
  }

  const essential = capList.filter((c) => c.importance === 'essential').slice(0, 5);
  const valuable = capList.filter((c) => c.importance === 'valuable').slice(0, 5);
  const complementary = capList.filter((c) => c.importance === 'complementary').slice(0, 4);

  const pros = allPros ?? (await listPros({ limit: 80 }));
  const matchedPros = rankProsForRole(pros, title, lens, [...essential, ...valuable].map((c) => c.id));

  const stage: ProjectPlanRole['stage'] =
    input.stage ??
    (lens === 'strategist' || lens === 'analyst'
      ? 'discover'
      : lens === 'designer' || lens === 'copywriter' || lens === 'humanizer'
        ? 'design'
        : lens === 'developer'
          ? 'build'
          : lens === 'breaker' || lens === 'tester' || lens === 'human'
            ? 'verify'
            : 'launch');

  return {
    uid,
    roleId: matched?.id ?? null,
    title,
    specialization: input.specialization?.trim() || matched?.industry || CORE[lens].name,
    lens,
    perspective,
    color,
    industry,
    outlook,
    outlookLabel: OUTLOOK_LABEL[outlook] ?? 'Stable',
    growth2030,
    aiExposure,
    stage,
    budgetCents: Math.max(2500, Math.round(input.budgetCents ?? 25000)),
    pricing: input.pricing === 'hourly' ? 'hourly' : 'fixed',
    responsibilities: input.responsibilities?.trim() || matched?.human || CORE[lens].asks,
    requirements: input.requirements?.trim() || (technicalSkills.length ? `Proven craft in ${technicalSkills.slice(0, 3).join(', ')}.` : `Demonstrated judgment in ${CORE[lens].name.toLowerCase()} work.`),
    deliverables: input.deliverables?.trim() || CORE[lens].deliverable,
    technicalSkills,
    capabilities: { essential, valuable, complementary },
    matchedPros,
  };
}

function rankProsForRole(pros: ProCard[], title: string, lens: RoleKey, capIds: string[]): MatchedProSummary[] {
  const titleLow = title.toLowerCase();
  const titleWords = titleLow.split(/[\s/,-]+/).filter((w) => w.length >= 3);
  const capSet = new Set(capIds);

  const scored = pros
    .map((p) => {
      let score = 0;
      const reasons: string[] = [];
      if (p.specializations.some((s) => s.toLowerCase() === titleLow)) {
        score += 45;
        reasons.push(`Specializes in ${title}`);
      } else if (p.specializations.some((s) => titleWords.some((w) => s.toLowerCase().includes(w)))) {
        score += 24;
        reasons.push('Related specialization');
      }
      if (p.skills.includes(lens)) {
        score += 25;
        reasons.push(`${CORE[lens].name} track record`);
      }
      if (titleWords.some((w) => p.headline.toLowerCase().includes(w))) {
        score += 14;
      }
      const sharedCaps = p.humanSkills.filter((h) => capSet.has(h));
      if (sharedCaps.length) {
        score += Math.min(24, sharedCaps.length * 8);
        reasons.push(`${sharedCaps.length} matching human capabilit${sharedCaps.length === 1 ? 'y' : 'ies'}`);
      }
      if (p.approved > 0) {
        score += Math.min(12, p.approved * 2);
        reasons.push(`${p.approved} approved seat${p.approved === 1 ? '' : 's'}`);
      }
      if (p.available) score += 6;
      return {
        p,
        score,
        reasons: reasons.slice(0, 3),
      };
    })
    .filter((x) => x.score >= 20)
    .sort((a, b) => b.score - a.score || b.p.approved - a.p.approved)
    .slice(0, 4);

  return scored.map(({ p, score, reasons }) => ({
    id: p.id,
    name: p.name,
    handle: p.handle,
    headline: p.headline || p.specializations[0] || CORE[lens].name,
    country: p.country,
    rateCents: p.rate_cents,
    hourlyRateCents: p.hourly_rate_cents,
    specializations: p.specializations.slice(0, 4),
    humanSkills: p.humanSkills.slice(0, 5),
    approved: p.approved,
    successRate: p.successRate,
    available: Boolean(p.available),
    matchScore: Math.min(99, score),
    matchReasons: reasons,
  }));
}

// ---------- Missing Specialization & Team Synergy Analysis ----------

export function analyzeTeamComposition(
  roles: ProjectPlanRole[],
  blueprint?: ProjectBlueprintSeed,
  briefText = '',
): {
  perspectiveCoverage: ProjectPlanResponse['perspectiveCoverage'];
  missingSpecializations: MissingSpecializationRec[];
  synergies: TeamSynergyNote[];
} {
  const counts = new Map<PerspectiveKey, number>();
  const persKeys: PerspectiveKey[] = ['business', 'clarity', 'experience', 'function', 'human'];
  for (const k of persKeys) counts.set(k, 0);
  for (const r of roles) counts.set(r.perspective, (counts.get(r.perspective) ?? 0) + 1);

  const perspectiveCoverage = persKeys.map((key) => ({
    key,
    name: PERSPECTIVES[key].name,
    color: PERSPECTIVES[key].color,
    count: counts.get(key) ?? 0,
  }));

  const existingTitles = new Set(roles.map((r) => r.title.toLowerCase()));
  const missing: MissingSpecializationRec[] = [];
  const lowBrief = briefText.toLowerCase();

  // 1. Blueprint-specific recommended additions not yet on the team
  if (blueprint) {
    for (const add of blueprint.recommendedAdditions) {
      if (existingTitles.has(add.title.toLowerCase())) continue;
      const triggered = add.triggerKeywords?.some((kw) => lowBrief.includes(kw));
      missing.push({
        title: add.title,
        specialization: add.specialization,
        perspective: PERSPECTIVE_OF[lensFor(add.title)],
        reason: add.reason,
        budgetCents: add.budgetCents,
        deliverables: add.deliverables,
        priority: triggered ? 'high' : 'recommended',
      });
    }
  }

  // 2. Structural perspective gap checks (works for custom teams and edited tables)
  if ((counts.get('function') ?? 0) > 0 && !roles.some((r) => r.lens === 'tester' || r.lens === 'breaker' || r.lens === 'human')) {
    if (!missing.some((m) => m.title.toLowerCase().includes('qa'))) {
      missing.push({
        title: 'Software QA Engineer',
        specialization: 'Release Verification & Edge-Case Testing',
        perspective: 'function',
        reason: 'Your team builds technical output without dedicated independent verification.',
        budgetCents: 25000,
        deliverables: 'Test plan, reproducible issue log, and release sign-off.',
        priority: 'high',
      });
    }
  }
  if ((counts.get('experience') ?? 0) > 0 && (counts.get('clarity') ?? 0) === 0 && !existingTitles.has('copywriter')) {
    if (!missing.some((m) => m.title.toLowerCase() === 'copywriter')) {
      missing.push({
        title: 'Copywriter',
        specialization: 'Product Messaging & Conversion Copy',
        perspective: 'clarity',
        reason: 'Visual design converts far better when paired with sharp human positioning and microcopy.',
        budgetCents: 18000,
        deliverables: 'Headline system, core page copy, and onboarding microcopy.',
        priority: 'recommended',
      });
    }
  }
  if ((counts.get('business') ?? 0) === 0 && roles.length >= 2 && !existingTitles.has('product manager')) {
    if (!missing.some((m) => m.title.toLowerCase() === 'product manager')) {
      missing.push({
        title: 'Product Manager',
        specialization: 'Scope Alignment & Prioritization',
        perspective: 'business',
        reason: 'Anchors scope trade-offs and keeps specialists aligned around measurable outcomes.',
        budgetCents: 40000,
        deliverables: 'Prioritized scope brief, milestone criteria, and risk trade-off log.',
        priority: 'recommended',
      });
    }
  }

  // 3. Synergies between current roles
  const synergies: TeamSynergyNote[] = [];
  for (let i = 0; i < roles.length; i++) {
    for (let j = i + 1; j < roles.length; j++) {
      const a = roles[i];
      const b = roles[j];
      if (a.perspective !== b.perspective && synergies.length < 4) {
        synergies.push({
          pair: `${a.title} + ${b.title}`,
          why: `Pairs ${PERSPECTIVES[a.perspective].name.toLowerCase()} with ${PERSPECTIVES[b.perspective].name.toLowerCase()} so decisions are pressure-tested before handoff.`,
        });
      }
    }
  }

  return {
    perspectiveCoverage,
    missingSpecializations: missing.slice(0, 5),
    synergies,
  };
}

// ---------- Build Full Employer Project Requirements Plan ----------

export async function generateProjectPlan(input: {
  blueprintSlug?: string;
  projectType?: string;
  title?: string;
  objectives?: string[];
  outcomes?: string[];
  brief?: string;
  constraints?: string;
  targetBudgetCents?: number;
  deadline?: string;
  workOrder?: 'sequential' | 'parallel';
}): Promise<ProjectPlanResponse> {
  await ensureHuman();
  const blueprints = await listProjectBlueprints();
  const brief = (input.brief ?? '').trim().slice(0, 1200);
  const constraints = (input.constraints ?? '').trim().slice(0, 600);
  const deadline = (input.deadline ?? '').trim().slice(0, 60);
  const targetBudgetCents = typeof input.targetBudgetCents === 'number' && input.targetBudgetCents >= 50000
    ? Math.min(500000000, Math.round(input.targetBudgetCents))
    : undefined;
  const objectives = (input.objectives ?? []).map((x) => x.trim()).filter(Boolean).slice(0, 6);
  const outcomes = (input.outcomes ?? []).map((x) => x.trim()).filter(Boolean).slice(0, 6);

  // Pick blueprint by slug, or score against projectType + objectives + brief
  let bp = blueprints.find((b) => b.slug === input.blueprintSlug);
  if (!bp) {
    const query = `${input.projectType ?? ''} ${input.title ?? ''} ${objectives.join(' ')} ${outcomes.join(' ')} ${brief} ${constraints}`.toLowerCase();
    const words = query.split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
    let bestScore = -1;
    for (const candidate of blueprints) {
      const hay = `${candidate.name} ${candidate.category} ${candidate.summary} ${candidate.keywords}`.toLowerCase();
      const score = words.reduce((s, w) => s + (hay.includes(w) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        bp = candidate;
      }
    }
    bp = bp ?? blueprints[0];
  }

  const allPros = await listPros({ limit: 80 });
  const chosenDefs: BlueprintRoleDef[] = [...bp.roles];

  // Dynamically augment with objective/brief/constraints-triggered specialists if clearly requested
  const combinedText = `${objectives.join(' ')} ${outcomes.join(' ')} ${brief} ${constraints}`.toLowerCase();
  for (const add of bp.recommendedAdditions) {
    if (
      chosenDefs.length < 6 &&
      add.triggerKeywords?.some((kw) => combinedText.includes(kw)) &&
      !chosenDefs.some((r) => r.title.toLowerCase() === add.title.toLowerCase())
    ) {
      chosenDefs.push({
        title: add.title,
        specialization: add.specialization,
        budgetCents: add.budgetCents,
        responsibilities: add.reason,
        requirements: `Hands-on experience delivering ${add.specialization.toLowerCase()}.`,
        deliverables: add.deliverables,
        stage: 'verify',
      });
    }
  }

  // Scale role budgets proportionally when the employer specifies a target budget
  const baseTotal = chosenDefs.reduce((s, d) => s + d.budgetCents, 0) || 1;
  const scaledBudgets = targetBudgetCents
    ? chosenDefs.map((d) => Math.max(10000, Math.round((d.budgetCents / baseTotal) * targetBudgetCents / 500) * 500))
    : chosenDefs.map((d) => d.budgetCents);

  const roles = await Promise.all(
    chosenDefs.map((def, i) =>
      enrichRoleIntelligence(
        {
          uid: `role_${i + 1}_${slugOf(def.title)}`,
          title: def.title,
          specialization: def.specialization,
          budgetCents: scaledBudgets[i],
          responsibilities: def.responsibilities,
          requirements: def.requirements,
          deliverables: def.deliverables,
          stage: def.stage,
        },
        allPros,
      ),
    ),
  );

  // Resolve inter-role collaboration edges
  const byTitle = new Map(roles.map((r) => [r.title.toLowerCase(), r]));
  const edges: ProjectPlanEdge[] = [];
  for (const e of bp.edges) {
    const from = byTitle.get(e.fromTitle.toLowerCase());
    const to = byTitle.get(e.toTitle.toLowerCase());
    if (from && to) {
      edges.push({ fromUid: from.uid, toUid: to.uid, fromTitle: from.title, toTitle: to.title, label: e.label, kind: e.kind });
    }
  }
  for (const r of roles) {
    if (!edges.some((e) => e.fromUid === r.uid || e.toUid === r.uid) && roles.length > 1) {
      const anchor = roles.find((x) => x.uid !== r.uid && (x.stage === 'build' || x.stage === 'design')) ?? roles[0];
      edges.push({ fromUid: anchor.uid, toUid: r.uid, fromTitle: anchor.title, toTitle: r.title, label: 'Cross-functional review', kind: 'verifies' });
    }
  }

  // Build project phases (incorporating constraints and target deadline if specified)
  const basePhases: ProjectPhaseDef[] = bp.phases?.length
    ? bp.phases.map((p) => ({ ...p, ownerRoles: [...p.ownerRoles], tasks: [...p.tasks], deliverables: [...p.deliverables] }))
    : [
        {
          id: `${bp.slug}-p1`,
          name: '1. Discovery & Alignment',
          window: 'Weeks 1–2',
          ownerRoles: roles.slice(0, 2).map((r) => r.title),
          tasks: ['Clarify objectives, constraints, and measurable acceptance criteria', 'Audit existing assets and critical risks'],
          deliverables: [roles[0]?.deliverables ?? 'Signed project brief & milestone plan'],
        },
        {
          id: `${bp.slug}-p2`,
          name: '2. Design & Architecture',
          window: 'Weeks 3–4',
          ownerRoles: roles.slice(1, 3).map((r) => r.title),
          tasks: ['Produce structural blueprint, specs, and interactive prototypes', 'Validate key trade-offs before execution'],
          deliverables: [roles[1]?.deliverables ?? 'Approved architecture & design system'],
          dependsOn: '1. Discovery & Alignment',
        },
        {
          id: `${bp.slug}-p3`,
          name: '3. Execution & Integration',
          window: 'Weeks 5–7',
          ownerRoles: roles.slice(1).map((r) => r.title),
          tasks: ['Build and integrate core deliverables across roles', 'Document assumptions and reasoning at each milestone'],
          deliverables: [roles[2]?.deliverables ?? 'Production-ready deliverables'],
          dependsOn: '2. Design & Architecture',
        },
        {
          id: `${bp.slug}-p4`,
          name: '4. Verification & Handoff',
          window: 'Week 8',
          ownerRoles: roles.slice(-2).map((r) => r.title),
          tasks: ['Run independent quality, usability, and risk verification', 'Deliver final assets and operational handoff notes'],
          deliverables: [roles[roles.length - 1]?.deliverables ?? 'Verified sign-off & launch package'],
          dependsOn: '3. Execution & Integration',
        },
      ];

  if (constraints && basePhases[0]) {
    basePhases[0].tasks.push(`Validate key constraint: ${constraints.slice(0, 120)}`);
  }
  if (deadline && basePhases.length) {
    basePhases[basePhases.length - 1].window = `Target: ${deadline}`;
  }

  const analysis = analyzeTeamComposition(roles, bp, combinedText);
  const totalBudgetCents = roles.reduce((s, r) => s + r.budgetCents, 0);

  return {
    blueprintSlug: bp.slug,
    title: input.title?.trim() || `${bp.name} Plan`,
    projectType: input.projectType?.trim() || bp.name,
    category: bp.category,
    summary: bp.summary,
    workOrder: input.workOrder ?? bp.workOrder,
    objectives: objectives.length ? objectives : bp.objectives,
    outcomes: outcomes.length ? outcomes : bp.outcomes,
    brief,
    constraints,
    targetBudgetCents: targetBudgetCents ?? totalBudgetCents,
    deadline,
    typicalWeeks: bp.typicalWeeks ?? 6,
    totalBudgetCents,
    phases: basePhases,
    roles,
    edges,
    ...analysis,
  };
}

// ---------- Save, Load & Invite on Interactive Employer Project Plans ----------

export async function saveProjectPlan(
  ownerId: string | null,
  plan: {
    id?: string;
    blueprintSlug?: string;
    title: string;
    projectType: string;
    category: string;
    objectives: string[];
    outcomes: string[];
    brief: string;
    constraints?: string;
    targetBudgetCents?: number;
    deadline?: string;
    workOrder: 'sequential' | 'parallel';
    phases?: ProjectPhaseDef[];
    roles: ProjectPlanRole[];
    edges: ProjectPlanEdge[];
  },
): Promise<{ id: string }> {
  const db = await getDb();
  const now = nowIso();
  const id = plan.id && /^plan_[a-zA-Z0-9_-]{6,40}$/.test(plan.id) ? plan.id : `plan_${randomId(12)}`;
  const existing = await db.get<{ id: string; owner_id: string | null }>('SELECT id, owner_id FROM hx_project_plans WHERE id = ?', [id]);
  const phasesJson = JSON.stringify((plan.phases ?? []).slice(0, 8));
  const constraints = (plan.constraints ?? '').slice(0, 600);
  const targetBudget = Math.max(0, Math.round(plan.targetBudgetCents ?? plan.roles.reduce((s, r) => s + (Number(r.budgetCents) || 0), 0)));
  const deadline = (plan.deadline ?? '').slice(0, 60);

  if (existing && existing.owner_id && ownerId && existing.owner_id !== ownerId) {
    const copyId = `plan_${randomId(12)}`;
    await db.run(
      `INSERT INTO hx_project_plans (id, owner_id, blueprint_slug, title, project_type, category, objectives_json, outcomes_json, brief, constraints, target_budget_cents, deadline, work_order, phases_json, roles_json, edges_json, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)`,
      [
        copyId,
        ownerId,
        plan.blueprintSlug ?? '',
        plan.title.slice(0, 140),
        plan.projectType.slice(0, 100),
        plan.category.slice(0, 80),
        JSON.stringify(plan.objectives.slice(0, 8)),
        JSON.stringify(plan.outcomes.slice(0, 8)),
        plan.brief.slice(0, 2000),
        constraints,
        targetBudget,
        deadline,
        plan.workOrder === 'parallel' ? 'parallel' : 'sequential',
        phasesJson,
        JSON.stringify(plan.roles.slice(0, 12)),
        JSON.stringify(plan.edges.slice(0, 30)),
        now,
        now,
      ],
    );
    return { id: copyId };
  }

  await db.run(
    `INSERT INTO hx_project_plans (id, owner_id, blueprint_slug, title, project_type, category, objectives_json, outcomes_json, brief, constraints, target_budget_cents, deadline, work_order, phases_json, roles_json, edges_json, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft', ?, ?)
     ON CONFLICT (id) DO UPDATE SET
       owner_id = COALESCE(hx_project_plans.owner_id, excluded.owner_id),
       blueprint_slug = excluded.blueprint_slug,
       title = excluded.title,
       project_type = excluded.project_type,
       category = excluded.category,
       objectives_json = excluded.objectives_json,
       outcomes_json = excluded.outcomes_json,
       brief = excluded.brief,
       constraints = excluded.constraints,
       target_budget_cents = excluded.target_budget_cents,
       deadline = excluded.deadline,
       work_order = excluded.work_order,
       phases_json = excluded.phases_json,
       roles_json = excluded.roles_json,
       edges_json = excluded.edges_json,
       updated_at = excluded.updated_at`,
    [
      id,
      ownerId,
      plan.blueprintSlug ?? '',
      plan.title.slice(0, 140),
      plan.projectType.slice(0, 100),
      plan.category.slice(0, 80),
      JSON.stringify(plan.objectives.slice(0, 8)),
      JSON.stringify(plan.outcomes.slice(0, 8)),
      plan.brief.slice(0, 2000),
      constraints,
      targetBudget,
      deadline,
      plan.workOrder === 'parallel' ? 'parallel' : 'sequential',
      phasesJson,
      JSON.stringify(plan.roles.slice(0, 12)),
      JSON.stringify(plan.edges.slice(0, 30)),
      now,
      now,
    ],
  );
  return { id };
}

export async function getProjectPlan(id: string): Promise<{
  id: string;
  ownerId: string | null;
  blueprintSlug: string;
  title: string;
  projectType: string;
  category: string;
  objectives: string[];
  outcomes: string[];
  brief: string;
  constraints: string;
  targetBudgetCents: number;
  deadline: string;
  workOrder: 'sequential' | 'parallel';
  phases: ProjectPhaseDef[];
  roles: ProjectPlanRole[];
  edges: ProjectPlanEdge[];
  productId: string | null;
  invites: { roleUid: string; proUserId: string; status: string }[];
} | null> {
  const db = await getDb();
  const row = await db.get<{
    id: string;
    owner_id: string | null;
    blueprint_slug: string;
    title: string;
    project_type: string;
    category: string;
    objectives_json: string;
    outcomes_json: string;
    brief: string;
    constraints: string | null;
    target_budget_cents: number | null;
    deadline: string | null;
    work_order: 'sequential' | 'parallel';
    phases_json: string | null;
    roles_json: string;
    edges_json: string;
    product_id: string | null;
  }>('SELECT * FROM hx_project_plans WHERE id = ?', [id]);
  if (!row) return null;
  const invRows = await db.all<{ role_uid: string; pro_user_id: string; status: string }>(
    'SELECT role_uid, pro_user_id, status FROM hx_role_invites WHERE plan_id = ?',
    [id],
  );
  const roles = parseJson<ProjectPlanRole[]>(row.roles_json, []);
  return {
    id: row.id,
    ownerId: row.owner_id,
    blueprintSlug: row.blueprint_slug,
    title: row.title,
    projectType: row.project_type,
    category: row.category,
    objectives: parseJson<string[]>(row.objectives_json, []),
    outcomes: parseJson<string[]>(row.outcomes_json, []),
    brief: row.brief,
    constraints: row.constraints ?? '',
    targetBudgetCents: Number(row.target_budget_cents ?? 0) || roles.reduce((s, r) => s + (Number(r.budgetCents) || 0), 0),
    deadline: row.deadline ?? '',
    workOrder: row.work_order === 'parallel' ? 'parallel' : 'sequential',
    phases: parseJson<ProjectPhaseDef[]>(row.phases_json, []),
    roles,
    edges: parseJson<ProjectPlanEdge[]>(row.edges_json, []),
    productId: row.product_id,
    invites: invRows.map((i) => ({ roleUid: i.role_uid, proUserId: i.pro_user_id, status: i.status })),
  };
}

export async function inviteProToPlanRole(input: {
  planId: string;
  roleUid: string;
  roleTitle: string;
  proUserId: string;
  inviterId: string;
  inviterName: string;
  projectTitle: string;
  note?: string;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const db = await getDb();
  const pro = await db.get<{ id: string; name: string }>('SELECT id, name FROM users WHERE id = ?', [input.proUserId]);
  if (!pro) return { ok: false, error: 'Professional not found.' };
  const id = `inv_${randomId(10)}`;
  const now = nowIso();
  await db.run(
    `INSERT INTO hx_role_invites (id, plan_id, role_uid, role_title, pro_user_id, inviter_id, note, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'sent', ?)
     ON CONFLICT (plan_id, role_uid, pro_user_id) DO UPDATE SET note = excluded.note, status = 'sent'`,
    [id, input.planId, input.roleUid, input.roleTitle.slice(0, 80), input.proUserId, input.inviterId, (input.note ?? '').slice(0, 400), now],
  );
  await notify(
    input.proUserId,
    `${input.inviterName} invited you as ${input.roleTitle} on "${input.projectTitle}"`,
    `/project-planner?plan=${encodeURIComponent(input.planId)}`,
    db,
    { email: `Project invite: ${input.roleTitle}` },
  );
  return { ok: true, id };
}

// ---------- Detailed Interactive Table for Global Market & Employee Profession Outlook ----------

export interface ProfessionTableRow {
  roleId: number;
  title: string;
  industry: string;
  industrySlug: string;
  level: string;
  outlook: Outlook;
  outlookLabel: string;
  growth2030: number;
  aiExposure: string;
  remote: boolean;
  freelance: boolean;
  technicalSkills: string[];
  essentialCaps: { id: string; name: string }[];
  valuableCaps: { id: string; name: string }[];
  complementaryCaps: { id: string; name: string }[];
  openSeatsCount: number;
  href: string;
}

export interface MatchingProjectRow {
  productId: string;
  slug: string;
  projectName: string;
  tagline: string;
  category: string;
  seatId: string;
  roleTitle: string;
  rewardCents: number;
  humanSkills: string[];
  matchReason: string;
  applyHref: string;
  projectHref: string;
}

export interface InfographicTableData {
  focusKind: GKind;
  focusTitle: string;
  subtitle: string;
  professions: ProfessionTableRow[];
  matchingProjects: MatchingProjectRow[];
  relatedAlternatives: { roleId: number; title: string; industry: string; outlookLabel: string; growth2030: number; href: string }[];
}

export async function getInfographicTableData(kind: GKind, id: string): Promise<InfographicTableData> {
  await ensureHuman();
  const db = await getDb();
  const idx = await hxIndex();

  let roleIds: number[] = [];
  let focusTitle = 'Global Job Market';
  let subtitle = 'Interactive profession intelligence, tiered human capabilities, 2030 forecasts, and live projects.';
  let relatedAlternatives: InfographicTableData['relatedAlternatives'] = [];
  let focusCapIds: string[] = [];
  let focusLens: RoleKey | null = null;

  if (kind === 'role') {
    const rid = Number(id);
    const brief = Number.isInteger(rid) && rid > 0 ? await roleBrief(rid) : undefined;
    if (brief) {
      focusTitle = brief.title;
      subtitle = `${brief.industry} · ${OUTLOOK_LABEL[brief.outlook]} · 2026–2030 outlook & live project matches`;
      focusLens = lensFor(brief.title);
      const [sim, alt, caps] = await Promise.all([
        similarRoles(rid, { limit: 12 }),
        similarRoles(rid, { otherGroups: true, limit: 8 }),
        roleCaps(rid),
      ]);
      roleIds = [rid, ...sim.map((s) => s.id)];
      focusCapIds = caps.filter((c) => c.importance !== 'complementary').map((c) => c.capability_id);
      relatedAlternatives = alt.map((a) => ({
        roleId: a.id,
        title: a.title,
        industry: a.industry,
        outlookLabel: OUTLOOK_LABEL[a.outlook] ?? a.outlook,
        growth2030: roleGrowth(a.id),
        href: `/human-jobs?role=${a.id}`,
      }));
    }
  } else if (kind === 'industry') {
    const res = await searchRoles({ industry: [id], sort: 'growth', page: 1, size: 24 });
    roleIds = res.items.map((r) => r.id);
    focusTitle = res.items[0]?.industry ?? id.replace(/-/g, ' ');
    subtitle = `Top roles, 2030 trajectories, human capability tiers, and open seats in ${focusTitle}.`;
  } else if (kind === 'capability') {
    const cap = idx.caps.get(id);
    const res = await searchRoles({ caps: [id], sort: 'growth', page: 1, size: 24 });
    roleIds = res.items.map((r) => r.id);
    focusTitle = cap?.name ?? id.replace(/-/g, ' ');
    focusCapIds = [id];
    subtitle = `Professions where ${focusTitle} creates strong human advantage.`;
  } else if (kind === 'family') {
    const fam = idx.families.find((f) => f.id === id);
    const res = await searchRoles({ family: [id], sort: 'growth', page: 1, size: 24 });
    roleIds = res.items.map((r) => r.id);
    focusTitle = fam?.name ?? id;
    subtitle = `Roles relying on the ${focusTitle} capability family.`;
  } else {
    const res = await searchRoles({ sort: 'growth', page: 1, size: 24 });
    roleIds = res.items.map((r) => r.id);
    focusTitle = 'Global Job Market';
  }

  // Fetch open public projects + open seats from WhoIsMoth
  const openSeats = await db.all<{
    product_id: string;
    slug: string;
    name: string;
    tagline: string;
    category: string;
    seat_id: string;
    role: RoleKey;
    role_label: string;
    reward_cents: number;
    human_skills: string;
  }>(
    `SELECT p.id AS product_id, p.slug, p.name, p.tagline, p.category,
            s.id AS seat_id, s.role, s.role_label, s.reward_cents, s.human_skills
     FROM seats s
     JOIN products p ON p.id = s.product_id
     WHERE p.status = 'open' AND p.visibility = 'public' AND s.status = 'open'
     ORDER BY s.reward_cents DESC, p.created_at DESC
     LIMIT 60`,
  );

  // Build open seat count map by lowercase role title
  const seatCountByTitle = new Map<string, number>();
  for (const s of openSeats) {
    const k = (s.role_label || CORE[s.role]?.name || s.role).toLowerCase();
    seatCountByTitle.set(k, (seatCountByTitle.get(k) ?? 0) + 1);
  }

  // Enrich each profession row with tiered capabilities & technical skills
  const researchById = new Map(RESEARCH.map((r) => [r.id, r]));
  const professions: ProfessionTableRow[] = [];

  if (roleIds.length) {
    const ph = roleIds.map(() => '?').join(',');
    const [rRows, cRows] = await Promise.all([
      db.all<{ id: number; title: string; industry: string; industry_slug: string; level: string; outlook: Outlook; exposure: string; remote: number; freelance: number }>(
        `SELECT id, title, industry, industry_slug, level, outlook, exposure, remote, freelance FROM hx_roles WHERE id IN (${ph})`,
        roleIds,
      ),
      db.all<{ role_id: number; capability_id: string; importance: Importance; weight: number }>(
        `SELECT role_id, capability_id, importance, weight FROM hx_role_caps WHERE role_id IN (${ph}) ORDER BY weight DESC, capability_id`,
        roleIds,
      ),
    ]);
    const rowById = new Map(rRows.map((r) => [Number(r.id), r]));
    const capsByRole = new Map<number, { id: string; name: string; importance: Importance }[]>();
    for (const c of cRows) {
      const rid = Number(c.role_id);
      const list = capsByRole.get(rid) ?? [];
      const capObj = idx.caps.get(c.capability_id);
      if (capObj) list.push({ id: c.capability_id, name: capObj.name, importance: c.importance });
      capsByRole.set(rid, list);
    }

    for (const rid of roleIds) {
      const row = rowById.get(rid);
      if (!row) continue;
      const res = researchById.get(rid);
      const caps = capsByRole.get(rid) ?? [];
      professions.push({
        roleId: rid,
        title: row.title,
        industry: row.industry,
        industrySlug: row.industry_slug,
        level: row.level,
        outlook: row.outlook,
        outlookLabel: OUTLOOK_LABEL[row.outlook] ?? row.outlook,
        growth2030: roleGrowth(rid),
        aiExposure: row.exposure,
        remote: Boolean(Number(row.remote)),
        freelance: Boolean(Number(row.freelance)),
        technicalSkills: (res?.skills ?? '')
          .split(/,\s*/)
          .map((x) => x.trim())
          .filter(Boolean)
          .slice(0, 6),
        essentialCaps: caps.filter((c) => c.importance === 'essential').slice(0, 4).map(({ id: cid, name }) => ({ id: cid, name })),
        valuableCaps: caps.filter((c) => c.importance === 'valuable').slice(0, 4).map(({ id: cid, name }) => ({ id: cid, name })),
        complementaryCaps: caps.filter((c) => c.importance === 'complementary').slice(0, 3).map(({ id: cid, name }) => ({ id: cid, name })),
        openSeatsCount: seatCountByTitle.get(row.title.toLowerCase()) ?? 0,
        href: `/human-jobs?role=${rid}`,
      });
    }
  }

  // Rank matching live projects on WhoIsMoth
  const focusCapSet = new Set(focusCapIds);
  const titleSet = new Set(professions.map((p) => p.title.toLowerCase()));
  const matchingProjects: MatchingProjectRow[] = openSeats
    .map((s) => {
      const label = s.role_label?.trim() || CORE[s.role]?.name || s.role;
      const seatSkills = (s.human_skills ?? '').split('\n').filter(Boolean);
      let score = 0;
      let reason = 'Open multi-role project on WhoIsMoth';
      if (titleSet.has(label.toLowerCase())) {
        score += 50;
        reason = `Direct role match: ${label}`;
      } else if (focusLens && s.role === focusLens) {
        score += 30;
        reason = `Matches ${CORE[focusLens].name} specialization`;
      }
      const overlap = seatSkills.filter((sk) => focusCapSet.has(sk));
      if (overlap.length) {
        score += overlap.length * 15;
        reason = `Shares ${overlap.length} required human capabilit${overlap.length === 1 ? 'y' : 'ies'}`;
      }
      return {
        score,
        row: {
          productId: s.product_id,
          slug: s.slug,
          projectName: s.name,
          tagline: s.tagline,
          category: s.category,
          seatId: s.seat_id,
          roleTitle: label,
          rewardCents: Number(s.reward_cents),
          humanSkills: seatSkills.map((cid) => idx.caps.get(cid)?.name ?? cid.replace(/-/g, ' ')).slice(0, 4),
          matchReason: reason,
          applyHref: `/p/${s.slug}/apply?seat=${s.seat_id}`,
          projectHref: `/p/${s.slug}`,
        },
      };
    })
    .sort((a, b) => b.score - a.score || b.row.rewardCents - a.row.rewardCents)
    .slice(0, 12)
    .map((x) => x.row);

  return {
    focusKind: kind,
    focusTitle,
    subtitle,
    professions,
    matchingProjects,
    relatedAlternatives,
  };
}
