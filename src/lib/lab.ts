// Admin test lab: a sandbox where the whole marketplace flow can be tried end to end without real people or money.
// Sandbox users and tables carry is_test = 1: they never appear in public lists, the directory or the city, and
// payments on them are simulated (or real Gumroad test purchases made with the admin's own account).
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';
import { audit } from './audit.ts';
import { env, type AppEnv } from './env.ts';
import { ROLES, inWorkingOrder, isRole, type RoleKey } from './roles.ts';
import { createTable, claimSeat, seatsFor, type SeatView } from './tables.ts';
import { saveTake, decideTake } from './takes.ts';
import { simulatePayment } from './payments.ts';
import { adjustSplit, cancelAndRefund, settleExpiredTables } from './settlement.ts';
import { getPricing } from './settings.ts';
import { evenSplit, splitBudget, MIN_BUDGET_CENTS } from './budget.ts';

export const LAB_DOMAIN = 'lab.whoismoth.test';

const PROS: { name: string; role: RoleKey; country: string; headline: string; years: number; langs: string }[] = [
  { name: 'Lab Ana Strategist', role: 'analyst', country: 'PT', headline: 'Business analyst for early SaaS pricing and positioning', years: 7, langs: 'English,Portuguese' },
  { name: 'Lab Ben Writer', role: 'copywriter', country: 'GB', headline: 'Conversion copywriter for landing pages and onboarding', years: 9, langs: 'English' },
  { name: 'Lab Cem Designer', role: 'designer', country: 'TR', headline: 'Product designer, mobile onboarding and checkout flows', years: 6, langs: 'English,Turkish' },
  { name: 'Lab Dina Developer', role: 'developer', country: 'AZ', headline: 'Full-stack developer, Next.js and Postgres performance', years: 8, langs: 'English,Azerbaijani,Russian' },
  { name: 'Lab Eli Tester', role: 'tester', country: 'PL', headline: 'QA engineer: cross-device test plans and release checks', years: 5, langs: 'English,Polish' },
  { name: 'Lab Fia User', role: 'user', country: 'SE', headline: 'Freelance marketer who lives in productivity tools', years: 4, langs: 'English,Swedish' },
  { name: 'Lab Gus QA', role: 'human', country: 'US', headline: 'Launch QA: end-to-end go/no-go reviews for small teams', years: 11, langs: 'English,Spanish' },
];

async function insertSandboxUser(name: string, email: string, handleSeed: string, extra: Record<string, unknown>): Promise<string> {
  const db = await getDb();
  const existing = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]);
  if (existing) return existing.id;
  let handle = handleSeed.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || 'lab';
  if (await db.get('SELECT 1 AS x FROM users WHERE handle = ?', [handle])) handle = `${handle.slice(0, 16)}${Math.floor(Math.random() * 9000 + 1000)}`;
  const id = randomId();
  const cols = ['id', 'email', 'email_verified_at', 'name', 'handle', 'created_at', 'is_test', 'onboarded_at', ...Object.keys(extra)];
  const vals = [id, email, nowIso(), name, handle, nowIso(), 1, nowIso(), ...Object.values(extra)];
  await db.run(`INSERT INTO users (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, vals);
  return id;
}

/** One sandbox client and seven sandbox professionals, one per common role. Idempotent. */
export async function ensureSandbox(adminId: string): Promise<{ clientId: string; proIds: string[] }> {
  const clientId = await insertSandboxUser('Lab Client', `client@${LAB_DOMAIN}`, 'labclient', { account_type: 'client', country: 'DE', company: 'Sandbox GmbH', client_goal: 'balanced' });
  const proIds: string[] = [];
  const db = await getDb();
  for (let i = 0; i < PROS.length; i++) {
    const p = PROS[i];
    const id = await insertSandboxUser(p.name, `pro${i + 1}@${LAB_DOMAIN}`, `labpro${i + 1}`, {
      account_type: 'pro',
      skills: p.role,
      linkedin_url: `https://www.linkedin.com/in/whoismoth-lab-${i + 1}`,
      headline: p.headline,
      country: p.country,
      years_experience: p.years,
      languages: p.langs,
      rate_cents: 2000 + i * 500,
      bio: `Sandbox professional for the admin test lab. Works as ${ROLES[p.role].name.toLowerCase()}.`,
    });
    // Sandbox pros may take big seats too.
    await db.run('INSERT INTO role_badges (user_id, role, earned_at) VALUES (?, ?, ?) ON CONFLICT (user_id, role) DO NOTHING', [id, p.role, nowIso()]);
    proIds.push(id);
  }
  await audit('lab.sandbox_ready', adminId, { clientId, pros: proIds.length });
  return { clientId, proIds };
}

