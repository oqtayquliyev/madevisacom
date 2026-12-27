// Human Advantage data access. Seeds the taxonomy, roles, relationships, future professions and sources into the
// database on first use (versioned, idempotent, admin edits preserved), then serves every query from SQL.
// A small per-process index (capability names, families, role counts) is cached for 60 seconds.
import { getDb, nowIso, type Db } from '../db.ts';
import { ROLES as RESEARCH, type Role } from '../humanJobs.ts';
import { change, outlook as outlookSeries, slugOf } from '../roleMarket.ts';
import { lensFor, ROLES as CORE, type RoleKey } from '../roles.ts';
import { CAPABILITY_SEED, CAP_SEED_BY_ID } from './capabilitySeed.ts';
import { BASIS, FAMILIES, FAMILY_BY_ID, IMPORTANCE, type Basis, type FamilyCode, type Importance } from './families.ts';
import { FUTURE_SEED, type FutureProfile } from './futureSeed.ts';
import { attrsOf, classify, deriveRoleCaps, outlookOf, timelineOf, type Outlook, type RoleAttrs, type RoleClass, type Timeline } from './mapping.ts';
import { rank, toDevelop, type Candidate, type EnvKey, type MatchResult, type PrefKey } from './match.ts';
import { cleanSkillIds, LENS_CONTRIBUTION, LENS_SKILLS, MAX_SEAT_SKILLS, splitSkills } from './skills.ts';
import { SOURCES, SOURCE_REVIEWED } from './sources.ts';

export const SEED_VERSION = `2026-12-23.1:${CAPABILITY_SEED.length}:${RESEARCH.length}:${FUTURE_SEED.length}:${SOURCES.length}`;

// ---------- seeding ----------

async function insertMany(db: Db, table: string, cols: string[], rows: unknown[][], tail: string) {
  // SQLite allows 999 parameters per statement on older builds; Postgres allows 65,535. Fewer round trips matter on a remote database.
  const size = Math.max(1, Math.floor((db.kind === 'postgres' ? 20000 : 800) / cols.length));
  for (let i = 0; i < rows.length; i += size) {
    const chunk = rows.slice(i, i + size);
    const ph = chunk.map(() => `(${cols.map(() => '?').join(', ')})`).join(', ');
    await db.run(`INSERT INTO ${table} (${cols.join(', ')}) VALUES ${ph} ${tail}`, chunk.flat());
  }
}

const live = (r: Role) => r.type !== 'Reclassified';

async function seed(db: Db) {
  const now = nowIso();
  await insertMany(
    db,
    'hx_families',
    ['id', 'code', 'name', 'icon', 'color', 'position', 'summary', 'why', 'ai_assist', 'human_remains', 'updated_at'],
    FAMILIES.map((f, i) => [f.id, f.code, f.name, f.icon, f.color, i, f.summary, f.why, f.aiAssist, f.humanRemains, now]),
    'ON CONFLICT (id) DO NOTHING',
  );
  await insertMany(
    db,
    'hx_capabilities',
    [
      'id', 'num', 'aliases', 'name', 'family_id', 'basis', 'definition', 'industries', 'sections',
      'indicators', 'related_caps', 'ai_exposure', 'assessment_methods', 'development_methods', 'importance_tier',
      'search', 'updated_at',
    ],
    CAPABILITY_SEED.map((c) => [
      c.id, c.num, c.aliases.join(','), c.name, c.familyId, c.basis, c.definition, c.industries.join('\n'), c.sections.join('\n'),
      c.indicators.join('\n'), c.relatedCaps.join('\n'), c.aiExposure, c.assessmentMethods.join('\n'), c.developmentMethods.join('\n'), c.importanceTier,
      `${c.name} ${c.definition} ${c.indicators.join(' ')}`.toLowerCase(), now,
    ]),
    `ON CONFLICT (id) DO UPDATE SET num = excluded.num, aliases = excluded.aliases, name = excluded.name, family_id = excluded.family_id, basis = excluded.basis,
       definition = excluded.definition, industries = excluded.industries, sections = excluded.sections,
       indicators = excluded.indicators, related_caps = excluded.related_caps, ai_exposure = excluded.ai_exposure,
       assessment_methods = excluded.assessment_methods, development_methods = excluded.development_methods, importance_tier = excluded.importance_tier,
       search = excluded.search, updated_at = excluded.updated_at
     WHERE hx_capabilities.origin = 'seed'`,
  );
  await insertMany(
    db,
    'hx_sources',
    ['id', 'title', 'publisher', 'published', 'geography', 'evidence_type', 'url', 'note', 'reviewed_at', 'updated_at'],
    SOURCES.map((s) => [s.id, s.title, s.publisher, s.published, s.geography, s.type, s.url, s.note, SOURCE_REVIEWED, now]),
    'ON CONFLICT (id) DO NOTHING',
  );
  // Roles: derived fields follow the research record; status and classification overrides are admin-owned.
  const roles = RESEARCH.filter(live);
  const links = new Map(roles.map((r) => [r.id, deriveRoleCaps(r)]));
  const fam = (id: string) => CAP_SEED_BY_ID.get(id)?.family;
  await insertMany(
    db,
    'hx_roles',
    ['id', 'title', 'industry', 'industry_slug', 'grp', 'level', 'classification', 'timeline', 'outlook', 'exposure', 'task_automation', 'evidence', 'confidence', 'remote', 'freelance', 'changer', 'no_degree',
      'interpersonal', 'physical', 'accountability', 'creative', 'investigative', 'leadership', 'community', 'adaptive', 'growth_rank', 'search', 'updated_at'],
    roles.map((r) => {
      const a = attrsOf(links.get(r.id)!, fam);
      return [r.id, r.title, r.industry, slugOf(r.industry), r.group, r.level, classify(r), timelineOf(r), outlookOf(r), r.exposure,
        r.exposure === 'Very high' || r.outcome === 'Compressed' || r.outcome === 'Displaced' ? 1 : 0, r.employerEvidence, r.confidence,
        r.remote ? 1 : 0, r.freelance ? 1 : 0, r.changer ? 1 : 0, r.noDegree ? 1 : 0,
        a.interpersonal, a.physical, a.accountability, a.creative, a.investigative, a.leadership, a.community, a.adaptive,
        change(outlookSeries(r)), `${r.title} ${r.existing} ${r.industry} ${r.skills}`.toLowerCase(), now];
    }),
    `ON CONFLICT (id) DO UPDATE SET title = excluded.title, industry = excluded.industry, industry_slug = excluded.industry_slug, grp = excluded.grp, level = excluded.level,
       classification = excluded.classification, timeline = excluded.timeline, outlook = excluded.outlook, exposure = excluded.exposure, task_automation = excluded.task_automation,
       evidence = excluded.evidence, confidence = excluded.confidence, remote = excluded.remote, freelance = excluded.freelance, changer = excluded.changer, no_degree = excluded.no_degree,
       interpersonal = excluded.interpersonal, physical = excluded.physical, accountability = excluded.accountability, creative = excluded.creative, investigative = excluded.investigative,
       leadership = excluded.leadership, community = excluded.community, adaptive = excluded.adaptive, growth_rank = excluded.growth_rank, search = excluded.search, updated_at = excluded.updated_at`,
  );
  await db.run("DELETE FROM hx_role_caps WHERE source <> 'admin'");
  await insertMany(
    db,
    'hx_role_caps',
    ['role_id', 'capability_id', 'importance', 'weight', 'source', 'evidence', 'explanation', 'context', 'updated_at'],
    roles.flatMap((r) => links.get(r.id)!.map((l) => [r.id, l.capabilityId, l.importance, IMPORTANCE[l.importance].weight, l.source, l.evidence, l.explanation, r.industry, now])),
    'ON CONFLICT (role_id, capability_id) DO NOTHING',
  );
  await insertMany(
    db,
    'hx_future_roles',
    ['id', 'title', 'industry', 'theme', 'classification', 'horizon', 'confidence', 'profile', 'sources', 'reviewed_at', 'updated_at'],
    FUTURE_SEED.map((f) => [f.id, f.title, f.industry, f.theme, f.cls, f.horizon, f.confidence, JSON.stringify(f.profile), f.sources.join('\n'), SOURCE_REVIEWED, now]),
    'ON CONFLICT (id) DO NOTHING',
  );
  await insertMany(
    db,
    'hx_future_caps',
    ['future_id', 'capability_id', 'importance', 'weight'],
    FUTURE_SEED.flatMap((f) => f.caps.map((c) => [f.id, c.id, c.importance, IMPORTANCE[c.importance].weight])),
    'ON CONFLICT (future_id, capability_id) DO NOTHING',
  );
  await db.run('INSERT INTO hx_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value', ['seed', SEED_VERSION]);
}

