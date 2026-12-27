// Tables (products put up for review), their seats (3 to the admin's limit, 5 by default), and upvotes.
// A "table" is a product; a "seat" is one reviewer slot with a role.
import crypto from 'node:crypto';
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';
import { env, type AppEnv } from './env.ts';
import { cleanRoleLabel, lensFor, ROLES, CATEGORIES, LEGACY_CATEGORIES, DEFAULT_MODE, STAGES, defaultEvidence, inWorkingOrder, isEvidence, isMode, isRole, type EvidenceKey, type ModeKey, type RoleKey } from './roles.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { logEvent, resetSeatRecord, termsSnapshot, termsSummary } from './protocol.ts';
import { BADGE_REQUIRED_ABOVE_CENTS, LEVELS, hasRoleBadge, trustFor } from './trust.ts';
import { areLinked } from './antiabuse.ts';
import { isHostVerified, proofHost } from './ownership.ts';
import { linkProblem } from './links.ts';
import { floorFor, dollars } from './pricing.ts';
import { hasApproval, settleRequests } from './requests.ts';
import { historyStart, historyEnd, cleanSeatPricing } from './workspace.ts';
import { DEFAULT_MAX_SEATS, MIN_BUDGET_CENTS, MIN_SEATS, depositFor, splitBudget, balanceDue, type FeeTier, type PricingRules } from './budget.ts';
import { getPricing } from './settings.ts';
import { hasConnects } from './connects.ts';
import { cleanSkillIds } from './human/skills.ts';
import { defaultSkillsSync, validSkills } from './human/store.ts';

export const HOLD_MS = 48 * 60 * 60_000;
/** Bump when the private-table confidentiality terms change; reviewers accept the current version when they take a seat. */
export const CONTRACTOR_TERMS_VERSION = '2026-10';
export const AUTO_APPROVE_MS = 5 * 24 * 60 * 60_000;
export const AUTO_APPROVE_EXT_MS = 3 * 24 * 60 * 60_000;

export type ProductStatus = 'awaiting_funding' | 'open' | 'closed' | 'hidden';
export type SeatStatus = 'open' | 'taken' | 'submitted' | 'revision' | 'approved' | 'rejected';

export interface ProductRow {
  id: string;
  slug: string;
  owner_id: string;
  name: string;
  tagline: string;
  url: string;
  description: string;
  category: string;
  audience: string;
  stage: string;
  question: string;
  instructions: string;
  competitors: string;
  test_scope: string;
  status: ProductStatus;
  reward_pool_cents: number;
  fee_cents: number;
  funded_at: string | null;
  deadline_at: string;
  report_token: string;
  upvote_count: number;
  visibility: 'public' | 'private';
  anonymous: number;
  image_id: string | null;
  work_order: 'parallel' | 'sequential';
  extended_at: string | null;
  settled_at: string | null;
  created_at: string;
  logo_id: string | null;
  brand_color: string;
  approve_seats: number;
  company_name: string;
  moth_seat_id: string | null;
  budget_cents: number;
  paid_cents: number;
  deposit_cents: number;
  is_test: number;
}

export interface SeatRow {
  id: string;
  product_id: string;
  position: number;
  role: RoleKey;
  reward_cents: number;
  status: SeatStatus;
  judge_id: string | null;
  via_spin: number;
  claimed_at: string | null;
  hold_expires_at: string | null;
  submitted_at: string | null;
  decided_at: string | null;
  decision_reason: string | null;
  is_top: number;
  mode: ModeKey;
  evidence_req: EvidenceKey;
  criteria: string;
  terms_accepted_at: string | null;
  terms_snapshot: string;
  skipped_at: string | null;
  paused_at: string | null;
  paused_reason: string | null;
  approve_ext_at: string | null;
  hold_ms: number | null;
  first_seen_at: string | null;
  reward_pending: number;
  role_label: string;
  pricing: 'fixed' | 'hourly';
  hourly_rate_cents: number | null;
  human_skills?: string;
}

export interface SeatView extends SeatRow {
  judge_name: string | null;
  judge_handle: string | null;
}

/** A taken seat whose hold lapsed without a submission is open again. */
export function effectiveStatus(seat: Pick<SeatRow, 'status' | 'hold_expires_at'>, now = new Date()): SeatStatus {
  if (seat.status === 'taken' && seat.hold_expires_at && seat.hold_expires_at <= nowIso(now)) return 'open';
  return seat.status;
}

// ---------- create ----------

export interface SeatInput {
  role: unknown;
  rewardCents: unknown;
  /** Specialised title (from the role market or typed). Optional; the lens name is used without it. */
  label?: unknown;
  /** 'fixed' (default) or 'hourly'. Hourly seats are capped at hourlyRateCents × maxHours. */
  pricing?: unknown;
  hourlyRateCents?: unknown;
  maxHours?: unknown;
  mode?: unknown;
  evidence?: unknown;
  criteria?: unknown;
  /** Human capability ids the client asks for in this seat (in addition to the role title). */
  humanSkills?: unknown;
}

export interface TableInput {
  name: unknown;
  tagline: unknown;
  url: unknown;
  description: unknown;
  category: unknown;
  audience: unknown;
  stage: unknown;
  question: unknown;
  instructions?: unknown;
  competitors?: unknown;
  testScope?: unknown;
  deadlineDays?: unknown;
  visibility?: unknown;
  anonymous?: unknown;
  imageId?: unknown;
  workOrder?: unknown;
  /** true: keep the seats in the order given instead of the default working order. */
  keepOrder?: unknown;
  /** true: the client pays the whole amount now instead of a deposit. */
  payFull?: unknown;
  /** The team budget (must equal the sum of the seats). The client pays it plus the service fee. */
  budgetCents?: unknown;
  seats: SeatInput[];
}