export interface LabTable {
  id: string;
  slug: string;
  name: string;
  status: string;
  owner: string;
  ownerIsAdmin: boolean;
  budget_cents: number;
  paid_cents: number;
  deposit_cents: number;
  reward_pool_cents: number;
  created_at: string;
  seats: SeatView[];
}

export async function labState(adminId: string) {
  const db = await getDb();
  const users = await db.all<{ id: string; name: string; handle: string; email: string; account_type: string; skills: string }>(
    'SELECT id, name, handle, email, account_type, skills FROM users WHERE is_test = 1 ORDER BY email',
  );
  const rows = await db.all<{ id: string; slug: string; name: string; status: string; owner_id: string; owner: string; budget_cents: number; paid_cents: number; deposit_cents: number; reward_pool_cents: number; created_at: string }>(
    `SELECT p.id, p.slug, p.name, p.status, p.owner_id, u.name AS owner, p.budget_cents, p.paid_cents, p.deposit_cents, p.reward_pool_cents, p.created_at
     FROM products p JOIN users u ON u.id = p.owner_id WHERE p.is_test = 1 ORDER BY p.created_at DESC LIMIT 20`,
  );
  const seats = await seatsFor(rows.map((r) => r.id));
  const tables: LabTable[] = rows.map((r) => ({ ...r, ownerIsAdmin: r.owner_id === adminId, seats: seats.get(r.id) ?? [] }));
  const money = users.length
    ? await db.all<{ user_id: string; kind: string; total: number }>(
        `SELECT user_id, kind, SUM(amount_cents) AS total FROM ledger_entries WHERE user_id IN (${users.map(() => '?').join(',')}) GROUP BY user_id, kind`,
        users.map((u) => u.id),
      )
    : [];
  const credit = users.length
    ? await db.all<{ user_id: string; total: number }>(`SELECT user_id, SUM(amount_cents) AS total FROM credit_entries WHERE user_id IN (${users.map(() => '?').join(',')}) GROUP BY user_id`, users.map((u) => u.id))
    : [];
  const orders = rows.length
    ? await db.all<{ product_id: string; kind: string; amount_cents: number; status: string; verification_method: string | null; created_at: string }>(
        `SELECT product_id, kind, amount_cents, status, verification_method, created_at FROM orders WHERE product_id IN (${rows.map(() => '?').join(',')}) ORDER BY created_at`,
        rows.map((r) => r.id),
      )
    : [];
  const log = await db.all<{ action: string; metadata_json: string; created_at: string }>(
    "SELECT action, metadata_json, created_at FROM audit_events WHERE (action LIKE 'lab.%' AND action <> 'lab.sandbox_ready') OR (action LIKE 'payment.%' AND metadata_json LIKE '%simulated%') ORDER BY created_at DESC LIMIT 40",
  );
  return { users, tables, money, credit, orders, log };
}

const TAKE = (role: RoleKey, product: string, n: number) => ({
  headline: `${ROLES[role].name} read of ${product}: clear promise, two fixes before launch`,
  works: `The first screen of ${product} says what it does in one line, and the main action is easy to find. ${ROLES[role].looksAt[0]} is already in good shape.`,
  fixes: `1. ${ROLES[role].looksAt[1]}: the second step asks for information before showing any value; move it after the first win (sandbox finding ${n}).\n2. ${ROLES[role].looksAt[2]}: two labels mean the same thing; pick one word and use it everywhere.\n3. ${ROLES[role].looksAt[3] ?? 'Errors'}: the empty state has no next step; add one clear call to action.`,
  suggestion: `Start with fix 1: it removes the biggest drop-off for a ${ROLES[role].name.toLowerCase()} and is a small change.`,
  score: '7',
  basis: 'mixed',
  evidenceUrl: `https://example.com/lab-evidence/${role}-${n}`,
  coi: 'on',
  observations: `Step 1: opened ${product} on a phone and a laptop. Step 2: clicked the main button first and expected a short form. Step 3: the form asked for details before showing anything useful, so I paused there. Step 4: went back and tried the second path, which worked.`,
  aiUse: 'none',
  aiNote: '',
});

export type LabStep = 'create' | 'pay' | 'seat' | 'submit' | 'approve' | 'raise' | 'settle' | 'cancel';

export interface LabCreate {
  owner: 'sandbox' | 'me';
  budgetCents: number;
  roles: RoleKey[];
  workOrder?: 'parallel' | 'sequential';
  name?: string;
}