const g = globalThis as unknown as { __hxReady?: Promise<void>; __hxIndex?: { at: number; data: Promise<HxIndex> } };

/** Seed now (used by scripts/seed-human.ts at deploy, by local SQLite, and by tests). Never waits forever on a lock. */
export async function seedHuman(): Promise<'seeded' | 'current'> {
  const db = await getDb();
  const v = await db.get<{ value: string }>("SELECT value FROM hx_meta WHERE key = 'seed'");
  if (v?.value === SEED_VERSION) return 'current';
  return db.tx(async (t) => {
    if (t.kind === 'postgres') {
      // Give up instead of hanging if another session holds the tables; only one seeder runs at a time.
      await t.run("SET LOCAL lock_timeout = '15s'");
      await t.run("SET LOCAL statement_timeout = '120s'");
      await t.run('SELECT pg_advisory_xact_lock(4207311)');
    }
    const again = await t.get<{ value: string }>("SELECT value FROM hx_meta WHERE key = 'seed'");
    if (again?.value === SEED_VERSION) return 'current' as const;
    await seed(t);
    return 'seeded' as const;
  });
}

/** Requests never fill the database on Postgres (that happens at deploy, scripts/seed-human.ts): a page must not wait
 *  on, or lock, thousands of rows. With an older seed version they serve the data that is there. Local SQLite and tests
 *  seed on first use. Set HX_SEED_ON_REQUEST=1 to allow it on Postgres. */
export function ensureHuman(): Promise<void> {
  if (!g.__hxReady) {
    g.__hxReady = (async () => {
      const db = await getDb();
      if (db.kind === 'postgres' && process.env.HX_SEED_ON_REQUEST !== '1') return;
      await seedHuman();
    })();
    g.__hxReady.catch(() => {
      g.__hxReady = undefined;
    });
  }
  return g.__hxReady;
}

// ---------- index ----------

export interface FamilyRow {
  id: string;
  code: FamilyCode;
  name: string;
  icon: string;
  color: string;
  summary: string;
  why: string;
  ai_assist: string;
  human_remains: string;
  count: number;
}
export interface CapRow {
  id: string;
  num: number;
  name: string;
  family_id: string;
  basis: Basis;
  definition: string;
  why_value: string;
  ai_assist: string;
  human_remains: string;
  industries: string;
  indicators: string;
  related_caps: string;
  ai_exposure: string;
  assessment_methods: string;
  development_methods: string;
  importance_tier: string;
  status: string;
  origin: string;
  roles: number; // number of published roles where it matters
  essential: number; // … of which essential
}
export interface HxIndex {
  families: FamilyRow[];
  caps: Map<string, CapRow>;
  list: CapRow[];
}

async function loadIndex(): Promise<HxIndex> {
  await ensureHuman();
  const db = await getDb();
  const fams = await db.all<Omit<FamilyRow, 'count'>>('SELECT id, code, name, icon, color, summary, why, ai_assist, human_remains FROM hx_families ORDER BY position, name');
  let caps: Omit<CapRow, 'roles' | 'essential'>[];
  try {
    caps = await db.all<Omit<CapRow, 'roles' | 'essential'>>(
      'SELECT id, num, name, family_id, basis, definition, why_value, ai_assist, human_remains, industries, indicators, related_caps, ai_exposure, assessment_methods, development_methods, importance_tier, status, origin FROM hx_capabilities ORDER BY num, name',
    );
  } catch {
    // Graceful fallback if the database schema is momentarily on 025_human_advantage.sql without 028 columns.
    const legacy = await db.all<Omit<CapRow, 'roles' | 'essential' | 'indicators' | 'related_caps' | 'ai_exposure' | 'assessment_methods' | 'development_methods' | 'importance_tier'>>(
      'SELECT id, num, name, family_id, basis, definition, why_value, ai_assist, human_remains, industries, status, origin FROM hx_capabilities ORDER BY num, name',
    );
    caps = legacy.map((c) => ({
      ...c,
      indicators: '',
      related_caps: '',
      ai_exposure: 'Low',
      assessment_methods: '',
      development_methods: '',
      importance_tier: 'essential',
    }));
  }
  const counts = await db.all<{ capability_id: string; n: number; e: number }>(
    `SELECT rc.capability_id, COUNT(*) AS n, SUM(CASE WHEN rc.importance = 'essential' THEN 1 ELSE 0 END) AS e
     FROM hx_role_caps rc JOIN hx_roles r ON r.id = rc.role_id WHERE r.status = 'published' GROUP BY rc.capability_id`,
  );
  const cm = new Map(counts.map((c) => [c.capability_id, c]));
  const list = caps.map((c) => {
    const seed = CAP_SEED_BY_ID.get(c.id);
    return {
      ...c,
      indicators: c.indicators || (seed ? seed.indicators.join('\n') : ''),
      related_caps: c.related_caps || (seed ? seed.relatedCaps.join('\n') : ''),
      ai_exposure: c.ai_exposure || seed?.aiExposure || 'Low',
      assessment_methods: c.assessment_methods || (seed ? seed.assessmentMethods.join('\n') : ''),
      development_methods: c.development_methods || (seed ? seed.developmentMethods.join('\n') : ''),
      importance_tier: c.importance_tier || seed?.importanceTier || 'essential',
      num: Number(c.num),
      roles: Number(cm.get(c.id)?.n ?? 0),
      essential: Number(cm.get(c.id)?.e ?? 0),
    };
  });
  const published = list.filter((c) => c.status === 'published');
  return {
    families: fams.map((f) => ({ ...f, count: published.filter((c) => c.family_id === f.id).length })),
    caps: new Map(list.map((c) => [c.id, c])),
    list: published,
  };
}

export function hxIndex(): Promise<HxIndex> {
  const now = Date.now();
  if (!g.__hxIndex || now - g.__hxIndex.at > 60_000) {
    const data = timed('capability index', loadIndex());
    g.__hxIndex = { at: now, data };
    data.then((d) => (lastIndex = d)).catch(() => (g.__hxIndex = undefined));
  }
  return g.__hxIndex.data;
}
let lastIndex: HxIndex | null = null;

export function invalidateHuman(reseed = false) {
  g.__hxIndex = undefined;
  memo.clear();
  if (reseed) g.__hxReady = undefined;
}

/** Synchronous name lookup for render paths that cannot await (falls back to the seed). */
export function capLabel(id: string): string {
  return lastIndex?.caps.get(id)?.name ?? CAP_SEED_BY_ID.get(id)?.name ?? id.replace(/-/g, ' ');
}
export function capFamilyOf(id: string): FamilyCode | undefined {
  const f = lastIndex?.caps.get(id)?.family_id;
  return (f ? FAMILY_BY_ID.get(f)?.code : undefined) ?? CAP_SEED_BY_ID.get(id)?.family;
}

// ---------- capabilities ----------

export interface CapCard {
  id: string;
  name: string;
  definition: string;
  family: string;
  familyName: string;
  color: string;
  icon: string;
  basis: Basis;
  basisLabel: string;
  roles: number;
  essential: number;
  industries: string[];
}