function text(v: unknown, min: number, max: number): string | null {
  if (typeof v !== 'string') return min === 0 ? '' : null;
  const s = v.replace(/\r\n/g, '\n').trim();
  if (s.length < min || s.length > max) return null;
  return s;
}

export function cleanUrl(v: unknown): string | null {
  if (typeof v !== 'string') return null;
  let s = v.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (!u.hostname.includes('.') || s.length > 300) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function feeFor(poolCents: number, e: AppEnv): number {
  return Math.round((poolCents * e.rewards.feePercent) / 100);
}

export type CreateResult = { ok: true; id: string; slug: string; needsFunding: boolean } | { ok: false; error: string; field?: string };

export type ValidSeat = { role: RoleKey; rewardCents: number; mode: ModeKey; evidence: EvidenceKey; criteria: string; label: string; pricing: 'fixed' | 'hourly'; hourlyRateCents: number | null; humanSkills: string[] };

export function validateTable(input: TableInput, e: AppEnv, _paidAllowed = true, maxSeats = DEFAULT_MAX_SEATS, fees?: number | FeeTier[]):
  | { ok: true; value: Omit<ProductRow, 'id' | 'slug' | 'owner_id' | 'status' | 'funded_at' | 'deadline_at' | 'report_token' | 'upvote_count' | 'created_at' | 'image_id' | 'extended_at' | 'settled_at' | 'logo_id' | 'brand_color' | 'approve_seats' | 'company_name' | 'moth_seat_id' | 'paid_cents' | 'deposit_cents' | 'is_test'> & { imageId: string | null } & { deadlineDays: number; seats: ValidSeat[] } }
  | { ok: false; error: string; field?: string } {
  const name = text(input.name, 1, 60);
  if (!name) return { ok: false, field: 'name', error: 'Give the product a name (up to 60 characters).' };
  // The short summary is optional now: it falls back to the start of the description.
  const rawDesc = typeof input.description === 'string' ? input.description.replace(/\s+/g, ' ').trim() : '';
  const tagline = text(input.tagline, 3, 80) || (rawDesc.length >= 3 ? (rawDesc.length > 80 ? `${rawDesc.slice(0, 77).trimEnd()}…` : rawDesc) : null);
  if (!tagline) return { ok: false, field: 'description', error: 'Describe the project in a few sentences.' };
  const imageId = typeof input.imageId === 'string' && input.imageId ? input.imageId : null;
  const rawUrl = typeof input.url === 'string' ? input.url.trim() : '';
  // A link and an image are both optional.
  const url = rawUrl ? cleanUrl(rawUrl.replace(/\s+/g, '')) : '';
  if (url === null) return { ok: false, field: 'url', error: 'That link does not look right. Paste the full address, like https://example.com.' };
  const visibility = input.visibility === 'private' ? 'private' : 'public';
  const anonymous = input.anonymous === true || input.anonymous === 1 || input.anonymous === 'on' ? 1 : 0;
  const description = text(input.description, 20, 1500);
  if (!description) return { ok: false, field: 'description', error: 'Describe the product in 20–1500 characters.' };
  // Category, audience, stage and goal are optional (More details); sensible defaults keep old screens working.
  const known = [...CATEGORIES, ...LEGACY_CATEGORIES] as readonly string[];
  const category = typeof input.category === 'string' && input.category ? (known.includes(input.category) ? input.category : null) : 'Other';
  if (!category) return { ok: false, field: 'category', error: 'Pick a category.' };
  const audience = typeof input.audience === 'string' && input.audience.trim() ? text(input.audience, 2, 140) : 'Anyone';
  if (!audience) return { ok: false, field: 'audience', error: 'Say who it is for (2–140 characters).' };
  const stage = input.stage ? STAGES.find((s) => s.key === input.stage)?.key : 'idea';
  if (!stage) return { ok: false, field: 'stage', error: 'Pick a stage.' };
  const question = typeof input.question === 'string' && input.question.trim() ? text(input.question, 8, 240) : 'Deliver the work described in the project.';
  if (!question) return { ok: false, field: 'question', error: 'The main goal is 8–240 characters.' };
  const instructions = text(input.instructions, 0, 1500);
  const competitors = text(input.competitors, 0, 400);
  const testScopeIn = text(input.testScope, 0, 800);
  // Security testers may only test the project's own link unless the client says otherwise.
  const testScope = testScopeIn === '' && Array.isArray(input.seats) && input.seats.some((x) => x.role === 'breaker' || lensFor(String(x.label ?? '')) === 'breaker') ? 'Only the link given in this project, without load testing or access to other people’s data.' : testScopeIn;
  if (instructions === null || competitors === null || testScope === null) return { ok: false, error: 'One of the optional fields is too long.' };
  const deadlineDays = Number(input.deadlineDays ?? 7);
  if (!Number.isInteger(deadlineDays) || deadlineDays < 3 || deadlineDays > 30) return { ok: false, field: 'deadlineDays', error: 'Pick a deadline between 3 and 30 days.' };

  if (!Array.isArray(input.seats) || input.seats.length < MIN_SEATS || input.seats.length > maxSeats) return { ok: false, field: 'seats', error: `A table has ${MIN_SEATS} to ${maxSeats} seats.` };
  const seats: ValidSeat[] = [];
  for (const s of input.seats) {
    const label = cleanRoleLabel(s.label);
    if (label === null) return { ok: false, field: 'seats', error: 'Role names are up to 70 characters, without links.' };
    const role = isRole(s.role) ? s.role : label ? lensFor(label) : null;
    if (!role) return { ok: false, field: 'seats', error: 'Pick a role for every seat.' };
    const price = cleanSeatPricing(s);
    if (!price.ok) return { ok: false, field: 'seats', error: price.error };
    const r = price.rewardCents;
    if (r < e.rewards.minCents || r > e.rewards.maxCents) {
      return { ok: false, field: 'seats', error: `Every seat is paid: between $${e.rewards.minCents / 100} and $${(e.rewards.maxCents / 100).toLocaleString('en-US')}.` };
    }
    const mode = s.mode === undefined || s.mode === '' ? DEFAULT_MODE : s.mode;
    if (!isMode(mode)) return { ok: false, field: 'seats', error: 'Pick a contribution mode for every seat.' };
    const evidence = s.evidence === undefined || s.evidence === '' ? defaultEvidence(role) : s.evidence;
    if (!isEvidence(evidence)) return { ok: false, field: 'seats', error: 'Pick an evidence requirement for every seat.' };
    const criteria = text(s.criteria, 0, 600);
    if (criteria === null) return { ok: false, field: 'seats', error: 'Acceptance criteria can be up to 600 characters per seat.' };
    seats.push({ role, rewardCents: r, mode, evidence, criteria, label, pricing: price.pricing, hourlyRateCents: price.hourlyRateCents, humanSkills: cleanSkillIds(s.humanSkills) });
  }
  // The client can fix the order themselves (publish form); otherwise seats follow the usual working order.
  if (input.keepOrder !== true) {
    const ordered = inWorkingOrder(seats);
    seats.splice(0, seats.length, ...ordered);
  }
  const pool = seats.reduce((a, s) => a + s.rewardCents, 0);
  // The team's budget is the sum of the seats (at least $25). The client pays it plus the service fee on top;
  // products.budget_cents stores that total (what the client pays), reward_pool_cents the team's budget.
  if (input.budgetCents !== undefined && input.budgetCents !== null && input.budgetCents !== '') {
    const want = Number(input.budgetCents);
    if (!Number.isInteger(want) || want < MIN_BUDGET_CENTS) return { ok: false, field: 'budget', error: `The minimum budget for a table is $${MIN_BUDGET_CENTS / 100}.` };
    if (pool !== want) return { ok: false, field: 'seats', error: `The seats add up to $${(pool / 100).toFixed(2)} but your budget is $${(want / 100).toFixed(2)}. Adjust the split.` };
  }
  if (pool < MIN_BUDGET_CENTS) return { ok: false, field: 'budget', error: `The minimum budget for a table is $${MIN_BUDGET_CENTS / 100}.` };
  const priced = splitBudget(pool, fees ?? e.rewards.feePercent);
  const fee = priced.feeCents;
  const budget = priced.totalCents;
  if (testScope === '' && seats.some((s) => s.role === 'breaker')) {
    // Breakers must know what they may test.
    return { ok: false, field: 'testScope', error: 'You added a Security tester seat. Say what they are allowed to test.' };
  }

  return {
    ok: true,
    value: {
      name,
      tagline,
      url,
      description,
      category,
      audience,
      stage,
      question,
      instructions,
      competitors,
      test_scope: testScope,
      visibility,
      anonymous,
      work_order: input.workOrder === 'sequential' ? ('sequential' as const) : ('parallel' as const),
      imageId,
      reward_pool_cents: pool,
      fee_cents: fee,
      budget_cents: budget,
      deadlineDays,
      seats,
    },
  };
}

function slugify(s: string): string {
  return (
    s
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'table'
  );
}

type Validated = Extract<ReturnType<typeof validateTable>, { ok: true }>['value'];

/** Limits that depend on who is asking: trust level, fair-pay floor, link safety, security-testing requirements. */
async function createGate(db: Db, ownerId: string, t: Validated, e: AppEnv, now: Date, admin = false): Promise<{ ok: false; error: string; field?: string } | null> {
  const trust = await trustFor(ownerId, now, db);
  const day = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM products WHERE owner_id = ? AND created_at >= ?', [ownerId, nowIso(new Date(now.getTime() - 86_400_000))]);
  // Admins test the whole flow end to end, so the daily limit for new accounts does not apply to them.
  if (!admin && Number(day?.n ?? 0) >= trust.limits.tablesPerDay) {
    return { ok: false, error: `You have put up ${trust.limits.tablesPerDay} tables in the last day, which is the limit at the ${trust.label} level. Try again tomorrow.` };
  }
  if (t.url) {
    const bad = linkProblem(t.url);
    if (bad) return { ok: false, field: 'url', error: bad };
  }
  const cap = trust.limits.maxSeatCents;
  for (const s of t.seats) {
    if (s.rewardCents <= 0) continue;
    if (cap !== null && s.rewardCents > cap) return { ok: false, field: 'seats', error: `At the ${trust.label} level a seat can pay up to ${dollars(cap)}. Higher prices unlock as you complete work on the platform.` };
    if (s.pricing === 'hourly') {
      if (e.rewards.minHourlyCents > 0 && (s.hourlyRateCents ?? 0) < e.rewards.minHourlyCents) return { ok: false, field: 'seats', error: `Hourly seats pay at least ${dollars(e.rewards.minHourlyCents)} an hour.` };
      continue;
    }
    const floor = floorFor(s.role, e.rewards.minHourlyCents);
    if (e.rewards.minHourlyCents > 0 && s.rewardCents < floor) {
      return { ok: false, field: 'seats', error: `A ${s.label || ROLES[s.role].name} seat takes about ${ROLES[s.role].minutes} minutes, so it has to pay at least ${dollars(floor)} to be fair. Raise the price.` };
    }
  }
  if (t.seats.some((s) => s.role === 'breaker')) {
    if (!t.url || !proofHost(t.url)) return { ok: false, field: 'url', error: 'A Security tester seat needs a link to the product on its own domain, so you can prove it is yours. Add the link.' };
  }
  return null;
}

export async function createTable(ownerId: string, input: TableInput, e: AppEnv, _paidAllowed = true, now = new Date(), opts: { isTest?: boolean; rules?: PricingRules; isAdmin?: boolean } = {}): Promise<CreateResult> {
  const rules = opts.rules ?? (await getPricing(e));
  const v = validateTable(input, e, true, rules.maxSeats, rules.feeTiers);
  if (!v.ok) return v;
  const t = v.value;
  // Human skills: the client's picks (only real, published capabilities), or the role's defaults when none were picked.
  const humanSkillsFor = await Promise.all(t.seats.map(async (x) => {
    const picked = x.humanSkills.length ? await validSkills(x.humanSkills) : [];
    return picked.length ? picked : defaultSkillsSync(x.label || ROLES[x.role].name);
  }));
  const deposit = input.payFull === true ? 0 : depositFor(t.budget_cents, rules);
  const created = await (await getDb()).tx(async (db) => {
    const gate = await createGate(db, ownerId, t, e, now, Boolean(opts.isAdmin));
    if (gate) return gate;
    if (t.imageId) {
      const up = await db.get<{ id: string }>('SELECT id FROM uploads WHERE id = ? AND owner_id = ? AND attached = 0', [t.imageId, ownerId]);
      if (!up) return { ok: false as const, field: 'image', error: 'That screenshot is no longer available. Upload it again.' };
    }
    let slug = slugify(t.name);
    if (await db.get('SELECT 1 AS x FROM products WHERE slug = ?', [slug])) slug = `${slug}-${crypto.randomInt(100, 99999)}`;
    const id = randomId();
    const needsFunding = true; // every table is paid: it opens once the first payment (full or deposit) is confirmed
    await db.run(
      `INSERT INTO products (id, slug, owner_id, name, tagline, url, description, category, audience, stage, question, instructions,
        competitors, test_scope, status, reward_pool_cents, fee_cents, deadline_at, report_token, created_at, updated_at,
        visibility, anonymous, image_id, work_order, budget_cents, deposit_cents, is_test, review_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        slug,
        ownerId,
        t.name,
        t.tagline,
        t.url,
        t.description,
        t.category,
        t.audience,
        t.stage,
        t.question,
        t.instructions,
        t.competitors,
        t.test_scope,
        'awaiting_funding',
        t.reward_pool_cents,
        t.fee_cents,
        nowIso(new Date(now.getTime() + t.deadlineDays * 86_400_000)),
        randomId(24),
        nowIso(now),
        nowIso(now),
        t.visibility,
        t.anonymous,
        t.imageId,
        t.work_order,
        t.budget_cents,
        deposit,
        opts.isTest ? 1 : 0,
        e.reviewRequired && !opts.isTest ? 'pending' : 'approved',
      ],
    );
    if (t.imageId) await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [t.imageId]);
    // The company shown on the table page starts as the client's company from their profile.
    await db.run("UPDATE products SET company_name = COALESCE((SELECT company FROM users WHERE id = ?), '') WHERE id = ?", [ownerId, id]);
    for (let i = 0; i < t.seats.length; i++) {
      await db.run("INSERT INTO seats (id, product_id, position, role, reward_cents, status, mode, evidence_req, criteria, role_label, pricing, hourly_rate_cents, human_skills) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?)", [
        randomId(),
        id,
        i,
        t.seats[i].role,
        t.seats[i].rewardCents,
        t.seats[i].mode,
        t.seats[i].evidence,
        t.seats[i].criteria,
        t.seats[i].label,
        t.seats[i].pricing,
        t.seats[i].hourlyRateCents,
        humanSkillsFor[i].join('\n'),
      ]);
    }
    await audit('table.created', ownerId, { productId: id, poolCents: t.reward_pool_cents, budgetCents: t.budget_cents, depositCents: deposit }, db);
    return { ok: true as const, id, slug, needsFunding };
  });
  // Admin alert once the project is saved (test-lab projects are skipped).
  if (created.ok && !opts.isTest) {
    const review = e.reviewRequired ? ' It is waiting in the review queue.' : '';
    const { notifyAdmins, capped } = await import('./notify.ts');
    await capped((async () => {
      const owner = await (await getDb()).get<{ handle: string }>('SELECT handle FROM users WHERE id = ?', [ownerId]).catch(() => undefined);
      await notifyAdmins(
        `New project: "${t.name}" by @${owner?.handle ?? 'unknown'} · ${t.seats.length} role${t.seats.length === 1 ? '' : 's'}.${review}`,
        e.reviewRequired ? '/admin/review' : `/p/${created.slug}`,
        'new project published',
      );
    })());
  }
  return created;
}

// ---------- read ----------

export async function getProductBySlug(slug: string): Promise<ProductRow | null> {
  if (typeof slug !== 'string' || slug.length > 60) return null;
  const db = await getDb();
  return (await db.get<ProductRow>('SELECT * FROM products WHERE slug = ?', [slug])) ?? null;
}

export async function getProduct(id: string, db?: Db): Promise<ProductRow | null> {
  const d = db ?? (await getDb());
  return (await d.get<ProductRow>('SELECT * FROM products WHERE id = ?', [id])) ?? null;
}

export async function seatsFor(productIds: string[], now = new Date()): Promise<Map<string, SeatView[]>> {
  const out = new Map<string, SeatView[]>();
  if (!productIds.length) return out;
  const db = await getDb();
  const rows = await db.all<SeatView>(
    `SELECT s.*, u.name AS judge_name, u.handle AS judge_handle FROM seats s LEFT JOIN users u ON u.id = s.judge_id
     WHERE s.product_id IN (${productIds.map(() => '?').join(',')}) ORDER BY s.position`,
    productIds,
  );
  for (const r of rows) {
    const status = effectiveStatus(r, now);
    const view: SeatView = status === 'open' && r.status === 'taken' ? { ...r, status, judge_id: null, judge_name: null, judge_handle: null } : r;
    const list = out.get(r.product_id) ?? [];
    list.push(view);
    out.set(r.product_id, list);
  }
  return out;
}

export interface TableCard {
  product: ProductRow;
  ownerName: string;
  ownerHandle: string;
  seats: SeatView[];
}

export interface TableFilters {
  /** Only tables with an open seat in this role. */
  role?: RoleKey;
  /** Only tables with an open seat paying at least / at most this many cents. */
  minCents?: number;
  maxCents?: number;
  /** Only tables whose deadline is within this many days. */
  endsInDays?: number;
  paidOnly?: boolean;
}

export async function listTables(opts: { status?: ProductStatus[]; ownerId?: string; limit?: number; sort?: 'top' | 'new'; category?: string; q?: string; includePrivate?: boolean; includeTest?: boolean; createdFrom?: string; createdBefore?: string } & TableFilters = {}): Promise<TableCard[]> {
  const db = await getDb();
  const where: string[] = [];
  const params: unknown[] = [];
  const statuses = opts.status ?? ['open'];
  where.push(`p.status IN (${statuses.map(() => '?').join(',')})`);
  params.push(...statuses);
  if (opts.ownerId) {
    where.push('p.owner_id = ?');
    params.push(opts.ownerId);
  }
  // Private tables are never listed publicly; owners see their own.
  if (!opts.ownerId && !opts.includePrivate) where.push("p.visibility = 'public'");
  // Tables waiting for an admin review are only listed for their owner.
  if (!opts.ownerId && !opts.includeTest) where.push("p.review_status = 'approved'");
  // Admin test-lab tables never show up in public lists.
  if (!opts.ownerId && !opts.includeTest) where.push('p.is_test = 0');
  if (opts.createdFrom) {
    where.push('p.created_at >= ?');
    params.push(opts.createdFrom);
  }
  if (opts.createdBefore) {
    where.push('p.created_at < ?');
    params.push(opts.createdBefore);
  }
  if (opts.category) {
    where.push('p.category = ?');
    params.push(opts.category);
  }
  if (opts.q) {
    where.push('(LOWER(p.name) LIKE ? OR LOWER(p.tagline) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(p.category) LIKE ? OR LOWER(p.audience) LIKE ?)');
    const like = `%${opts.q.toLowerCase().replace(/[%_]/g, '')}%`;
    params.push(like, like, like, like, like);
  }
  const seatConds: string[] = ["s.product_id = p.id", "(s.status = 'open' OR (s.status = 'taken' AND s.hold_expires_at <= ?))", 's.skipped_at IS NULL'];
  const seatParams: unknown[] = [nowIso()];
  if (opts.role) {
    seatConds.push('s.role = ?');
    seatParams.push(opts.role);
  }
  if (opts.paidOnly || opts.minCents) {
    seatConds.push('s.reward_cents >= ?');
    seatParams.push(Math.max(opts.minCents ?? 0, opts.paidOnly ? 1 : 0));
  }
  if (opts.maxCents) {
    seatConds.push('s.reward_cents <= ?');
    seatParams.push(opts.maxCents);
  }
  if (opts.role || opts.paidOnly || opts.minCents || opts.maxCents) {
    where.push(`EXISTS (SELECT 1 FROM seats s WHERE ${seatConds.join(' AND ')})`);
    params.push(...seatParams);
  }
  if (opts.endsInDays) {
    where.push('p.deadline_at <= ?');
    params.push(nowIso(new Date(Date.now() + opts.endsInDays * 86_400_000)));
  }
  const order = opts.sort === 'new' ? 'p.created_at DESC' : 'p.upvote_count DESC, p.created_at DESC';
  params.push(Math.min(opts.limit ?? 30, 100));
  const rows = await db.all<ProductRow & { owner_name: string; owner_handle: string }>(
    `SELECT p.*, u.name AS owner_name, u.handle AS owner_handle FROM products p JOIN users u ON u.id = p.owner_id
     WHERE ${where.join(' AND ')} ORDER BY ${order} LIMIT ?`,
    params,
  );
  const seats = await seatsFor(rows.map((r) => r.id));
  return rows.map(({ owner_name, owner_handle, ...product }) => ({ product, ownerName: owner_name, ownerHandle: owner_handle, seats: seats.get(product.id) ?? [] }));
}

export async function hasUpvoted(productId: string, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const db = await getDb();
  return Boolean(await db.get('SELECT 1 AS x FROM upvotes WHERE product_id = ? AND user_id = ?', [productId, userId]));
}

export async function upvotedSet(userId: string | null): Promise<Set<string>> {
  if (!userId) return new Set();
  const db = await getDb();
  return new Set((await db.all<{ product_id: string }>('SELECT product_id FROM upvotes WHERE user_id = ?', [userId])).map((r) => r.product_id));
}

/** Toggles the viewer's upvote. Returns the new state and count. */
export async function toggleUpvote(productId: string, userId: string, now = new Date()): Promise<{ upvoted: boolean; count: number } | null> {
  return (await getDb()).tx(async (db) => {
    const p = await db.get<{ status: string }>('SELECT status FROM products WHERE id = ?', [productId]);
    if (!p || p.status === 'hidden') return null;
    const removed = await db.run('DELETE FROM upvotes WHERE product_id = ? AND user_id = ?', [productId, userId]);
    if (!removed) await db.run('INSERT INTO upvotes (product_id, user_id, created_at) VALUES (?, ?, ?)', [productId, userId, nowIso(now)]);
    const c = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM upvotes WHERE product_id = ?', [productId]);
    const count = Number(c?.n ?? 0);
    await db.run('UPDATE products SET upvote_count = ? WHERE id = ?', [count, productId]);
    return { upvoted: !removed, count };
  });
}

// ---------- claiming seats ----------

export type ClaimError = 'not_found' | 'not_open' | 'own_table' | 'already_seated' | 'seat_taken' | 'deadline_passed' | 'terms_required' | 'hold_limit' | 'badge_required' | 'linked_account' | 'ownership_unverified' | 'wait_turn' | 'skipped' | 'contractor_terms' | 'approval_required' | 'pending_review' | 'profile_pending' | 'no_connects';
export type ClaimResult = { ok: true; seatId: string } | { ok: false; error: ClaimError };

export const CLAIM_MESSAGES: Record<ClaimError, string> = {
  not_found: 'That seat no longer exists.',
  not_open: 'This table is not taking reviewers right now.',
  own_table: 'You cannot sit at your own table.',
  already_seated: 'You already have a seat at this table.',
  seat_taken: 'Someone just took that seat. Spin again or pick another.',
  deadline_passed: 'This table has passed its deadline.',
  terms_required: 'Read and accept the seat terms (contribution mode, evidence, reward and deadline) before taking the seat.',
  hold_limit: 'You are holding as many seats as your level allows. Submit one or leave one before taking another.',
  badge_required: 'Seats above $50 need a role badge: three approved takes in this role.',
  linked_account: 'You cannot sit at a table owned by an account linked to yours.',
  ownership_unverified: 'The creator has not yet proven they own this product, so security testing is not open. Ask them to verify the domain.',
  wait_turn: 'This table works in order. An earlier role has to finish (or be skipped) first.',
  skipped: 'The creator skipped this seat.',
  contractor_terms: 'Accept the confidentiality terms for private tables to take this seat.',
  approval_required: 'This client approves who sits at the table. Ask for the seat first, then take it once the client says yes.',
  pending_review: 'This table is waiting for a WhoIsMoth review before seats open. It usually takes less than a day.',
  profile_pending: 'Your professional profile is waiting for a WhoIsMoth review. You can take seats once it is approved.',
  no_connects: 'You have used all 60 Connects in this cycle. They top back up to 60 on your monthly renewal day.',
};

/** Hold length: 48 hours, shorter after repeated lapses, so a seat is not parked by someone who keeps not delivering. */
export function holdMsFor(lapses30d: number): number {
  if (lapses30d >= 4) return 12 * 60 * 60_000;
  if (lapses30d >= 2) return 24 * 60 * 60_000;
  return HOLD_MS;
}

export async function recordLapse(db: Db, userId: string, seatId: string, now: Date): Promise<void> {
  await db.run('INSERT INTO hold_lapses (id, user_id, seat_id, created_at) VALUES (?, ?, ?, ?) ON CONFLICT (seat_id) DO NOTHING', [randomId(), userId, seatId, nowIso(now)]);
}

export async function claimSeat(userId: string, seatId: string, viaSpin: boolean, now = new Date(), acceptedTerms = false): Promise<ClaimResult> {
  if (!acceptedTerms) return { ok: false, error: 'terms_required' };
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    if (!seat) return { ok: false as const, error: 'not_found' as const };
    const p = await getProduct(seat.product_id, db);
    if (!p) return { ok: false as const, error: 'not_found' as const };
    if (p.status !== 'open') return { ok: false as const, error: 'not_open' as const };
    if ((p as ProductRow & { review_status?: string }).review_status && (p as ProductRow & { review_status?: string }).review_status !== 'approved') return { ok: false as const, error: 'pending_review' as const };
    if (env().reviewRequired) {
      const me = await db.get<{ pro_review: string }>('SELECT pro_review FROM users WHERE id = ?', [userId]);
      if (me && me.pro_review !== 'approved') return { ok: false as const, error: 'profile_pending' as const };
    }
    if (p.deadline_at <= nowIso(now)) return { ok: false as const, error: 'deadline_passed' as const };
    if (p.owner_id === userId) return { ok: false as const, error: 'own_table' as const };
    if (seat.skipped_at) return { ok: false as const, error: 'skipped' as const };
    if (p.approve_seats && !viaSpin && !(await hasApproval(userId, seat.id, now, db))) return { ok: false as const, error: 'approval_required' as const };
    const mine = await db.get<{ id: string; status: string; hold_expires_at: string | null }>(
      'SELECT id, status, hold_expires_at FROM seats WHERE product_id = ? AND judge_id = ?',
      [p.id, userId],
    );
    if (mine && effectiveStatus(mine as SeatRow, now) !== 'open') return { ok: false as const, error: 'already_seated' as const };
    if (await areLinked(userId, p.owner_id, db)) return { ok: false as const, error: 'linked_account' as const };
    const trust = await trustFor(userId, now, db);
    const holding = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats WHERE judge_id = ? AND status IN ('taken', 'revision') AND (hold_expires_at IS NULL OR hold_expires_at > ?)", [userId, nowIso(now)]);
    if (Number(holding?.n ?? 0) >= trust.limits.maxHolds) return { ok: false as const, error: 'hold_limit' as const };
    if (seat.reward_cents > BADGE_REQUIRED_ABOVE_CENTS && !(await hasRoleBadge(userId, seat.role, db))) return { ok: false as const, error: 'badge_required' as const };
    if (seat.role === 'breaker' && !(await isHostVerified(p.owner_id, proofHost(p.url)))) return { ok: false as const, error: 'ownership_unverified' as const };
    if (p.work_order === 'sequential' && p.moth_seat_id !== seat.id) {
      const before = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats WHERE product_id = ? AND position < ? AND skipped_at IS NULL AND status <> 'approved'", [p.id, seat.position]);
      if (Number(before?.n ?? 0) > 0) return { ok: false as const, error: 'wait_turn' as const };
    }
    // Each application uses 1 Connect (an approved request already paid for it).
    if (!(p as ProductRow & { is_test?: number }).is_test && !(await db.get('SELECT 1 AS x FROM seat_requests WHERE seat_id = ? AND user_id = ?', [seat.id, userId])) && !(await hasConnects(userId, now, db)))
      return { ok: false as const, error: 'no_connects' as const };
    if (mine) {
      // The viewer's own lapsed hold elsewhere at this table: release it first.
      await recordLapse(db, userId, mine.id, now);
      await historyEnd(db, mine.id, userId, 'lapsed', now);
      await db.run("UPDATE seats SET status = 'open', judge_id = NULL, via_spin = 0, claimed_at = NULL, hold_expires_at = NULL, terms_accepted_at = NULL, terms_snapshot = '' WHERE id = ?", [mine.id]);
      await db.run('DELETE FROM takes WHERE seat_id = ?', [mine.id]);
    }
    if (seat.status === 'taken' && seat.judge_id && seat.hold_expires_at && seat.hold_expires_at <= nowIso(now)) {
      await recordLapse(db, seat.judge_id, seat.id, now);
      await historyEnd(db, seat.id, seat.judge_id, 'lapsed', now);
    }
    const lapses = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM hold_lapses WHERE user_id = ? AND created_at >= ?', [userId, nowIso(new Date(now.getTime() - 30 * 86_400_000))]);
    const holdLen = holdMsFor(Number(lapses?.n ?? 0));
    const holdEnds = new Date(Math.min(now.getTime() + holdLen, new Date(p.deadline_at).getTime()));
    if (p.visibility === 'private') {
      await db.run('INSERT INTO contractor_terms (user_id, version, accepted_at) VALUES (?, ?, ?) ON CONFLICT (user_id, version) DO NOTHING', [userId, CONTRACTOR_TERMS_VERSION, nowIso(now)]);
    }
    // Single conditional UPDATE: at most one claimer can win an open (or lapsed) seat.
    const changed = await db.run(
      `UPDATE seats SET status = 'taken', judge_id = ?, via_spin = ?, claimed_at = ?, hold_expires_at = ?, terms_accepted_at = ?, terms_snapshot = ?, hold_ms = ?, paused_at = NULL, paused_reason = NULL, working_at = NULL, promoted_at = NULL
       WHERE id = ? AND (status = 'open' OR (status = 'taken' AND hold_expires_at <= ?))`,
      [userId, viaSpin ? 1 : 0, nowIso(now), nowIso(holdEnds), nowIso(now), termsSnapshot(seat, p), holdLen, seatId, nowIso(now)],
    );
    if (!changed) return { ok: false as const, error: 'seat_taken' as const };
    // A previous holder's abandoned draft never carries over to the new judge.
    await db.run('DELETE FROM takes WHERE seat_id = ? AND judge_id <> ?', [seatId, userId]);
    await resetSeatRecord(db, seatId);
    await logEvent(db, seatId, 'claimed', viaSpin ? 'Taken by spinning the bottle' : 'Chosen by the reviewer', userId, now);
    await logEvent(db, seatId, 'terms_accepted', termsSummary(seat, p), userId, now);
    await settleRequests(seatId, userId, now, db);
    await historyStart(db, seatId, p.id, userId, now);
    await notify(p.owner_id, `A professional took a seat at ${p.name}.`, `/p/${p.slug}`, db, { email: 'someone took a seat' });
    return { ok: true as const, seatId };
  });
}

export async function leaveSeat(userId: string, seatId: string): Promise<boolean> {
  return (await getDb()).tx(async (db) => {
    const n = await db.run(
      "UPDATE seats SET status = 'open', judge_id = NULL, via_spin = 0, claimed_at = NULL, hold_expires_at = NULL, terms_accepted_at = NULL, terms_snapshot = '' WHERE id = ? AND judge_id = ? AND status = 'taken'",
      [seatId, userId],
    );
    if (n) {
      await db.run('DELETE FROM takes WHERE seat_id = ?', [seatId]);
      await resetSeatRecord(db, seatId);
      await historyEnd(db, seatId, userId, 'left');
    }
    return n > 0;
  });
}

/** Random open seat for the spin. Optional role filter. Excludes the viewer's own tables and tables they already sit at. */
export async function spinCandidates(userId: string | null, role: RoleKey | null, productId: string | null = null, now = new Date()): Promise<{ seatId: string; productId: string; slug: string; name: string; tagline: string; role: RoleKey; reward_cents: number; position: number }[]> {
  const db = await getDb();
  const params: unknown[] = [nowIso(now), nowIso(now)];
  let extra = '';
  if (role) {
    extra += ' AND s.role = ?';
    params.push(role);
  }
  if (productId) {
    extra += ' AND p.id = ?';
    params.push(productId);
  }
  extra += " AND p.visibility = 'public' AND p.is_test = 0 AND s.skipped_at IS NULL";
  // Only seats the person could actually claim: Security testers need a verified domain, and ordered tables open one step at a time.
  extra += " AND (s.role <> 'breaker' OR EXISTS (SELECT 1 FROM domain_proofs d WHERE d.user_id = p.owner_id AND d.verified_at IS NOT NULL))";
  extra += " AND (p.work_order <> 'sequential' OR NOT EXISTS (SELECT 1 FROM seats b WHERE b.product_id = p.id AND b.position < s.position AND b.skipped_at IS NULL AND b.status <> 'approved'))";
  if (userId) {
    extra += ' AND p.owner_id <> ? AND NOT EXISTS (SELECT 1 FROM seats m WHERE m.product_id = p.id AND m.judge_id = ? AND (m.status <> ? OR m.hold_expires_at > ?))';
    params.push(userId, userId, 'taken', nowIso(now));
  }
  return db.all(
    `SELECT s.id AS "seatId", p.id AS "productId", p.slug, p.name, p.tagline, s.role, s.reward_cents, s.position
     FROM seats s JOIN products p ON p.id = s.product_id
     WHERE p.status = 'open' AND p.deadline_at > ? AND (s.status = 'open' OR (s.status = 'taken' AND s.hold_expires_at <= ?))${extra}
     LIMIT 200`,
    params,
  );
}

/** A new table prefilled from one of the creator's own, for "duplicate this table" and templates. Rewards and the title are kept so it is a true copy. */
export async function duplicateInput(ownerId: string, productId: string): Promise<TableInput | null> {
  const db = await getDb();
  const p = await getProduct(productId, db);
  if (!p || p.owner_id !== ownerId) return null;
  const seats = await db.all<SeatRow>('SELECT * FROM seats WHERE product_id = ? ORDER BY position', [productId]);
  return {
    name: `${p.name}`.slice(0, 60),
    tagline: p.tagline,
    url: p.url,
    description: p.description,
    category: p.category,
    audience: p.audience,
    stage: p.stage,
    question: p.question,
    instructions: p.instructions,
    competitors: p.competitors,
    testScope: p.test_scope,
    deadlineDays: 7,
    budgetCents: p.budget_cents || undefined,
    visibility: p.visibility,
    anonymous: p.anonymous,
    workOrder: p.work_order,
    seats: seats.map((s) => ({ role: s.role, label: s.role_label, rewardCents: s.reward_cents, mode: s.mode, evidence: s.evidence_req, criteria: s.criteria })),
  };
}

// ---------- owner controls ----------

export async function closeTable(ownerId: string, productId: string, isAdmin = false): Promise<boolean> {
  const db = await getDb();
  const n = await db.run(
    `UPDATE products SET status = 'closed', updated_at = ? WHERE id = ? AND status IN ('open', 'awaiting_funding')${isAdmin ? '' : ' AND owner_id = ?'}`,
    isAdmin ? [nowIso(), productId] : [nowIso(), productId, ownerId],
  );
  if (n) await audit('table.closed', ownerId, { productId, byAdmin: isAdmin });
  return n > 0;
}

export async function setHidden(adminId: string, productId: string, hidden: boolean): Promise<void> {
  const db = await getDb();
  await db.run('UPDATE products SET status = ?, updated_at = ? WHERE id = ?', [hidden ? 'hidden' : 'closed', nowIso(), productId]);
  await audit(hidden ? 'table.hidden' : 'table.unhidden', adminId, { productId });
}

// ---------- privacy: who may open a table, and what names they see ----------

/** Public tables are open to everyone. Private ones: the owner, admins, people seated there, and people who opened an invite. */
export async function canViewProduct(p: Pick<ProductRow, 'id' | 'owner_id' | 'visibility'>, viewer: { id: string } | null, isAdminUser: boolean): Promise<boolean> {
  if (p.visibility === 'public') return true;
  if (!viewer) return false;
  if (isAdminUser || viewer.id === p.owner_id) return true;
  const db = await getDb();
  const seated = await db.get('SELECT 1 AS x FROM seats WHERE product_id = ? AND judge_id = ?', [p.id, viewer.id]);
  if (seated) return true;
  return Boolean(await db.get('SELECT 1 AS x FROM invites WHERE product_id = ? AND accepted_by = ?', [p.id, viewer.id]));
}

/**
 * Anonymous tables show "Anonymous <role>" instead of names. The owner, admins and the person
 * themselves still see the real name, because decisions and payouts need it.
 */
export function maskSeats(seats: SeatView[], product: Pick<ProductRow, 'owner_id' | 'anonymous'>, viewerId: string | null, isAdminUser: boolean, roleName: (r: RoleKey) => string): SeatView[] {
  if (!product.anonymous || isAdminUser || viewerId === product.owner_id) return seats;
  return seats.map((s) => (s.judge_id && s.judge_id !== viewerId ? { ...s, judge_name: `Anonymous ${roleName(s.role).toLowerCase()}`, judge_handle: null, judge_id: s.judge_id } : s));
}

/** The categories with the most tables, for the quick tags on the home page. */
export async function popularCategories(limit = 4): Promise<string[]> {
  const db = await getDb();
  const rows = await db.all<{ category: string }>("SELECT category FROM products WHERE status IN ('open','closed') AND visibility = 'public' GROUP BY category ORDER BY COUNT(*) DESC, category LIMIT ?", [limit]);
  return rows.map((r) => r.category);
}