export async function labCreateTable(adminId: string, input: LabCreate, e: AppEnv = env()): Promise<{ ok: true; id: string; slug: string } | { ok: false; error: string }> {
  const { clientId } = await ensureSandbox(adminId);
  const rules = await getPricing(e);
  const roles = inWorkingOrder(input.roles.filter(isRole).map((role) => ({ role }))).map((x) => x.role);
  if (roles.length < 3 || roles.length > rules.maxSeats) return { ok: false, error: `Pick 3 to ${rules.maxSeats} roles.` };
  if (!Number.isInteger(input.budgetCents) || input.budgetCents < MIN_BUDGET_CENTS) return { ok: false, error: 'The minimum budget is $25.' };
  const { poolCents } = splitBudget(input.budgetCents, rules.feeTiers);
  const split = evenSplit(poolCents, roles.length);
  const owner = input.owner === 'me' ? adminId : clientId;
  const n = Math.floor(Math.random() * 900 + 100);
  const r = await createTable(
    owner,
    {
      name: input.name?.trim() || `Lab table ${n}`,
      tagline: 'A sandbox table from the admin test lab',
      url: `https://${LAB_DOMAIN}/product-${n}`,
      description: 'Sandbox product used to try the whole flow: budget, payment, seats, takes, approvals, balance and refunds.',
      category: 'Other',
      audience: 'The admin test lab',
      stage: 'beta',
      question: 'Does the whole marketplace flow work end to end?',
      testScope: roles.includes('breaker') ? 'Sandbox only.' : '',
      workOrder: input.workOrder ?? 'parallel',
      budgetCents: input.budgetCents,
      seats: roles.map((role, i) => ({ role, rewardCents: split[i] })),
    },
    e,
    true,
    new Date(),
    { isTest: true, rules },
  );
  if (!r.ok) return { ok: false, error: r.error };
  await audit('lab.create', adminId, { productId: r.id, budgetCents: input.budgetCents, seats: roles.length, owner: input.owner });
  return { ok: true, id: r.id, slug: r.slug };
}

async function ownerOf(productId: string): Promise<{ owner_id: string; name: string; is_test: number } | undefined> {
  const db = await getDb();
  return db.get('SELECT owner_id, name, is_test FROM products WHERE id = ?', [productId]);
}