export function toCard(c: CapRow, idx: HxIndex): CapCard {
  const f = idx.families.find((x) => x.id === c.family_id);
  return {
    id: c.id,
    name: c.name,
    definition: c.definition,
    family: c.family_id,
    familyName: f?.name ?? '',
    color: f?.color ?? '#495057',
    icon: f?.icon ?? 'compass',
    basis: c.basis,
    basisLabel: BASIS[c.basis]?.short ?? '',
    roles: c.roles,
    essential: c.essential,
    industries: c.industries ? c.industries.split('\n').filter(Boolean) : [],
  };
}

export async function listCapabilities(o: { q?: string; family?: string; page?: number; size?: number; sort?: 'relevance' | 'roles' | 'name' } = {}) {
  const idx = await hxIndex();
  const db = await getDb();
  const where = ["status = 'published'"];
  const params: unknown[] = [];
  if (o.family) {
    where.push('family_id = ?');
    params.push(o.family);
  }
  const q = (o.q ?? '').trim().toLowerCase().slice(0, 60);
  if (q) {
    where.push('search LIKE ?');
    params.push(`%${q.replace(/[%_]/g, '')}%`);
  }
  const size = Math.min(60, Math.max(6, o.size ?? 24));
  const page = Math.max(1, o.page ?? 1);
  const total = Number((await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM hx_capabilities WHERE ${where.join(' AND ')}`, params))?.n ?? 0);
  // Ordering by role count happens in SQL through a correlated count so pagination stays server-side.
  const order =
    o.sort === 'name'
      ? 'c.name'
      : q
        ? "CASE WHEN LOWER(c.name) LIKE ? THEN 0 ELSE 1 END, n DESC, c.num"
        : 'n DESC, c.num';
  const rows = await db.all<{ id: string }>(
    `SELECT c.id, (SELECT COUNT(*) FROM hx_role_caps rc WHERE rc.capability_id = c.id) AS n FROM hx_capabilities c
     WHERE ${where.map((w) => `c.${w}`).join(' AND ')} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...params, ...(q && o.sort !== 'name' ? [`${q.replace(/[%_]/g, '')}%`] : []), size, (page - 1) * size],
  );
  return { total, page, size, items: rows.map((r) => idx.caps.get(r.id)).filter((c): c is CapRow => Boolean(c)).map((c) => toCard(c, idx)) };
}

export interface RoleBrief {
  id: number;
  title: string;
  industry: string;
  industry_slug: string;
  grp: string;
  level: string;
  classification: RoleClass;
  outlook: Outlook;
  exposure: string;
  evidence: string;
  confidence: string;
  remote: number;
  freelance: number;
  timeline: Timeline;
}
const ROLE_COLS = 'r.id, r.title, r.industry, r.industry_slug, r.grp, r.level, r.classification, r.outlook, r.exposure, r.evidence, r.confidence, r.remote, r.freelance, r.timeline';

export async function capabilityDetail(id: string) {
  const idx = await hxIndex();
  const c = idx.caps.get(id);
  if (!c || c.status === 'archived') return null;
  const db = await getDb();
  const roles = await db.all<RoleBrief & { importance: Importance; explanation: string }>(
    `SELECT ${ROLE_COLS}, rc.importance, rc.explanation FROM hx_role_caps rc JOIN hx_roles r ON r.id = rc.role_id
     WHERE rc.capability_id = ? AND r.status = 'published' ORDER BY rc.weight DESC, r.growth_rank DESC, r.title LIMIT 60`,
    [id],
  );
  const futures = await db.all<{ id: string; title: string; industry: string; classification: string; horizon: string; importance: Importance }>(
    `SELECT f.id, f.title, f.industry, f.classification, f.horizon, fc.importance FROM hx_future_caps fc JOIN hx_future_roles f ON f.id = fc.future_id
     WHERE fc.capability_id = ? AND f.status = 'published' ORDER BY fc.weight DESC, f.horizon`,
    [id],
  );
  // Related capabilities: those that most often appear in the same roles.
  const co = await db.all<{ id: string; n: number }>(
    `SELECT b.capability_id AS id, COUNT(*) AS n FROM hx_role_caps a JOIN hx_role_caps b ON b.role_id = a.role_id AND b.capability_id <> a.capability_id
     WHERE a.capability_id = ? GROUP BY b.capability_id ORDER BY n DESC LIMIT 12`,
    [id],
  );
  const seedRelated = (c.related_caps ? c.related_caps.split('\n').filter(Boolean) : [])
    .map((rid) => idx.caps.get(rid))
    .filter((x): x is CapRow => Boolean(x && x.status === 'published'));
  const coRelated = co.map((x) => idx.caps.get(x.id)).filter((x): x is CapRow => Boolean(x && x.status === 'published'));
  const seenRel = new Set<string>();
  const related = [...coRelated, ...seedRelated].filter((r) => (seenRel.has(r.id) ? false : (seenRel.add(r.id), true))).slice(0, 12);
  const sameFamily = idx.list.filter((x) => x.family_id === c.family_id && x.id !== c.id && !related.some((r) => r.id === x.id)).slice(0, 6);
  const fam = idx.families.find((f) => f.id === c.family_id)!;
  const industries = [...new Set([...(c.industries ? c.industries.split('\n') : []), ...roles.map((r) => r.industry)])].filter(Boolean).slice(0, 12);
  const indicators = c.indicators ? c.indicators.split('\n').filter(Boolean) : [];
  const assessmentMethods = c.assessment_methods ? c.assessment_methods.split('\n').filter(Boolean) : [];
  const developmentMethods = c.development_methods ? c.development_methods.split('\n').filter(Boolean) : [];
  const examples = roles
    .slice(0, 3)
    .map((r) => {
      const res = RESEARCH.find((x) => x.id === r.id);
      return res ? { role: r.title, id: r.id, text: res.daily } : null;
    })
    .filter((x): x is { role: string; id: number; text: string } => Boolean(x));
  return {
    cap: c,
    card: toCard(c, idx),
    family: fam,
    roles,
    futures,
    related,
    sameFamily,
    industries,
    indicators,
    assessmentMethods,
    developmentMethods,
    aiExposure: c.ai_exposure || 'Low',
    importanceTier: c.importance_tier || 'essential',
    examples,
    basis: BASIS[c.basis],
  };
}

// ---------- roles ----------

export async function roleCaps(roleId: number) {
  await ensureHuman();
  const db = await getDb();
  const idx = await hxIndex();
  const rows = await db.all<{ capability_id: string; importance: Importance; explanation: string; evidence: string; source: string }>(
    'SELECT capability_id, importance, explanation, evidence, source FROM hx_role_caps WHERE role_id = ? ORDER BY weight DESC, capability_id',
    [roleId],
  );
  return rows.map((r) => ({ ...r, cap: idx.caps.get(r.capability_id) })).filter((r) => r.cap && r.cap.status === 'published') as (typeof rows[number] & { cap: CapRow })[];
}

export async function roleBrief(roleId: number): Promise<(RoleBrief & { status: string }) | undefined> {
  await ensureHuman();
  const db = await getDb();
  return db.get(`SELECT ${ROLE_COLS}, r.status FROM hx_roles r WHERE r.id = ?`, [roleId]);
}