/** Runs one step of the flow on a sandbox table and says what happened. */
export async function labStep(adminId: string, productId: string, step: LabStep, opts: { raiseCents?: number } = {}): Promise<{ ok: boolean; message: string }> {
  const p = await ownerOf(productId);
  if (!p || !p.is_test) return { ok: false, message: 'Only sandbox tables can be driven from the lab.' };
  const { proIds } = await ensureSandbox(adminId);
  const db = await getDb();
  const seats = (await seatsFor([productId])).get(productId) ?? [];
  let message = '';
  if (step === 'pay') {
    const r = await simulatePayment(adminId, productId);
    message = r.ok ? `Simulated ${r.kind} payment of $${(r.amountCents / 100).toFixed(2)}.` : r.error;
    return { ok: r.ok, message };
  }
  if (step === 'seat') {
    const used = new Set(seats.map((s) => s.judge_id).filter(Boolean));
    const pros = await db.all<{ id: string; skills: string }>(`SELECT id, skills FROM users WHERE id IN (${proIds.map(() => '?').join(',')})`, proIds);
    let n = 0;
    const notes: string[] = [];
    for (const s of seats.filter((x) => x.status === 'open')) {
      const pick = pros.find((u) => !used.has(u.id) && u.skills.split(',').includes(s.role)) ?? pros.find((u) => !used.has(u.id));
      if (!pick) break;
      const r = await claimSeat(pick.id, s.id, false, new Date(), true);
      if (r.ok) {
        used.add(pick.id);
        n++;
      } else notes.push(`${ROLES[s.role].name}: ${r.error.replace(/_/g, ' ')}`);
    }
    message = `${n} sandbox professional${n === 1 ? '' : 's'} took a seat.${notes.length ? ` Not seated: ${notes.join('; ')}.` : ''}`;
  } else if (step === 'submit') {
    let n = 0;
    const notes: string[] = [];
    for (const s of seats.filter((x) => (x.status === 'taken' || x.status === 'revision') && x.judge_id)) {
      const r = await saveTake(s.judge_id!, s.id, TAKE(s.role, p.name, s.position + 1), true);
      if (r.ok) n++;
      else notes.push(`${ROLES[s.role].name}: ${r.error}`);
    }
    message = `${n} take${n === 1 ? '' : 's'} submitted.${notes.length ? ` ${notes.join(' ')}` : ''}`;
  } else if (step === 'approve') {
    let n = 0;
    const notes: string[] = [];
    for (const s of seats.filter((x) => x.status === 'submitted')) {
      const r = await decideTake(p.owner_id, s.id, { kind: 'approve', ratings: { relevance: 4, specific: 4, actionable: 5, evidence: 4 } });
      if (r.ok) n++;
      else notes.push(r.error);
    }
    const pending = await db.get<{ n: number; c: number }>("SELECT COUNT(*) AS n, COALESCE(SUM(reward_pending), 0) AS c FROM seats WHERE product_id = ? AND reward_pending > 0", [productId]);
    message = `${n} take${n === 1 ? '' : 's'} approved.${Number(pending?.n ?? 0) ? ` ${pending!.n} reward(s), $${(Number(pending!.c) / 100).toFixed(2)}, wait for the balance.` : ''}${notes.length ? ` ${notes.join(' ')}` : ''}`;
  } else if (step === 'raise') {
    const add = opts.raiseCents ?? 5000;
    const prod = await db.get<{ reward_pool_cents: number }>('SELECT reward_pool_cents FROM products WHERE id = ?', [productId]);
    const budget = Number(prod!.reward_pool_cents) + add;
    const feePct = (await getPricing()).feeTiers;
    const { poolCents } = splitBudget(budget, feePct);
    // Keep every seat as is and give the extra to the open (or still working) seats, evenly.
    const fixed = seats.filter((s) => s.status === 'approved' || s.status === 'rejected');
    const flexible = seats.filter((s) => !fixed.includes(s));
    const rest = poolCents - fixed.reduce((a, s) => a + s.reward_cents, 0);
    const base = flexible.reduce((a, s) => a + s.reward_cents, 0);
    const extra = evenSplit(rest - base, flexible.length);
    const r = await adjustSplit(p.owner_id, productId, { budgetCents: budget, seats: [...fixed.map((s) => ({ seatId: s.id, cents: s.reward_cents })), ...flexible.map((s, i) => ({ seatId: s.id, cents: s.reward_cents + extra[i] }))] }, env().rewards.minCents, feePct);
    message = r.ok ? `Team budget raised to $${(budget / 100).toFixed(2)}. Balance due: $${(r.dueCents / 100).toFixed(2)}.` : r.error;
    if (!r.ok) return { ok: false, message };
  } else if (step === 'settle') {
    await db.run('UPDATE products SET deadline_at = ?, extended_at = COALESCE(extended_at, ?) WHERE id = ?', [nowIso(new Date(Date.now() - 1000)), nowIso(), productId]);
    const r = await settleExpiredTables();
    message = `Deadline moved to now and settlement ran: ${r.closed} closed, $${(r.creditedCents / 100).toFixed(2)} back to the client as credit.`;
  } else if (step === 'cancel') {
    const r = await cancelAndRefund(p.owner_id, productId);
    message = r.ok ? `Cancelled. $${(r.refundCents / 100).toFixed(2)} credited and a refund request opened (Admin → Payments).` : r.error;
    if (!r.ok) return { ok: false, message };
  } else {
    return { ok: false, message: 'Unknown step.' };
  }
  await audit(`lab.${step}`, adminId, { productId, message });
  return { ok: true, message };
}

/** Everything in one go: create → pay (deposit or full) → seat → submit → approve → pay balance. */
export async function labRunAll(adminId: string, input: LabCreate): Promise<{ ok: boolean; lines: string[]; productId?: string }> {
  const lines: string[] = [];
  const c = await labCreateTable(adminId, input);
  if (!c.ok) return { ok: false, lines: [c.error] };
  lines.push(`Created a sandbox table with ${input.roles.length} seats and a $${(input.budgetCents / 100).toFixed(2)} budget.`);
  for (const step of ['pay', 'seat', 'submit', 'approve', 'pay'] as LabStep[]) {
    const r = await labStep(adminId, c.id, step);
    lines.push(`${step}: ${r.message}`);
    if (!r.ok && step !== 'pay') return { ok: false, lines, productId: c.id };
  }
  return { ok: true, lines, productId: c.id };
}

/** Removes every sandbox user and table (and with them their seats, takes, orders and ledger rows). */
export async function labReset(adminId: string): Promise<number> {
  const db = await getDb();
  const n = await db.run('DELETE FROM products WHERE is_test = 1');
  await db.run('DELETE FROM users WHERE is_test = 1');
  await audit('lab.reset', adminId, { tables: n });
  return n;
}

export async function isSandboxUser(userId: string): Promise<boolean> {
  const db = await getDb();
  return Boolean(await db.get('SELECT 1 AS x FROM users WHERE id = ? AND is_test = 1', [userId]));
}