/** Roles that share the most weighted capabilities with this one. `otherGroups` = only different industry groups. */
export async function similarRoles(roleId: number, opts: { otherGroups?: boolean; limit?: number } = {}) {
  const db = await getDb();
  const rows = await db.all<RoleBrief & { shared: number; w: number }>(
    `SELECT ${ROLE_COLS}, COUNT(*) AS shared, SUM(a.weight + b.weight) AS w FROM hx_role_caps a
       JOIN hx_role_caps b ON b.capability_id = a.capability_id AND b.role_id <> a.role_id
       JOIN hx_roles r ON r.id = b.role_id
       JOIN hx_roles me ON me.id = a.role_id
     WHERE a.role_id = ? AND r.status = 'published' AND r.title <> me.title ${opts.otherGroups ? 'AND r.grp <> me.grp' : ''}
     GROUP BY ${ROLE_COLS} ORDER BY w DESC, r.growth_rank DESC LIMIT ?`,
    [roleId, (opts.limit ?? 6) * 3],
  );
  // One per title, and spread across industries for the alternative-careers view.
  const seen = new Set<string>();
  const inds = new Map<string, number>();
  const out: (RoleBrief & { shared: number })[] = [];
  for (const r of rows) {
    if (seen.has(r.title)) continue;
    if (opts.otherGroups && (inds.get(r.grp) ?? 0) >= 2) continue;
    seen.add(r.title);
    inds.set(r.grp, (inds.get(r.grp) ?? 0) + 1);
    out.push({ ...r, shared: Number(r.shared) });
    if (out.length >= (opts.limit ?? 6)) break;
  }
  if (!out.length) return [];
  const caps = await db.all<{ role_id: number; capability_id: string }>(
    `SELECT b.role_id, b.capability_id FROM hx_role_caps a JOIN hx_role_caps b ON b.capability_id = a.capability_id WHERE a.role_id = ? AND b.role_id IN (${out.map(() => '?').join(',')})`,
    [roleId, ...out.map((o) => o.id)],
  );
  return out.map((o) => ({ ...o, sharedCaps: caps.filter((c) => Number(c.role_id) === Number(o.id)).map((c) => c.capability_id) }));
}

export interface RoleFilters {
  q?: string;
  caps?: string[];
  capMode?: 'all' | 'any';
  importance?: Importance[];
  family?: string[];
  outlook?: Outlook[];
  ai?: string[]; // low, medium, high, automation, accountability, physical
  cls?: RoleClass[];
  timeline?: Timeline[];
  industry?: string[];
  level?: string[];
  remote?: boolean;
  freelance?: boolean;
  noDegree?: boolean;
  degree?: boolean;
  evidence?: string[];
  confidence?: string[];
  sort?: 'relevance' | 'growth' | 'title' | 'exposure' | 'evidence';
  page?: number;
  size?: number;
}

const inList = (col: string, vals: unknown[], params: unknown[]) => {
  params.push(...vals);
  return `${col} IN (${vals.map(() => '?').join(',')})`;
};

/** WHERE clause for the role market filters (shared by the list, the summary graphics and the CSV export). */
export function buildRoleWhere(f: RoleFilters): { where: string[]; params: unknown[]; caps: string[] } {
  const where = ["r.status = 'published'"];
  const params: unknown[] = [];
  const q = (f.q ?? '').trim().toLowerCase().slice(0, 60).replace(/[%_]/g, '');
  if (q) {
    where.push('r.search LIKE ?');
    params.push(`%${q}%`);
  }
  if (f.outlook?.length) where.push(inList('r.outlook', f.outlook, params));
  if (f.cls?.length) where.push(inList('COALESCE(r.classification_override, r.classification)', f.cls, params));
  if (f.timeline?.length) where.push(inList('r.timeline', f.timeline, params));
  if (f.industry?.length) where.push(inList('r.industry_slug', f.industry, params));
  if (f.level?.length) where.push(inList('r.level', f.level, params));
  if (f.evidence?.length) where.push(inList('r.evidence', f.evidence, params));
  if (f.confidence?.length) where.push(inList('r.confidence', f.confidence, params));
  if (f.remote) where.push('r.remote = 1');
  if (f.freelance) where.push('r.freelance = 1');
  if (f.noDegree && !f.degree) where.push('r.no_degree = 1');
  if (f.degree && !f.noDegree) where.push('r.no_degree = 0');
  if (f.ai?.length) {
    const ai: string[] = [];
    if (f.ai.includes('low')) ai.push("r.exposure = 'Low'");
    if (f.ai.includes('medium')) ai.push("r.exposure = 'Moderate'");
    if (f.ai.includes('high')) ai.push("r.exposure IN ('High', 'Very high')");
    const extra: string[] = [];
    if (f.ai.includes('automation')) extra.push('r.task_automation = 1');
    if (f.ai.includes('accountability')) extra.push('r.accountability >= 2');
    if (f.ai.includes('physical')) extra.push('r.physical >= 2');
    if (ai.length) where.push(`(${ai.join(' OR ')})`);
    where.push(...extra);
  }
  const imp = f.importance?.length ? f.importance : null;
  const impSql = imp ? ` AND rc.importance IN (${imp.map(() => '?').join(',')})` : '';
  const caps = (f.caps ?? []).slice(0, 12);
  if (caps.length) {
    if (f.capMode === 'any') {
      where.push(`EXISTS (SELECT 1 FROM hx_role_caps rc WHERE rc.role_id = r.id AND rc.capability_id IN (${caps.map(() => '?').join(',')})${impSql})`);
      params.push(...caps, ...(imp ?? []));
    } else
      for (const c of caps) {
        where.push(`EXISTS (SELECT 1 FROM hx_role_caps rc WHERE rc.role_id = r.id AND rc.capability_id = ?${impSql})`);
        params.push(c, ...(imp ?? []));
      }
  } else if (imp) {
    where.push(`EXISTS (SELECT 1 FROM hx_role_caps rc WHERE rc.role_id = r.id${impSql})`);
    params.push(...imp);
  }
  if (f.family?.length) {
    where.push(
      `EXISTS (SELECT 1 FROM hx_role_caps rc JOIN hx_capabilities c ON c.id = rc.capability_id WHERE rc.role_id = r.id AND ${inList('c.family_id', f.family, params)}${impSql})`,
    );
    if (imp) params.push(...imp);
  }
  return { where, params, caps };
}

export async function searchRoles(f: RoleFilters) {
  await ensureHuman();
  const db = await getDb();
  const { where, params, caps } = buildRoleWhere(f);
  const w = where.join(' AND ');
  const total = Number((await db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM hx_roles r WHERE ${w}`, params))?.n ?? 0);
  const size = Math.min(60, Math.max(6, f.size ?? 24));
  const page = Math.max(1, Math.min(f.page ?? 1, Math.max(1, Math.ceil(total / size))));
  const relevance = caps.length
    ? `(SELECT COALESCE(SUM(rc.weight), 0) FROM hx_role_caps rc WHERE rc.role_id = r.id AND rc.capability_id IN (${caps.map(() => '?').join(',')}))`
    : '0';
  const order =
    f.sort === 'title'
      ? 'r.title'
      : f.sort === 'exposure'
        ? "CASE r.exposure WHEN 'Low' THEN 0 WHEN 'Moderate' THEN 1 WHEN 'High' THEN 2 ELSE 3 END, r.growth_rank DESC"
        : f.sort === 'evidence'
          ? "CASE r.evidence WHEN 'Strong' THEN 0 WHEN 'Moderate' THEN 1 WHEN 'Weak' THEN 2 ELSE 3 END, r.growth_rank DESC"
          : f.sort === 'growth'
            ? 'r.growth_rank DESC, r.title'
            : 'rel DESC, r.growth_rank DESC, r.title';
  const rows = await db.all<RoleBrief & { rel: number; classification_override: string | null }>(
    `SELECT ${ROLE_COLS}, r.classification_override, ${relevance} AS rel FROM hx_roles r WHERE ${w} ORDER BY ${order} LIMIT ? OFFSET ?`,
    [...(caps.length ? caps : []), ...params, size, (page - 1) * size],
  );
  const idx = await hxIndex();
  const ids = rows.map((r) => r.id);
  const capRows = ids.length
    ? await db.all<{ role_id: number; capability_id: string; importance: Importance }>(
        `SELECT role_id, capability_id, importance FROM hx_role_caps WHERE role_id IN (${ids.map(() => '?').join(',')}) ORDER BY weight DESC, capability_id`,
        ids,
      )
    : [];
  const items = rows.map((r) => ({
    ...r,
    classification: (r.classification_override as RoleClass | null) ?? r.classification,
    caps: capRows
      .filter((c) => Number(c.role_id) === Number(r.id) && idx.caps.get(c.capability_id)?.status === 'published')
      .map((c) => ({ id: c.capability_id, name: idx.caps.get(c.capability_id)!.name, importance: c.importance, picked: caps.includes(c.capability_id) })),
  }));
  return { total, page, size, items };
}

export async function industryList() {
  await ensureHuman();
  const db = await getDb();
  return db.all<{ industry: string; industry_slug: string; grp: string; n: number }>(
    "SELECT industry, industry_slug, grp, COUNT(*) AS n FROM hx_roles WHERE status = 'published' GROUP BY industry, industry_slug, grp ORDER BY grp, industry",
  );
}

/** Industry comparison: averages of the capability-derived role attributes (0–3) and outlook shares. */
export async function industryComparison() {
  await ensureHuman();
  const db = await getDb();
  const rows = await db.all<{ industry: string; industry_slug: string; grp: string; n: number; acc: number; inter: number; phys: number; high_expo: number; growing: number; shrinking: number }>(
    `SELECT industry, industry_slug, grp, COUNT(*) AS n, AVG(accountability) AS acc, AVG(interpersonal) AS inter, AVG(physical) AS phys,
       SUM(CASE WHEN exposure IN ('High', 'Very high') THEN 1 ELSE 0 END) AS high_expo,
       SUM(CASE WHEN outlook IN ('growing', 'specialized') THEN 1 ELSE 0 END) AS growing,
       SUM(CASE WHEN outlook IN ('shrinking', 'displaced') THEN 1 ELSE 0 END) AS shrinking
     FROM hx_roles WHERE status = 'published' GROUP BY industry, industry_slug, grp ORDER BY grp, industry`,
  );
  return rows.map((r) => ({ ...r, n: Number(r.n), acc: Number(r.acc), inter: Number(r.inter), phys: Number(r.phys), high_expo: Number(r.high_expo), growing: Number(r.growing), shrinking: Number(r.shrinking) }));
}

// ---------- matching ----------

export interface MatchOptions {
  caps: string[];
  env?: EnvKey[];
  prefs?: PrefKey[];
  industry?: string; // industry slug
  limit?: number;
}

export async function matchRoles(o: MatchOptions) {
  const idx = await hxIndex();
  const caps = [...new Set(o.caps)].filter((c) => idx.caps.get(c)?.status === 'published').slice(0, 15);
  if (!caps.length) return { caps, results: [] as RoleMatch[], futures: [] as FutureMatch[], develop: [] as { capabilityId: string; name: string }[], unexpected: [] as RoleMatch[] };
  const db = await getDb();
  const fam = (id: string) => {
    const f = idx.caps.get(id)?.family_id;
    return f ? FAMILY_BY_ID.get(f)?.code : undefined;
  };
  const famIds = [...new Set(caps.map((c) => idx.caps.get(c)!.family_id))];
  const links = await db.all<{ role_id: number; capability_id: string; importance: Importance; explanation: string }>(
    `SELECT rc.role_id, rc.capability_id, rc.importance, rc.explanation FROM hx_role_caps rc JOIN hx_roles r ON r.id = rc.role_id
     WHERE r.status = 'published' AND rc.capability_id IN (${caps.map(() => '?').join(',')})${o.industry ? ' AND r.industry_slug = ?' : ''}`,
    [...caps, ...(o.industry ? [o.industry] : [])],
  );
  const roleIds = [...new Set(links.map((l) => Number(l.role_id)))];
  if (!roleIds.length) return { caps, results: [], futures: await matchFutures(caps, fam), develop: [], unexpected: [] };
  const ph = roleIds.map(() => '?').join(',');
  const roles = await db.all<RoleBrief & RoleAttrs & { changer: number; essential_total: number }>(
    `SELECT ${ROLE_COLS}, r.interpersonal, r.physical, r.accountability, r.creative, r.investigative, r.leadership, r.community, r.adaptive, r.changer,
       (SELECT COALESCE(SUM(x.weight), 0) FROM hx_role_caps x WHERE x.role_id = r.id AND x.importance = 'essential') AS essential_total
     FROM hx_roles r WHERE r.id IN (${ph})`,
    roleIds,
  );
  const famRows = await db.all<{ role_id: number; family_id: string; w: number }>(
    `SELECT rc.role_id, c.family_id, MAX(rc.weight) AS w FROM hx_role_caps rc JOIN hx_capabilities c ON c.id = rc.capability_id
     WHERE rc.role_id IN (${ph}) AND c.family_id IN (${famIds.map(() => '?').join(',')}) GROUP BY rc.role_id, c.family_id`,
    [...roleIds, ...famIds],
  );
  const cands: Candidate[] = roles.map((r) => {
    const familyMax: Candidate['familyMax'] = {};
    for (const f of famRows.filter((x) => Number(x.role_id) === Number(r.id))) {
      const code = FAMILY_BY_ID.get(f.family_id)?.code;
      if (code) familyMax[code] = Number(f.w);
    }
    return {
      id: Number(r.id),
      grp: r.grp,
      level: r.level,
      outlook: r.outlook,
      exposure: r.exposure,
      evidence: r.evidence,
      remote: Boolean(Number(r.remote)),
      freelance: Boolean(Number(r.freelance)),
      changer: Boolean(Number(r.changer)),
      interpersonal: Number(r.interpersonal),
      physical: Number(r.physical),
      accountability: Number(r.accountability),
      creative: Number(r.creative),
      investigative: Number(r.investigative),
      leadership: Number(r.leadership),
      community: Number(r.community),
      adaptive: Number(r.adaptive),
      links: links.filter((l) => Number(l.role_id) === Number(r.id)).map((l) => ({ capabilityId: l.capability_id, importance: l.importance, explanation: l.explanation })),
      familyMax,
      essentialTotal: Number(r.essential_total),
    };
  });
  const ranked = rank(cands, { caps, family: fam, env: o.env, prefs: o.prefs });
  // One result per title (the same title appears in several industries): keep the best, list the others.
  const byId = new Map(roles.map((r) => [Number(r.id), r]));
  const seen = new Map<string, RoleMatch>();
  const results: RoleMatch[] = [];
  for (const m of ranked) {
    const r = byId.get(Number(m.id))!;
    const prev = seen.get(r.title);
    if (prev) {
      if (!prev.alsoIn.includes(r.industry)) prev.alsoIn.push(r.industry);
      continue;
    }
    const res = RESEARCH.find((x) => x.id === Number(r.id));
    const rm: RoleMatch = { ...m, role: r, owns: res?.human ?? '', alsoIn: [] };
    seen.set(r.title, rm);
    results.push(rm);
  }
  const limit = o.limit ?? 30;
  const top = results.slice(0, limit);
  // Unexpected fits: the best match from each industry group not represented in the top five.
  const topGroups = new Set(top.slice(0, 3).map((r) => r.role.grp));
  const unexpected: RoleMatch[] = [];
  for (const r of results) {
    if (topGroups.has(r.role.grp) || unexpected.some((u) => u.role.grp === r.role.grp) || r.direct.length < Math.min(2, caps.length)) continue;
    unexpected.push(r);
    if (unexpected.length >= 4) break;
  }
  const topIds = top.slice(0, 10).map((r) => Number(r.id));
  const all = topIds.length
    ? await db.all<{ role_id: number; capability_id: string; importance: Importance }>(`SELECT role_id, capability_id, importance FROM hx_role_caps WHERE role_id IN (${topIds.map(() => '?').join(',')})`, topIds)
    : [];
  const develop = toDevelop(topIds.map((id) => ({ links: all.filter((a) => Number(a.role_id) === id).map((a) => ({ capabilityId: a.capability_id, importance: a.importance })) })), caps, 6, (id) => !idx.caps.get(id)?.industries)
    .filter((d) => idx.caps.get(d.capabilityId)?.status === 'published')
    .map((d) => ({ capabilityId: d.capabilityId, name: idx.caps.get(d.capabilityId)!.name }));
  return { caps, results: top, total: results.length, futures: await matchFutures(caps, fam), develop, unexpected };
}

export type RoleMatch = MatchResult & { role: RoleBrief; owns: string; alsoIn: string[] };
export type FutureMatch = MatchResult & { future: { id: string; title: string; industry: string; classification: string; horizon: string; confidence: string } };

async function matchFutures(caps: string[], fam: (id: string) => FamilyCode | undefined): Promise<FutureMatch[]> {
  const db = await getDb();
  const rows = await db.all<{ future_id: string; capability_id: string; importance: Importance; title: string; industry: string; classification: string; horizon: string; confidence: string }>(
    `SELECT fc.future_id, fc.capability_id, fc.importance, f.title, f.industry, f.classification, f.horizon, f.confidence FROM hx_future_caps fc JOIN hx_future_roles f ON f.id = fc.future_id WHERE f.status = 'published'`,
  );
  const byF = new Map<string, typeof rows>();
  for (const r of rows) byF.set(r.future_id, [...(byF.get(r.future_id) ?? []), r]);
  const cands: Candidate[] = [...byF.entries()].map(([id, ls]) => {
    const familyMax: Candidate['familyMax'] = {};
    for (const l of ls) {
      const f = fam(l.capability_id);
      if (f) familyMax[f] = Math.max(familyMax[f] ?? 0, IMPORTANCE[l.importance].weight);
    }
    return {
      id, grp: '', level: '', outlook: null, exposure: null, evidence: null, remote: false, freelance: false, changer: false,
      interpersonal: 0, physical: 0, accountability: 0, creative: 0, investigative: 0, leadership: 0, community: 0, adaptive: 0,
      links: ls.filter((l) => caps.includes(l.capability_id)).map((l) => ({ capabilityId: l.capability_id, importance: l.importance, explanation: '' })),
      familyMax,
      essentialTotal: ls.filter((l) => l.importance === 'essential').length * 3,
    };
  });
  return rank(cands, { caps, family: fam })
    .slice(0, 6)
    .map((m) => {
      const f = byF.get(String(m.id))![0];
      return { ...m, future: { id: f.future_id, title: f.title, industry: f.industry, classification: f.classification, horizon: f.horizon, confidence: f.confidence } };
    });
}

// ---------- future professions ----------

export interface FutureRow {
  id: string;
  title: string;
  industry: string;
  theme: string;
  classification: string;
  horizon: string;
  confidence: string;
  profile: FutureProfile;
  sources: string[];
  status: string;
  reviewed_at: string;
}

export async function listFutures(o: { includeDrafts?: boolean } = {}): Promise<(FutureRow & { caps: { id: string; name: string; importance: Importance }[] })[]> {
  await ensureHuman();
  const db = await getDb();
  const idx = await hxIndex();
  const rows = await db.all<Omit<FutureRow, 'profile' | 'sources'> & { profile: string; sources: string }>(
    `SELECT id, title, industry, theme, classification, horizon, confidence, profile, sources, status, reviewed_at FROM hx_future_roles ${o.includeDrafts ? "WHERE status <> 'archived'" : "WHERE status = 'published'"} ORDER BY horizon, title`,
  );
  const caps = await db.all<{ future_id: string; capability_id: string; importance: Importance }>('SELECT future_id, capability_id, importance FROM hx_future_caps ORDER BY weight DESC');
  return rows.map((r) => ({
    ...r,
    profile: safeJson(r.profile),
    sources: splitSkills(r.sources),
    caps: caps.filter((c) => c.future_id === r.id && idx.caps.get(c.capability_id)).map((c) => ({ id: c.capability_id, name: idx.caps.get(c.capability_id)!.name, importance: c.importance })),
  }));
}

function safeJson(s: string): FutureProfile {
  try {
    return JSON.parse(s) as FutureProfile;
  } catch {
    return {} as FutureProfile;
  }
}

export async function getFuture(id: string) {
  const all = await listFutures({ includeDrafts: true });
  const f = all.find((x) => x.id === id);
  if (!f) return null;
  return { ...f, sourceRows: await getSources(f.sources) };
}

export async function getSources(ids: string[]) {
  if (!ids.length) return [];
  await ensureHuman();
  const db = await getDb();
  const rows = await db.all<{ id: string; title: string; publisher: string; published: string; geography: string; evidence_type: string; url: string; note: string; confidence: string; reviewed_at: string }>(
    `SELECT id, title, publisher, published, geography, evidence_type, url, note, confidence, reviewed_at FROM hx_sources WHERE id IN (${ids.map(() => '?').join(',')})`,
    ids,
  );
  return ids.map((i) => rows.find((r) => r.id === i)).filter((r): r is (typeof rows)[number] => Boolean(r));
}

export async function allSources() {
  await ensureHuman();
  const db = await getDb();
  return db.all<{ id: string; title: string; publisher: string; published: string; geography: string; evidence_type: string; url: string; note: string; confidence: string; reviewed_at: string }>(
    'SELECT id, title, publisher, published, geography, evidence_type, url, note, confidence, reviewed_at FROM hx_sources ORDER BY title',
  );
}

// ---------- human skills on seats and profiles ----------

/** Suggested human skills for a role title: role-market mapping first, then the core role's defaults. */
export async function suggestSkills(title: string): Promise<{ auto: string[]; suggested: string[]; owns: string; checks: string; source: 'market' | 'lens'; lens: RoleKey }> {
  const idx = await hxIndex();
  const t = title.replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 80);
  const lens = (Object.keys(CORE) as RoleKey[]).find((k) => CORE[k].name.toLowerCase() === t) ?? lensFor(title);
  const db = await getDb();
  let role = t ? await db.get<{ id: number }>("SELECT id FROM hx_roles WHERE LOWER(title) = ? AND status = 'published' ORDER BY remote DESC, evidence = 'Strong' DESC LIMIT 1", [t]) : undefined;
  if (!role && t.length >= 4) role = await db.get<{ id: number }>("SELECT id FROM hx_roles WHERE LOWER(title) LIKE ? AND status = 'published' ORDER BY remote DESC, LENGTH(title) LIMIT 1", [`%${t.replace(/[%_]/g, '')}%`]);
  const ok = (id: string) => idx.caps.get(id)?.status === 'published';
  if (role) {
    const links = (await db.all<{ capability_id: string; importance: Importance }>('SELECT capability_id, importance FROM hx_role_caps WHERE role_id = ? ORDER BY weight DESC, capability_id', [role.id])).filter((l) => ok(l.capability_id));
    const res = RESEARCH.find((x) => x.id === Number(role!.id));
    const auto = links.filter((l) => l.importance === 'essential').slice(0, 3).map((l) => l.capability_id);
    const fill = links.filter((l) => !auto.includes(l.capability_id)).map((l) => l.capability_id);
    while (auto.length < 2 && fill.length) auto.push(fill.shift()!);
    return { auto, suggested: [...fill, ...LENS_SKILLS[lens].filter((x) => !auto.includes(x) && !fill.includes(x))].filter(ok).slice(0, 8), owns: res?.human ?? '', checks: res?.verify ?? '', source: 'market', lens };
  }
  const d = LENS_SKILLS[lens].filter(ok);
  return { auto: d.slice(0, 2), suggested: d.slice(2), owns: LENS_CONTRIBUTION[lens].owns, checks: LENS_CONTRIBUTION[lens].reviews, source: 'lens', lens };
}

/** Keep only published capability ids. */
export async function validSkills(raw: unknown, max = MAX_SEAT_SKILLS): Promise<string[]> {
  const ids = cleanSkillIds(raw, max);
  const idx = await within(hxIndex(), 4000);
  // Database not ready or slow: validate against the built-in taxonomy instead of making the person wait.
  return idx ? ids.filter((id) => idx.caps.get(id)?.status === 'published') : ids.filter((id) => CAP_SEED_BY_ID.has(id));
}

/** Resolve within `ms`, or give null (and keep the work running in the background). Errors also give null. */
export function within<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([p.catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

/** Human skills for a role title without touching the database (seed + lens defaults). Used for demo cards. */
export function defaultSkillsSync(title: string): string[] {
  const t = title.toLowerCase();
  const r = RESEARCH.find((x) => live(x) && x.title.toLowerCase() === t);
  if (r) {
    const l = deriveRoleCaps(r);
    return [...l.filter((x) => x.importance === 'essential'), ...l.filter((x) => x.importance === 'valuable')].slice(0, 3).map((x) => x.capabilityId);
  }
  const lens = (Object.keys(CORE) as RoleKey[]).find((k) => CORE[k].name.toLowerCase() === t) ?? lensFor(title);
  return LENS_SKILLS[lens].slice(0, 3);
}

export function skillNames(ids: string[]): string[] {
  return ids.map(capLabel);
}

// ---------- saved profiles ----------

export async function getProfile(userId: string) {
  await ensureHuman();
  const db = await getDb();
  const r = await db.get<{ caps: string; env: string; prefs: string; filters: string; updated_at: string }>('SELECT caps, env, prefs, filters, updated_at FROM hx_profiles WHERE user_id = ?', [userId]);
  return r ? { caps: splitSkills(r.caps), env: splitSkills(r.env), prefs: splitSkills(r.prefs), filters: r.filters, updatedAt: r.updated_at } : null;
}

export async function saveProfile(userId: string, p: { caps?: string[]; env?: string[]; prefs?: string[]; filters?: string }) {
  await ensureHuman();
  const db = await getDb();
  const cur = await getProfile(userId);
  const caps = p.caps ? await validSkills(p.caps, 15) : (cur?.caps ?? []);
  const env = (p.env ?? cur?.env ?? []).filter((x) => /^[a-z]{3,20}$/.test(x)).slice(0, 10);
  const prefs = (p.prefs ?? cur?.prefs ?? []).filter((x) => /^[a-z]{3,20}$/.test(x)).slice(0, 12);
  const filters = (p.filters ?? cur?.filters ?? '').slice(0, 1500);
  await db.run(
    `INSERT INTO hx_profiles (user_id, caps, env, prefs, filters, updated_at) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET caps = excluded.caps, env = excluded.env, prefs = excluded.prefs, filters = excluded.filters, updated_at = excluded.updated_at`,
    [userId, caps.join('\n'), env.join('\n'), prefs.join('\n'), filters, nowIso()],
  );
  return { caps, env, prefs, filters };
}

// ---------- admin ----------

export async function adminCounts() {
  await ensureHuman();
  const db = await getDb();
  const one = async (sql: string) => Number((await db.get<{ n: number }>(sql))?.n ?? 0);
  return {
    capabilities: await one('SELECT COUNT(*) AS n FROM hx_capabilities'),
    drafts: await one("SELECT COUNT(*) AS n FROM hx_capabilities WHERE status <> 'published'"),
    roles: await one('SELECT COUNT(*) AS n FROM hx_roles'),
    links: await one('SELECT COUNT(*) AS n FROM hx_role_caps'),
    curated: await one("SELECT COUNT(*) AS n FROM hx_role_caps WHERE source = 'admin'"),
    futures: await one('SELECT COUNT(*) AS n FROM hx_future_roles'),
    sources: await one('SELECT COUNT(*) AS n FROM hx_sources'),
    unmapped: await one('SELECT COUNT(*) AS n FROM hx_capabilities c WHERE NOT EXISTS (SELECT 1 FROM hx_role_caps rc WHERE rc.capability_id = c.id)'),
  };
}

export async function recomputeRoleAttrs(db: Db, roleId: number) {
  const links = await db.all<{ capability_id: string; importance: Importance; family_id: string }>(
    'SELECT rc.capability_id, rc.importance, c.family_id FROM hx_role_caps rc JOIN hx_capabilities c ON c.id = rc.capability_id WHERE rc.role_id = ?',
    [roleId],
  );
  const fm = new Map(links.map((l) => [l.capability_id, FAMILY_BY_ID.get(l.family_id)?.code]));
  const a = attrsOf(links.map((l) => ({ capabilityId: l.capability_id, importance: l.importance })), (id) => fm.get(id));
  await db.run('UPDATE hx_roles SET interpersonal = ?, physical = ?, accountability = ?, creative = ?, investigative = ?, leadership = ?, community = ?, adaptive = ?, updated_at = ? WHERE id = ?', [
    a.interpersonal, a.physical, a.accountability, a.creative, a.investigative, a.leadership, a.community, a.adaptive, nowIso(), roleId,
  ]);
}

/** Top capabilities in an industry, by total weight across its roles. */
export async function industryCaps(slug: string, limit = 12) {
  await ensureHuman();
  const db = await getDb();
  const idx = await hxIndex();
  const rows = await db.all<{ capability_id: string; w: number; n: number }>(
    `SELECT rc.capability_id, SUM(rc.weight) AS w, COUNT(*) AS n FROM hx_role_caps rc JOIN hx_roles r ON r.id = rc.role_id
     WHERE r.industry_slug = ? AND r.status = 'published' GROUP BY rc.capability_id ORDER BY w DESC, rc.capability_id LIMIT ?`,
    [slug, limit],
  );
  return rows.map((r) => ({ id: r.capability_id, name: idx.caps.get(r.capability_id)?.name ?? r.capability_id, roles: Number(r.n) })).filter((r) => idx.caps.get(r.id)?.status === 'published');
}

/** Capability chips for many roles at once (role cards). */
export async function capsForRoles(ids: number[], perRole = 4): Promise<Map<number, { id: string; name: string; importance: Importance }[]>> {
  const out = new Map<number, { id: string; name: string; importance: Importance }[]>();
  if (!ids.length) return out;
  await ensureHuman();
  const db = await getDb();
  const idx = await hxIndex();
  const rows = await db.all<{ role_id: number; capability_id: string; importance: Importance }>(
    `SELECT role_id, capability_id, importance FROM hx_role_caps WHERE role_id IN (${ids.map(() => '?').join(',')}) ORDER BY weight DESC, capability_id`,
    ids,
  );
  for (const r of rows) {
    const c = idx.caps.get(r.capability_id);
    if (!c || c.status !== 'published') continue;
    const list = out.get(Number(r.role_id)) ?? [];
    if (list.length < perRole) list.push({ id: c.id, name: c.name, importance: r.importance });
    out.set(Number(r.role_id), list);
  }
  return out;
}

/** Chips for a seat or role: the stored picks, or the role's default human skills. */
export function skillChipsFor(title: string, stored?: string | string[] | null): { id: string; name: string }[] {
  const ids = Array.isArray(stored) ? stored : splitSkills(stored);
  return (ids.length ? ids : defaultSkillsSync(title)).map((id) => ({ id, name: capLabel(id) }));
}

/** What a professional in this role typically owns (from the role research), or the core role's contribution. */
export function roleOwnsSync(title: string): string {
  const t = title.toLowerCase();
  const r = RESEARCH.find((x) => live(x) && x.title.toLowerCase() === t);
  if (r) return r.human;
  const lens = (Object.keys(CORE) as RoleKey[]).find((k) => CORE[k].name.toLowerCase() === t) ?? lensFor(title);
  return LENS_CONTRIBUTION[lens].owns;
}

/** Suggested human skills for a professional, from the roles they work as. */
export async function suggestForSpecs(specs: string[], have: string[] = [], limit = 10): Promise<{ id: string; name: string }[]> {
  if (!(await within(hxIndex(), 4000))) return [];
  const out: string[] = [];
  for (const t of specs.slice(0, 6)) {
    const s = await suggestSkills(t);
    for (const id of [...s.auto, ...s.suggested.slice(0, 3)]) if (!out.includes(id) && !have.includes(id)) out.push(id);
  }
  return out.slice(0, limit).map((id) => ({ id, name: capLabel(id) }));
}

/** Small per-process cache for results that only change when the data changes (cleared by admin edits). */
const memo = new Map<string, { at: number; v: Promise<unknown> }>();
export function cached<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < ttlMs) return hit.v as Promise<T>;
  const v = fn();
  memo.set(key, { at: Date.now(), v });
  v.catch(() => memo.delete(key));
  return v;
}

// ---------- fast paths that never wait on the database ----------

const fam0 = (id: string) => CAP_SEED_BY_ID.get(id)?.family;
let seedCands: { cands: Candidate[]; byId: Map<number, Role> } | null = null;
function seedCandidates() {
  if (seedCands) return seedCands;
  const roles = RESEARCH.filter(live);
  const byId = new Map(roles.map((r) => [r.id, r]));
  const cands: Candidate[] = roles.map((r) => {
    const links = deriveRoleCaps(r);
    const a = attrsOf(links, fam0);
    const familyMax: Candidate['familyMax'] = {};
    for (const l of links) {
      const f = fam0(l.capabilityId);
      if (f) familyMax[f] = Math.max(familyMax[f] ?? 0, IMPORTANCE[l.importance].weight);
    }
    return {
      id: r.id, grp: r.group, level: r.level, outlook: outlookOf(r), exposure: r.exposure, evidence: r.employerEvidence,
      remote: r.remote, freelance: r.freelance, changer: r.changer, ...a,
      links: links.map((l) => ({ capabilityId: l.capabilityId, importance: l.importance, explanation: l.explanation })),
      familyMax,
      essentialTotal: links.filter((l) => l.importance === 'essential').reduce((s, l) => s + IMPORTANCE[l.importance].weight, 0),
    };
  });
  seedCands = { cands, byId };
  return seedCands;
}

/** Top role titles for a capability combination, computed in memory from the research data (no database). */
export function seedMatchTitles(caps: string[], limit = 3): string[] {
  const { cands, byId } = seedCandidates();
  const sel = new Set(caps);
  const ranked = rank(cands.map((c) => ({ ...c, links: c.links.filter((l) => sel.has(l.capabilityId)) })), { caps, family: fam0 });
  const out: string[] = [];
  for (const m of ranked) {
    const t = byId.get(Number(m.id))!.title;
    if (!out.includes(t)) out.push(t);
    if (out.length >= limit) break;
  }
  return out;
}

/** Log Human Advantage queries that are slow, so Vercel runtime logs show where time goes. */
export async function timed<T>(label: string, p: Promise<T>): Promise<T> {
  const t = Date.now();
  try {
    return await p;
  } finally {
    const ms = Date.now() - t;
    if (ms > 1500) console.warn(`[human] ${label} took ${ms} ms`);
  }
}

/** Run page data with a time budget: the result, or null when the database is too slow (the page shows a retry). */
export async function budget<T>(label: string, p: Promise<T>, ms = 8000): Promise<T | null> {
  const r = await within(timed(label, p), ms);
  if (r === null) console.error(`[human] ${label} did not finish within ${ms} ms`);
  return r;
}

// ---------- role market summary (the "roots" graphic and trend charts) ----------

const EXPO_ORDER = ['Low', 'Moderate', 'High', 'Very high'] as const;
let _byId: Map<number, Role> | null = null;
const researchById = () => (_byId ??= new Map(RESEARCH.map((r) => [r.id, r])));

export interface MarketFacets {
  total: number;
  growing: number;
  exposure: { level: string; n: number; growing: number }[];
  outlook: Record<string, number>;
  industries: { slug: string; name: string; n: number; growing: number }[];
  industryCount: number;
  caps: { id: string; name: string; n: number; essential: number }[];
  capCount: number;
  futures: { id: string; title: string; horizon: string; cls: string; n: number }[];
  trend: { label: string; values: number[] }[]; // outlook index 2026–2030 (2026 = 100)
}

/** Summary of the roles matching the current filters. Four indexed queries; trends are computed in memory. */
export async function marketFacets(f: RoleFilters): Promise<MarketFacets> {
  const db = await getDb();
  const idx = await hxIndex();
  const { where, params } = buildRoleWhere(f);
  const w = where.join(' AND ');
  const [rows, inds, caps] = await Promise.all([
    db.all<{ id: number; outlook: string; exposure: string; industry: string; industry_slug: string }>(`SELECT r.id, r.outlook, r.exposure, r.industry, r.industry_slug FROM hx_roles r WHERE ${w}`, params),
    db.all<{ industry: string; industry_slug: string; n: number; g: number }>(
      `SELECT r.industry, r.industry_slug, COUNT(*) AS n, SUM(CASE WHEN r.outlook IN ('growing', 'specialized') THEN 1 ELSE 0 END) AS g FROM hx_roles r WHERE ${w} GROUP BY r.industry, r.industry_slug ORDER BY n DESC, r.industry LIMIT 16`,
      params,
    ),
    db.all<{ capability_id: string; n: number; e: number }>(
      `SELECT rc.capability_id, COUNT(*) AS n, SUM(CASE WHEN rc.importance = 'essential' THEN 1 ELSE 0 END) AS e FROM hx_role_caps rc JOIN hx_roles r ON r.id = rc.role_id WHERE ${w} GROUP BY rc.capability_id ORDER BY e DESC, n DESC, rc.capability_id LIMIT 200`,
      params,
    ),
  ]);
  const up = (o: string) => o === 'growing' || o === 'specialized';
  const outlook: Record<string, number> = {};
  for (const r of rows) outlook[r.outlook] = (outlook[r.outlook] ?? 0) + 1;
  const exposure = EXPO_ORDER.map((level) => {
    const xs = rows.filter((r) => r.exposure === level);
    return { level, n: xs.length, growing: xs.filter((r) => up(r.outlook)).length };
  });
  const capList = caps.filter((c) => idx.caps.get(c.capability_id)?.status === 'published').map((c) => ({ id: c.capability_id, name: idx.caps.get(c.capability_id)!.name, n: Number(c.n), essential: Number(c.e) }));
  // Future professions that rely on the capabilities most common in this view.
  const top = new Set(capList.slice(0, 40).map((c) => c.id));
  const futures = ((await within(listFutures(), 3000)) ?? [])
    .map((fu) => ({ id: fu.id, title: fu.title, horizon: fu.horizon, cls: fu.classification, n: fu.caps.filter((c) => top.has(c.id)).length }))
    .filter((fu) => fu.n > 0)
    .sort((a, b) => b.n - a.n || a.horizon.localeCompare(b.horizon))
    .slice(0, 16);
  // Trends: the outlook index of the strongest role here, the average of this view, and the whole market.
  const byId = researchById();
  const series = (ids: number[]) => {
    const rs = ids.map((id) => byId.get(id)).filter((x): x is Role => Boolean(x));
    if (!rs.length) return [100, 100, 100, 100, 100];
    const ss = rs.map((r) => outlookSeries(r));
    return ss[0].map((_, i) => Math.round(ss.reduce((a, x) => a + x[i], 0) / ss.length));
  };
  const ids = rows.map((r) => Number(r.id));
  const growth = (id: number) => change(outlookSeries(byId.get(id)!));
  const best = ids.reduce<number | undefined>((m, id) => (m === undefined || growth(id) > growth(m) ? id : m), undefined);
  const allIds = RESEARCH.filter(live).map((r) => r.id);
  const trend = [
    ...(best ? [{ label: byId.get(best)!.title, values: series([best]) }] : []),
    { label: 'This view', values: series(ids) },
    { label: 'All roles', values: series(allIds) },
  ];
  return {
    total: rows.length,
    growing: rows.filter((r) => up(r.outlook)).length,
    exposure,
    outlook,
    industries: inds.map((i) => ({ slug: i.industry_slug, name: i.industry, n: Number(i.n), growing: Number(i.g) })),
    industryCount: new Set(rows.map((r) => r.industry_slug)).size,
    caps: capList.slice(0, 16),
    capCount: capList.length,
    futures,
    trend,
  };
}

/** A role's outlook index 2026–2030 (2026 = 100), from the research forecast. */
export function roleSeries(id: number): number[] {
  const r = researchById().get(id);
  return r ? outlookSeries(r) : [100, 100, 100, 100, 100];
}

/** Outlook growth 2026→2030 for a role, in percent (from the research forecast). */
export function roleGrowth(id: number): number {
  const r = researchById().get(id);
  return r ? change(outlookSeries(r)) : 0;
}
