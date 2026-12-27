// The table workspace: who is working (the moth) and in which order, who worked before and who replaced whom,
// time logs for hourly seats, milestones from either side, the private table channel, meetings and the company page.
// Server-only.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { hitRateLimit } from './ratelimit.ts';
import { checkMessage } from './chatFilter.ts';
import { ROLES, seatName, cleanRoleLabel, lensFor, isRole, type RoleKey } from './roles.ts';
import { resetSeatRecord } from './protocol.ts';
import { splitBudget, MIN_SEATS } from './budget.ts';
import { getPricing } from './settings.ts';
import { MILESTONE_MIN_CENTS } from './milestonePay.ts';
import type { ProductRow, SeatRow } from './tables.ts';
import { defaultSkillsSync } from './human/store.ts';

type Ok<T = object> = ({ ok: true } & T) | { ok: false; error: string };
const iso = (d = new Date()) => nowIso(d);

// ---------- membership ----------

export type Member = { id: string; name: string; handle: string; avatarId?: string | null; side: 'client' | 'pro'; role: string; current: boolean };

/** Everyone who belongs to the table: the client, the people seated now, and people who sat before. */
export async function membersOf(productId: string, db?: Db): Promise<Member[]> {
  const d = db ?? (await getDb());
  const p = await d.get<{ owner_id: string }>('SELECT owner_id FROM products WHERE id = ?', [productId]);
  if (!p) return [];
  const owner = await d.get<{ id: string; name: string; handle: string; avatarId: string | null }>('SELECT id, name, handle, avatar_id AS "avatarId" FROM users WHERE id = ?', [p.owner_id]);
  const rows = await d.all<{ id: string; name: string; handle: string; avatar_id: string | null; role: RoleKey; role_label: string; current: number }>(
    `SELECT u.id, u.name, u.handle, u.avatar_id, s.role, s.role_label, MAX(CASE WHEN s.judge_id = u.id THEN 1 ELSE 0 END) AS current
     FROM seat_history h JOIN users u ON u.id = h.user_id JOIN seats s ON s.id = h.seat_id
     WHERE h.product_id = ? GROUP BY u.id, u.name, u.handle, u.avatar_id, s.role, s.role_label`,
    [productId],
  );
  const out: Member[] = owner ? [{ ...owner, side: 'client', role: 'Client', current: true }] : [];
  const seen = new Set(out.map((m) => m.id));
  for (const r of rows.sort((a, b) => Number(b.current) - Number(a.current))) {
    if (seen.has(r.id)) continue;
    seen.add(r.id);
    out.push({ id: r.id, name: r.name, handle: r.handle, avatarId: r.avatar_id, side: 'pro', role: seatName(r), current: Boolean(r.current) });
  }
  return out;
}

export async function isMember(productId: string, userId: string | null, admin = false, db?: Db): Promise<boolean> {
  if (!userId) return false;
  if (admin) return true;
  const d = db ?? (await getDb());
  const p = await d.get<{ owner_id: string }>('SELECT owner_id FROM products WHERE id = ?', [productId]);
  if (!p) return false;
  if (p.owner_id === userId) return true;
  return Boolean(
    (await d.get('SELECT 1 AS x FROM seats WHERE product_id = ? AND judge_id = ?', [productId, userId])) ??
      (await d.get('SELECT 1 AS x FROM seat_history WHERE product_id = ? AND user_id = ?', [productId, userId])),
  );
}

async function ownerOf(db: Db, productId: string): Promise<(ProductRow & { moth_seat_id: string | null; company_name: string }) | undefined> {
  return db.get('SELECT * FROM products WHERE id = ?', [productId]);
}

// ---------- contributor history ----------

export type HistoryOutcome = 'approved' | 'rejected' | 'left' | 'lapsed' | 'removed';

export async function historyStart(db: Db, seatId: string, productId: string, userId: string, now = new Date()): Promise<void> {
  await db.run("UPDATE seat_history SET ended_at = ?, outcome = 'lapsed' WHERE seat_id = ? AND outcome = 'active' AND user_id <> ?", [iso(now), seatId, userId]);
  const open = await db.get("SELECT 1 AS x FROM seat_history WHERE seat_id = ? AND user_id = ? AND outcome = 'active'", [seatId, userId]);
  if (!open) await db.run("INSERT INTO seat_history (id, seat_id, product_id, user_id, started_at, outcome) VALUES (?, ?, ?, ?, ?, 'active')", [randomId(), seatId, productId, userId, iso(now)]);
}

export async function historyEnd(db: Db, seatId: string, userId: string, outcome: HistoryOutcome, now = new Date(), note = ''): Promise<void> {
  await db.run("UPDATE seat_history SET ended_at = ?, outcome = ?, note = ? WHERE seat_id = ? AND user_id = ? AND outcome = 'active'", [iso(now), outcome, note.slice(0, 200), seatId, userId]);
}

export async function systemMessage(db: Db, productId: string, body: string, now = new Date()): Promise<void> {
  await db.run("INSERT INTO table_messages (id, product_id, user_id, kind, body, created_at) VALUES (?, ?, NULL, 'system', ?, ?)", [randomId(), productId, body.slice(0, 400), iso(now)]);
}

// ---------- the board ----------

export type BoardPerson = { userId: string; name: string; handle: string; startedAt: string; endedAt: string | null; outcome: string; minutes: number; replacedBy: string | null };
export type BoardSeat = {
  id: string;
  name: string;
  lens: RoleKey;
  position: number;
  status: string;
  pricing: 'fixed' | 'hourly';
  rewardCents: number;
  hourlyRateCents: number | null;
  current: BoardPerson | null;
  previous: BoardPerson[];
  isMoth: boolean;
  milestonesDone: number;
};
export type Board = { seats: BoardSeat[]; workingIds: string[]; mothSeatId: string | null; mothName: string | null; workOrder: 'parallel' | 'sequential' };

type FlowSeat = Pick<SeatRow, 'id' | 'status' | 'judge_id' | 'position' | 'skipped_at'> & { working_at?: string | null };
const live = (s: FlowSeat) => Boolean(s.judge_id) && ['taken', 'revision', 'submitted'].includes(s.status);

/**
 * Who is working now (the moths, shown in green). Several people can work at the same time: every seat the client
 * put to work. When the client has not put anyone to work, an ordered table's first unfinished seat is working.
 */
export function pickWorking(p: { moth_seat_id?: string | null; work_order: string }, seats: FlowSeat[]): string[] {
  const chosen = seats.filter((s) => live(s) && (s.working_at || s.id === p.moth_seat_id)).map((s) => s.id);
  if (chosen.length) return chosen;
  if (p.work_order === 'sequential') {
    const next = [...seats].sort((a, b) => a.position - b.position).find((s) => !s.skipped_at && s.status !== 'approved');
    return next && live(next) ? [next.id] : [];
  }
  return [];
}

/** Kept for callers that only need one name: the first working seat. */
export function pickMoth(p: { moth_seat_id?: string | null; work_order: string }, seats: FlowSeat[]): string | null {
  return pickWorking(p, seats)[0] ?? null;
}

export async function boardFor(productId: string, opts: { hideNames?: boolean } = {}): Promise<Board | null> {
  const db = await getDb();
  const p = await ownerOf(db, productId);
  if (!p) return null;
  const seats = await db.all<SeatRow & { role_label: string; pricing: 'fixed' | 'hourly'; hourly_rate_cents: number | null }>('SELECT * FROM seats WHERE product_id = ? ORDER BY position', [productId]);
  const hist = await db.all<{ seat_id: string; user_id: string; name: string; handle: string; started_at: string; ended_at: string | null; outcome: string }>(
    'SELECT h.seat_id, h.user_id, u.name, u.handle, h.started_at, h.ended_at, h.outcome FROM seat_history h JOIN users u ON u.id = h.user_id WHERE h.product_id = ? ORDER BY h.started_at ASC',
    [productId],
  );
  const mins = await db.all<{ seat_id: string; user_id: string; m: number }>("SELECT seat_id, user_id, SUM(minutes) AS m FROM time_entries WHERE product_id = ? AND status <> 'rejected' GROUP BY seat_id, user_id", [productId]);
  const minOf = (seat: string, user: string) => Number(mins.find((x) => x.seat_id === seat && x.user_id === user)?.m ?? 0);
  const ms = await db.all<{ seat_id: string; n: number }>("SELECT seat_id, COUNT(*) AS n FROM milestones WHERE product_id = ? AND status = 'approved' AND seat_id IS NOT NULL GROUP BY seat_id", [productId]);
  const working = new Set(pickWorking(p, seats));
  const moth = [...working][0] ?? null;
  const alias = new Map<string, string>();
  const anon = (userId: string, name: string) => {
    if (!opts.hideNames) return name;
    if (!alias.has(userId)) alias.set(userId, `Contributor ${alias.size + 1}`);
    return alias.get(userId)!;
  };
  const out: BoardSeat[] = seats.map((s) => {
    const rows = hist.filter((h) => h.seat_id === s.id);
    const people: BoardPerson[] = rows.map((h, i) => ({
      userId: h.user_id,
      name: anon(h.user_id, h.name),
      handle: opts.hideNames ? '' : h.handle,
      startedAt: h.started_at,
      endedAt: h.ended_at,
      outcome: h.outcome,
      minutes: minOf(s.id, h.user_id),
      replacedBy: rows[i + 1] ? anon(rows[i + 1].user_id, rows[i + 1].name) : null,
    }));
    // The person in the seat: working now, or the one who finished it (approved / rejected / submitted).
    const current = s.judge_id ? ([...people].reverse().find((x) => x.userId === s.judge_id) ?? null) : null;
    return {
      id: s.id,
      name: seatName(s),
      lens: s.role,
      position: s.position,
      status: s.status,
      pricing: s.pricing ?? 'fixed',
      rewardCents: s.reward_cents,
      hourlyRateCents: s.hourly_rate_cents ?? null,
      current,
      previous: people.filter((x) => x !== current),
      isMoth: working.has(s.id),
      milestonesDone: Number(ms.find((x) => x.seat_id === s.id)?.n ?? 0),
    };
  });
  const names = out.filter((s) => s.isMoth && s.current).map((s) => s.current!.name);
  return { seats: out, workingIds: [...working], mothSeatId: moth, mothName: names.length ? names.join(', ') : null, workOrder: p.work_order };
}

// ---------- moth, order, replacing people, adding roles ----------

/** The client puts a seated professional to work (on = true) or pauses them. Several can work at the same time. */
export async function setWorking(ownerId: string, seatId: string, on: boolean, now = new Date(), how = 'the client'): Promise<Ok> {
  const db = await getDb();
  const s = await db.get<SeatRow & { role_label: string }>('SELECT * FROM seats WHERE id = ?', [seatId]);
  const p = s ? await ownerOf(db, s.product_id) : undefined;
  if (!s || !p || p.owner_id !== ownerId) return { ok: false, error: 'Only the client can choose who works now.' };
  if (on && !live(s)) return { ok: false, error: 'Pick a seat where someone is sitting and not finished yet.' };
  await db.run('UPDATE seats SET working_at = ? WHERE id = ?', [on ? iso(now) : null, seatId]);
  if (!on && p.moth_seat_id === seatId) await db.run('UPDATE products SET moth_seat_id = NULL WHERE id = ?', [p.id]);
  if (on && s.judge_id) {
    const who = await db.get<{ name: string }>('SELECT name FROM users WHERE id = ?', [s.judge_id]);
    await systemMessage(db, p.id, `${who?.name ?? 'Someone'} (${seatName(s)}) is working now: chosen by ${how}.`, now);
    await notify(s.judge_id, `You are up at ${p.name}: the client asked you to start working now.`, `/p/${p.slug}/workspace`, db, { email: 'you can start working' });
  }
  return { ok: true };
}

/** Old single-moth API: put one seat to work, or (null) stop everyone the client put to work. */
export async function setMoth(ownerId: string, productId: string, seatId: string | null, now = new Date()): Promise<Ok> {
  if (seatId) return setWorking(ownerId, seatId, true, now);
  const db = await getDb();
  const p = await ownerOf(db, productId);
  if (!p || p.owner_id !== ownerId) return { ok: false, error: 'Only the client can choose who works now.' };
  await db.run('UPDATE seats SET working_at = NULL WHERE product_id = ?', [productId]);
  await db.run('UPDATE products SET moth_seat_id = NULL WHERE id = ?', [productId]);
  return { ok: true };
}

/** Start several people at once. */
export async function startMany(ownerId: string, productId: string, seatIds: string[], now = new Date()): Promise<Ok<{ started: number }>> {
  let started = 0;
  for (const id of [...new Set(seatIds)].slice(0, 200)) {
    const db = await getDb();
    const s = await db.get<{ product_id: string }>('SELECT product_id FROM seats WHERE id = ?', [id]);
    if (!s || s.product_id !== productId) continue;
    const r = await setWorking(ownerId, id, true, now);
    if (r.ok) started++;
  }
  return started ? { ok: true, started } : { ok: false, error: 'Nobody could be started. Pick seated people who have not finished.' };
}

/**
 * Spin the bottle when the client is not sure who should start: picks one seated person who is not working yet.
 * When nobody is seated, it picks an open role to fill first and promotes it. `rand` is injectable for tests.
 */
export async function spinStart(ownerId: string, productId: string, now = new Date(), rand: () => number = Math.random): Promise<Ok<{ seatId: string; kind: 'started' | 'promoted' }>> {
  const db = await getDb();
  const p = await ownerOf(db, productId);
  if (!p || p.owner_id !== ownerId) return { ok: false, error: 'Only the client can spin to choose who starts.' };
  const seats = await db.all<FlowSeat & { role_label: string }>('SELECT * FROM seats WHERE product_id = ? ORDER BY position', [productId]);
  const seated = seats.filter((s) => live(s) && !s.working_at);
  if (seated.length) {
    const pick = seated[Math.floor(rand() * seated.length) % seated.length];
    const r = await setWorking(ownerId, pick.id, true, now, 'spinning the bottle');
    return r.ok ? { ok: true, seatId: pick.id, kind: 'started' } : r;
  }
  const open = seats.filter((s) => s.status === 'open' && !s.skipped_at);
  if (!open.length) return { ok: false, error: 'Everyone seated is already working, and no role is open.' };
  const pick = open[Math.floor(rand() * open.length) % open.length];
  const r = await promoteSeat(ownerId, pick.id, true, now);
  return r.ok ? { ok: true, seatId: pick.id, kind: 'promoted' } : r;
}

/** The client promotes an open role: it is shown on the landing page and in the role market as a vacancy. */
export async function promoteSeat(ownerId: string, seatId: string, on: boolean, now = new Date()): Promise<Ok> {
  const db = await getDb();
  const s = await db.get<SeatRow & { role_label: string }>('SELECT * FROM seats WHERE id = ?', [seatId]);
  const p = s ? await ownerOf(db, s.product_id) : undefined;
  if (!s || !p || p.owner_id !== ownerId) return { ok: false, error: 'Only the client can promote a role.' };
  if (on && s.status !== 'open') return { ok: false, error: 'Only open roles can be promoted.' };
  await db.run('UPDATE seats SET promoted_at = ? WHERE id = ?', [on ? iso(now) : null, seatId]);
  if (on) await systemMessage(db, p.id, `The client is promoting the open ${seatName(s)} role on WhoIsMoth.`, now);
  return { ok: true };
}

export type Vacancy = { seatId: string; role: string; lens: RoleKey; cents: number; hourlyCents: number | null; product: string; slug: string; company: string; logoId: string | null };

/** Promoted open roles on public, approved, open tables, newest first. */
export async function promotedVacancies(limit = 12): Promise<Vacancy[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string; role: RoleKey; role_label: string; reward_cents: number; hourly_rate_cents: number | null; name: string; slug: string; company_name: string; logo_id: string | null }>(
    `SELECT s.id, s.role, s.role_label, s.reward_cents, s.hourly_rate_cents, p.name, p.slug, p.company_name, p.logo_id
     FROM seats s JOIN products p ON p.id = s.product_id
     WHERE s.promoted_at IS NOT NULL AND s.status = 'open' AND p.status = 'open' AND p.visibility = 'public' AND p.is_test = 0 AND p.review_status = 'approved'
     ORDER BY s.promoted_at DESC LIMIT ?`,
    [limit],
  );
  return rows.map((r) => ({ seatId: r.id, role: seatName(r), lens: r.role, cents: Number(r.reward_cents), hourlyCents: r.hourly_rate_cents, product: r.name, slug: r.slug, company: r.company_name, logoId: r.logo_id }));
}

/** The client rearranges the start order. In ordered tables this decides who may start next. */
export async function reorderSeats(ownerId: string, productId: string, orderedIds: string[]): Promise<Ok> {
  const db = await getDb();
  return db.tx(async (t) => {
    const p = await ownerOf(t, productId);
    if (!p || p.owner_id !== ownerId) return { ok: false as const, error: 'Only the client can change the order.' };
    const seats = await t.all<{ id: string }>('SELECT id FROM seats WHERE product_id = ?', [productId]);
    const ids = new Set(seats.map((s) => s.id));
    if (orderedIds.length !== ids.size || orderedIds.some((x) => !ids.has(x)) || new Set(orderedIds).size !== ids.size) return { ok: false as const, error: 'The order must list every seat once.' };
    for (let i = 0; i < orderedIds.length; i++) await t.run('UPDATE seats SET position = ? WHERE id = ?', [500 + i, orderedIds[i]]);
    for (let i = 0; i < orderedIds.length; i++) await t.run('UPDATE seats SET position = ? WHERE id = ?', [i, orderedIds[i]]);
    await systemMessage(t, productId, 'The client changed the start order.');
    return { ok: true as const };
  });
}

/** The client replaces the person in a seat that is not submitted yet. The seat opens again and the board remembers them. */
export async function removeFromSeat(ownerId: string, seatId: string, reason: string, now = new Date()): Promise<Ok> {
  const why = reason.trim();
  if (why.length < 10) return { ok: false, error: 'Say briefly why (at least 10 characters). The person sees it.' };
  const db = await getDb();
  return db.tx(async (t) => {
    const s = await t.get<SeatRow & { role_label: string }>('SELECT * FROM seats WHERE id = ?', [seatId]);
    const p = s ? await ownerOf(t, s.product_id) : undefined;
    if (!s || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (!s.judge_id || !['taken', 'revision'].includes(s.status)) return { ok: false as const, error: 'You can only replace someone who has not submitted. Submitted work goes through approve, revise or reject.' };
    const who = s.judge_id;
    await t.run("UPDATE seats SET status = 'open', judge_id = NULL, via_spin = 0, claimed_at = NULL, hold_expires_at = NULL, terms_accepted_at = NULL, terms_snapshot = '', hold_ms = NULL, working_at = NULL WHERE id = ?", [seatId]);
    await t.run('DELETE FROM takes WHERE seat_id = ?', [seatId]);
    await resetSeatRecord(t, seatId);
    await historyEnd(t, seatId, who, 'removed', now, why);
    if (p.moth_seat_id === seatId) await t.run('UPDATE products SET moth_seat_id = NULL WHERE id = ?', [p.id]);
    const name = await t.get<{ name: string }>('SELECT name FROM users WHERE id = ?', [who]);
    await systemMessage(t, p.id, `${name?.name ?? 'A contributor'} left the ${seatName(s)} seat (replaced by the client). The seat is open again.`, now);
    await notify(who, `The client at ${p.name} opened your ${seatName(s)} seat for someone else: ${why.slice(0, 160)}`, `/p/${p.slug}`, t);
    await audit('seat.removed', ownerId, { seatId, userId: who }, t);
    return { ok: true as const };
  });
}

export type NewSeat = { label: unknown; lens?: unknown; rewardCents?: unknown; pricing?: unknown; hourlyRateCents?: unknown; maxHours?: unknown };

/** Seat pricing from the form: fixed price, or an hourly rate with a cap of maxHours (the cap is the seat budget). */
export function cleanSeatPricing(s: { rewardCents?: unknown; pricing?: unknown; hourlyRateCents?: unknown; maxHours?: unknown }): Ok<{ pricing: 'fixed' | 'hourly'; rewardCents: number; hourlyRateCents: number | null }> {
  if (s.pricing === 'hourly') {
    const rate = Number(s.hourlyRateCents);
    const hours = Number(s.maxHours);
    if (!Number.isInteger(rate) || rate < 500 || rate > 100_000) return { ok: false, error: 'Hourly rates are between $5 and $1,000.' };
    if (!Number.isFinite(hours) || hours < 0.5 || hours > 400) return { ok: false, error: 'Set a cap between half an hour and 400 hours.' };
    return { ok: true, pricing: 'hourly', rewardCents: Math.round(rate * hours), hourlyRateCents: rate };
  }
  const r = Number(s.rewardCents ?? 0);
  if (!Number.isInteger(r) || r < 0) return { ok: false, error: 'Prices must be whole cents.' };
  return { ok: true, pricing: 'fixed', rewardCents: r, hourlyRateCents: null };
}

/** More roles before the table is funded (any number). After funding, roles are added by opening a follow-up table. */
export async function addSeat(ownerId: string, productId: string, input: NewSeat, now = new Date()): Promise<Ok<{ seatId: string }>> {
  const label = cleanRoleLabel(input.label);
  if (!label) return { ok: false, error: 'Name the role (up to 70 characters).' };
  const lens = isRole(input.lens) ? input.lens : lensFor(label);
  const price = cleanSeatPricing(input);
  if (!price.ok) return price;
  if (price.rewardCents < 500) return { ok: false, error: 'Every seat is paid: at least $5.' };
  const db = await getDb();
  const rules = await getPricing();
  return db.tx(async (t) => {
    const p = await ownerOf(t, productId);
    if (!p || p.owner_id !== ownerId) return { ok: false as const, error: 'Only the client can add roles.' };
    // Roles can be added at any time while the project runs. On a paid project the new role's price (plus the
    // service fee) is added to the balance the client still owes; the professional's pay waits until it is covered.
    if (p.status !== 'awaiting_funding' && p.status !== 'open') return { ok: false as const, error: 'Roles can be added while the project is open.' };
    const count = await t.get<{ n: number; maxpos: number | null }>('SELECT COUNT(*) AS n, MAX(position) AS maxpos FROM seats WHERE product_id = ?', [productId]);
    if (Number(count?.n ?? 0) >= rules.maxSeats) return { ok: false as const, error: `This table has the maximum of ${rules.maxSeats} seats.` };
    const id = randomId();
    await t.run("INSERT INTO seats (id, product_id, position, role, reward_cents, status, role_label, pricing, hourly_rate_cents, human_skills) VALUES (?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)", [
      id, productId, Number(count?.maxpos ?? -1) + 1, lens, price.rewardCents, label, price.pricing, price.hourlyRateCents, defaultSkillsSync(label).join('\n'),
    ]);
    const pool = Number(p.reward_pool_cents) + price.rewardCents;
    const priced = splitBudget(pool, rules.feeTiers);
    await t.run('UPDATE products SET reward_pool_cents = ?, fee_cents = ?, budget_cents = ?, updated_at = ? WHERE id = ?', [pool, priced.feeCents, priced.totalCents, iso(now), productId]);
    return { ok: true as const, seatId: id };
  });
}

export async function removeOpenSeat(ownerId: string, seatId: string, now = new Date()): Promise<Ok> {
  const db = await getDb();
  const rules = await getPricing();
  return db.tx(async (t) => {
    const s = await t.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
    const p = s ? await ownerOf(t, s.product_id) : undefined;
    if (!s || !p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (p.status !== 'awaiting_funding' || p.paid_cents > 0 || s.status !== 'open') return { ok: false as const, error: 'Only open seats on an unpaid table can be removed.' };
    const n = await t.get<{ n: number }>('SELECT COUNT(*) AS n FROM seats WHERE product_id = ?', [p.id]);
    if (Number(n?.n ?? 0) <= MIN_SEATS) return { ok: false as const, error: `A table keeps at least ${MIN_SEATS} roles.` };
    await t.run('DELETE FROM seats WHERE id = ?', [seatId]);
    const pool = Number(p.reward_pool_cents) - s.reward_cents;
    const priced = splitBudget(pool, rules.feeTiers);
    await t.run('UPDATE products SET reward_pool_cents = ?, fee_cents = ?, budget_cents = ?, updated_at = ? WHERE id = ?', [pool, priced.feeCents, priced.totalCents, iso(now), p.id]);
    return { ok: true as const };
  });
}

// ---------- time logs ----------

export type TimeEntry = { id: string; seatId: string; userId: string; name: string; minutes: number; date: string; note: string; status: string; cents: number };

export function centsFor(minutes: number, rateCents: number | null): number {
  return rateCents ? Math.round((minutes * rateCents) / 60) : 0;
}

/** What an hourly seat has earned so far: logged and approved time at the seat's rate, capped at the seat budget. */
export async function billedCents(db: Db, seat: Pick<SeatRow, 'id' | 'judge_id' | 'reward_cents'> & { pricing?: string; hourly_rate_cents?: number | null }): Promise<number> {
  if (seat.pricing !== 'hourly' || !seat.hourly_rate_cents || !seat.judge_id) return seat.reward_cents;
  const r = await db.get<{ m: number }>("SELECT COALESCE(SUM(minutes), 0) AS m FROM time_entries WHERE seat_id = ? AND user_id = ? AND status <> 'rejected'", [seat.id, seat.judge_id]);
  return Math.min(seat.reward_cents, centsFor(Number(r?.m ?? 0), seat.hourly_rate_cents));
}

export function parseDuration(hours: unknown, minutes: unknown): number | null {
  const h = Number(hours || 0);
  const m = Number(minutes || 0);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || m < 0) return null;
  const total = Math.round(h * 60 + m);
  return total > 0 && total <= 1440 ? total : null;
}

export async function logTime(userId: string, seatId: string, input: { hours?: unknown; minutes?: unknown; date?: unknown; note?: unknown }, now = new Date()): Promise<Ok<{ cents: number }>> {
  const minutes = parseDuration(input.hours, input.minutes);
  if (!minutes) return { ok: false, error: 'Enter hours and/or minutes (up to 24 hours per entry).' };
  const date = typeof input.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.date) ? input.date : iso(now).slice(0, 10);
  if (date > iso(now).slice(0, 10)) return { ok: false, error: 'You cannot log time in the future.' };
  const note = typeof input.note === 'string' ? input.note.trim().slice(0, 300) : '';
  if (!(await hitRateLimit(`time:${userId}`, 60, 3600, now.getTime())).allowed) return { ok: false, error: 'Too many entries in an hour.' };
  const db = await getDb();
  const s = await db.get<SeatRow & { pricing: string; hourly_rate_cents: number | null; role_label: string }>('SELECT * FROM seats WHERE id = ?', [seatId]);
  if (!s || s.judge_id !== userId) return { ok: false, error: 'You can only log time on your own seat.' };
  if (!['taken', 'revision', 'submitted'].includes(s.status)) return { ok: false, error: 'Time can be logged while you work on the seat.' };
  const day = await db.get<{ m: number }>('SELECT COALESCE(SUM(minutes), 0) AS m FROM time_entries WHERE seat_id = ? AND user_id = ? AND work_date = ?', [seatId, userId, date]);
  if (Number(day?.m ?? 0) + minutes > 1440) return { ok: false, error: 'That would be more than 24 hours on one day.' };
  await db.run('INSERT INTO time_entries (id, seat_id, product_id, user_id, minutes, work_date, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [randomId(), seatId, s.product_id, userId, minutes, date, note, iso(now)]);
  const cents = centsFor(minutes, s.hourly_rate_cents);
  const p = await db.get<{ owner_id: string; name: string; slug: string }>('SELECT owner_id, name, slug FROM products WHERE id = ?', [s.product_id]);
  if (p && s.pricing === 'hourly') await notify(p.owner_id, `${seatName(s)} logged ${Math.floor(minutes / 60)}h ${minutes % 60}m at ${p.name}.`, `/p/${p.slug}/workspace#time`, db);
  return { ok: true, cents };
}

export async function decideTime(ownerId: string, entryId: string, approve: boolean, now = new Date()): Promise<Ok> {
  const db = await getDb();
  const e = await db.get<{ id: string; product_id: string; user_id: string; status: string }>('SELECT id, product_id, user_id, status FROM time_entries WHERE id = ?', [entryId]);
  const p = e ? await db.get<{ owner_id: string; name: string; slug: string }>('SELECT owner_id, name, slug FROM products WHERE id = ?', [e.product_id]) : undefined;
  if (!e || !p || p.owner_id !== ownerId) return { ok: false, error: 'Not found.' };
  await db.run('UPDATE time_entries SET status = ?, decided_at = ? WHERE id = ?', [approve ? 'approved' : 'rejected', iso(now), entryId]);
  if (!approve) await notify(e.user_id, `The client at ${p.name} did not accept one of your time entries. Ask in the table chat if unclear.`, `/p/${p.slug}/workspace#time`, db);
  return { ok: true };
}

export async function deleteTime(userId: string, entryId: string): Promise<Ok> {
  const db = await getDb();
  const n = await db.run("DELETE FROM time_entries WHERE id = ? AND user_id = ? AND status = 'logged'", [entryId, userId]);
  return n ? { ok: true } : { ok: false, error: 'Only your own entries that the client has not decided can be deleted.' };
}

export async function timeFor(productId: string, viewerId: string, isOwnerOrAdmin: boolean): Promise<TimeEntry[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string; seat_id: string; user_id: string; name: string; minutes: number; work_date: string; note: string; status: string; rate: number | null }>(
    `SELECT t.id, t.seat_id, t.user_id, u.name, t.minutes, t.work_date, t.note, t.status, s.hourly_rate_cents AS rate
     FROM time_entries t JOIN users u ON u.id = t.user_id JOIN seats s ON s.id = t.seat_id WHERE t.product_id = ? ORDER BY t.work_date DESC, t.created_at DESC LIMIT 300`,
    [productId],
  );
  return rows
    .filter((r) => isOwnerOrAdmin || r.user_id === viewerId)
    .map((r) => ({ id: r.id, seatId: r.seat_id, userId: r.user_id, name: r.name, minutes: Number(r.minutes), date: r.work_date, note: r.note, status: r.status, cents: centsFor(Number(r.minutes), r.rate) }));
}

/** When a seat is approved, its open time entries count as approved too. */
export async function settleTimeOnApproval(db: Db, seatId: string, now = new Date()): Promise<void> {
  await db.run("UPDATE time_entries SET status = 'approved', decided_at = ? WHERE seat_id = ? AND status = 'logged'", [iso(now), seatId]);
}

// ---------- milestones ----------

export type Milestone = { id: string; seatId: string | null; seatName: string | null; title: string; details: string; dueAt: string | null; amountCents: number; status: string; side: 'client' | 'pro'; by: string };

/** Milestones of a project. Client milestones still waiting for payment are shown only to the client (and admins). */
export async function listMilestones(productId: string, opts: { includeUnpaid?: boolean } = {}): Promise<Milestone[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string; seat_id: string | null; role: RoleKey | null; role_label: string | null; title: string; details: string; due_at: string | null; amount_cents: number; status: string; created_by_side: 'client' | 'pro'; by: string }>(
    `SELECT m.id, m.seat_id, s.role, s.role_label, m.title, m.details, m.due_at, m.amount_cents, m.status, m.created_by_side, u.name AS by
     FROM milestones m JOIN users u ON u.id = m.created_by LEFT JOIN seats s ON s.id = m.seat_id WHERE m.product_id = ? ORDER BY m.position, m.created_at`,
    [productId],
  );
  return rows.filter((r) => opts.includeUnpaid || !(r.status === 'proposed' && r.created_by_side === 'client')).map((r) => ({ id: r.id, seatId: r.seat_id, seatName: r.role ? seatName({ role: r.role, role_label: r.role_label }) : null, title: r.title, details: r.details, dueAt: r.due_at, amountCents: Number(r.amount_cents), status: r.status === 'proposed' && r.created_by_side === 'client' ? 'unpaid' : r.status, side: r.created_by_side, by: r.by }));
}

export async function addMilestone(userId: string, productId: string, input: { title?: unknown; details?: unknown; dueAt?: unknown; amountCents?: unknown; seatId?: unknown }, now = new Date()): Promise<Ok<{ id: string; needsPayment: boolean }>> {
  const title = typeof input.title === 'string' ? input.title.replace(/\s+/g, ' ').trim() : '';
  if (title.length < 3 || title.length > 120) return { ok: false, error: 'Give the milestone a title (3–120 characters).' };
  const details = typeof input.details === 'string' ? input.details.trim().slice(0, 800) : '';
  const due = typeof input.dueAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input.dueAt) ? `${input.dueAt}T23:59:00.000Z` : null;
  const amount = input.amountCents === undefined || input.amountCents === '' ? 0 : Number(input.amountCents);
  if (!Number.isInteger(amount) || amount < 0 || amount > 10_000_000) return { ok: false, error: 'Amounts are whole cents up to $100,000.' };
  if (amount > 0 && amount < MILESTONE_MIN_CENTS) return { ok: false, error: `Paid milestones start at $${MILESTONE_MIN_CENTS / 100}.` };
  if (!(await hitRateLimit(`ms:${userId}`, 40, 3600, now.getTime())).allowed) return { ok: false, error: 'Too many milestones in an hour.' };
  const db = await getDb();
  const p = await ownerOf(db, productId);
  if (!p) return { ok: false, error: 'Not found.' };
  const isClient = p.owner_id === userId;
  const mySeat = await db.get<{ id: string }>('SELECT id FROM seats WHERE product_id = ? AND judge_id = ?', [productId, userId]);
  if (!isClient && !mySeat) return { ok: false, error: 'Only the client and the people at the table can add milestones.' };
  let seatId: string | null = typeof input.seatId === 'string' && input.seatId ? input.seatId : null;
  if (!isClient) seatId = mySeat!.id;
  if (seatId && !(await db.get('SELECT 1 AS x FROM seats WHERE id = ? AND product_id = ?', [seatId, productId]))) return { ok: false, error: 'That seat is not at this table.' };
  // Client milestones are paid: they need a seat and an amount, and wait for payment before the professional sees them.
  if (isClient) {
    if (!seatId) return { ok: false, error: 'Choose the role this milestone is for.' };
    if (amount < MILESTONE_MIN_CENTS) return { ok: false, error: `Milestones are paid: at least $${MILESTONE_MIN_CENTS / 100}.` };
    if (p.status !== 'open') return { ok: false, error: 'Fund the project first. Milestones are paid on running projects.' };
    const st = await db.get<{ status: string }>('SELECT status FROM seats WHERE id = ?', [seatId]);
    if (st && (st.status === 'approved' || st.status === 'rejected')) return { ok: false, error: 'That role is finished. Add the milestone to a role that is still working.' };
  }
  const pos = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM milestones WHERE product_id = ?', [productId]);
  const id = randomId();
  await db.run(
    'INSERT INTO milestones (id, product_id, seat_id, title, details, due_at, amount_cents, status, created_by, created_by_side, position, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [id, productId, seatId, title, details, due, amount, 'proposed', userId, isClient ? 'client' : 'pro', Number(pos?.n ?? 0), iso(now), iso(now)],
  );
  if (!isClient) await systemMessage(db, productId, `A professional proposed a milestone: ${title}`, now);
  if (!isClient) await notify(p.owner_id, `New milestone proposed at ${p.name}: ${title}`, `/p/${p.slug}/workspace#milestones`, db);
  return { ok: true, id, needsPayment: isClient };
}

const MS_MOVES: Record<string, { from: string[]; to: string; who: 'client' | 'pro' | 'either' }> = {
  accept: { from: ['proposed'], to: 'active', who: 'client' },
  decline: { from: ['proposed', 'active', 'submitted'], to: 'declined', who: 'client' },
  submit: { from: ['active'], to: 'submitted', who: 'pro' },
  approve: { from: ['submitted'], to: 'approved', who: 'client' },
  reopen: { from: ['submitted', 'declined'], to: 'active', who: 'client' },
};

export async function moveMilestone(userId: string, id: string, action: string, now = new Date()): Promise<Ok> {
  const move = MS_MOVES[action];
  if (!move) return { ok: false, error: 'Unknown action.' };
  const db = await getDb();
  const m = await db.get<{ id: string; product_id: string; seat_id: string | null; status: string; title: string; amount_cents: number }>('SELECT id, product_id, seat_id, status, title, amount_cents FROM milestones WHERE id = ?', [id]);
  const p = m ? await ownerOf(db, m.product_id) : undefined;
  if (!m || !p) return { ok: false, error: 'Not found.' };
  const isClient = p.owner_id === userId;
  const seat = m.seat_id ? await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [m.seat_id]) : undefined;
  const isPro = Boolean(seat?.judge_id && seat.judge_id === userId) || (!m.seat_id && Boolean(await db.get('SELECT 1 AS x FROM seats WHERE product_id = ? AND judge_id = ?', [p.id, userId])));
  if ((move.who === 'client' && !isClient) || (move.who === 'pro' && !isPro)) return { ok: false, error: move.who === 'client' ? 'Only the client can do that.' : 'Only the professional on this milestone can submit it.' };
  if (!move.from.includes(m.status)) return { ok: false, error: 'That step is not available now.' };
  if (action === 'accept' && Number(m.amount_cents) > 0) return { ok: false, error: 'Pay the milestone to accept it.' };
  await db.run('UPDATE milestones SET status = ?, updated_at = ? WHERE id = ?', [move.to, iso(now), id]);
  await systemMessage(db, p.id, `Milestone "${m.title}" is now ${move.to}.`, now);
  if (move.to === 'submitted') await notify(p.owner_id, `Milestone submitted at ${p.name}: ${m.title}`, `/p/${p.slug}/workspace#milestones`, db, { email: 'milestone submitted' });
  if (seat?.judge_id && (move.to === 'approved' || move.to === 'active' || move.to === 'declined')) await notify(seat.judge_id, `Milestone "${m.title}" at ${p.name} is ${move.to}.`, `/p/${p.slug}/workspace#milestones`, db, { email: `milestone ${move.to}` });
  return { ok: true };
}

// ---------- the private table channel ----------

export type ChatLine = { id: string; kind: 'text' | 'system'; userId: string | null; name: string; handle: string; avatarId: string | null; role: string; side: 'client' | 'pro' | 'system'; body: string; attachmentId: string | null; at: string; mine: boolean };

/** Chat image limits: per person per table per day, on top of the general upload limits. */
export const CHAT_IMAGES_PER_DAY = 15;

export async function listChat(productId: string, viewerId: string, admin: boolean, since: string | null): Promise<Ok<{ messages: ChatLine[]; members: Member[] }>> {
  const db = await getDb();
  if (!(await isMember(productId, viewerId, admin, db))) return { ok: false, error: 'This channel is private to the client and the people at the table.' };
  const members = await membersOf(productId, db);
  const p = await db.get<{ anonymous: number; owner_id: string }>('SELECT anonymous, owner_id FROM products WHERE id = ?', [productId]);
  const rows = await db.all<{ id: string; user_id: string | null; kind: 'text' | 'system'; body: string; created_at: string; name: string | null; handle: string | null; avatar_id: string | null; attachment_id: string | null }>(
    `SELECT m.id, m.user_id, m.kind, m.body, m.created_at, m.attachment_id, u.name, u.handle, u.avatar_id FROM (SELECT * FROM table_messages WHERE product_id = ? ${since ? 'AND created_at > ?' : ''} ORDER BY created_at DESC LIMIT 200) m
     LEFT JOIN users u ON u.id = m.user_id ORDER BY m.created_at ASC`,
    since ? [productId, since] : [productId],
  );
  const byId = new Map(members.map((m) => [m.id, m]));
  return {
    ok: true,
    members,
    messages: rows.map((r) => {
      const m = r.user_id ? byId.get(r.user_id) : undefined;
      const hide = Boolean(p?.anonymous) && r.user_id !== p?.owner_id && r.user_id !== viewerId && !admin && viewerId !== p?.owner_id;
      return {
        id: r.id,
        kind: r.kind,
        userId: r.user_id,
        name: r.kind === 'system' ? 'WhoIsMoth' : hide ? 'Contributor' : (r.name ?? 'Former member'),
        handle: hide ? '' : (r.handle ?? ''),
        avatarId: hide ? null : (r.avatar_id ?? null),
        attachmentId: r.attachment_id ?? null,
        role: r.kind === 'system' ? '' : (m?.role ?? ''),
        side: r.kind === 'system' ? 'system' : (m?.side ?? 'pro'),
        body: r.body,
        at: r.created_at,
        mine: r.user_id === viewerId,
      };
    }),
  };
}

export async function postChat(user: { id: string; name: string }, productId: string, admin: boolean, body: unknown, now = new Date(), attachmentId: string | null = null): Promise<Ok<{ line: ChatLine }>> {
  const db = await getDb();
  if (!(await isMember(productId, user.id, admin, db))) return { ok: false, error: 'This channel is private to the client and the people at the table.' };
  if (!(await hitRateLimit(`tchat:${user.id}`, 8, 15, now.getTime())).allowed) return { ok: false, error: 'You are sending messages very quickly. Wait a few seconds.' };
  if (!(await hitRateLimit(`tchat-h:${user.id}`, 300, 3600, now.getTime())).allowed) return { ok: false, error: 'That is a lot of messages for one hour.' };
  if (attachmentId) {
    const up = await db.get<{ id: string }>("SELECT id FROM uploads WHERE id = ? AND owner_id = ? AND attached = 0 AND purpose = 'chat'", [attachmentId, user.id]);
    if (!up) return { ok: false, error: 'That image is no longer available. Attach it again.' };
    if (!(await hitRateLimit(`tchat-img:${user.id}:${productId}`, CHAT_IMAGES_PER_DAY, 86_400, now.getTime())).allowed) return { ok: false, error: `You can share ${CHAT_IMAGES_PER_DAY} images per table per day.` };
  }
  const last = await db.get<{ body: string }>('SELECT body FROM table_messages WHERE product_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 1', [productId, user.id]);
  const rawText = typeof body === 'string' && body.trim() ? body : attachmentId ? 'Shared an image' : body;
  const check = checkMessage(rawText, attachmentId ? null : (last?.body ?? null), null, 1000);
  if (!check.ok) return { ok: false, error: check.error };
  const id = randomId();
  await db.run("INSERT INTO table_messages (id, product_id, user_id, kind, body, created_at, attachment_id) VALUES (?, ?, ?, 'text', ?, ?, ?)", [id, productId, user.id, check.text, iso(now), attachmentId]);
  if (attachmentId) await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [attachmentId]);
  const members = await membersOf(productId, db);
  const me = members.find((m) => m.id === user.id);
  const av = await db.get<{ avatar_id: string | null }>('SELECT avatar_id FROM users WHERE id = ?', [user.id]);
  return { ok: true, line: { id, kind: 'text', userId: user.id, name: user.name, handle: '', avatarId: av?.avatar_id ?? null, role: me?.role ?? '', side: me?.side ?? 'pro', body: check.text, attachmentId, at: iso(now), mine: true } };
}

// ---------- meetings ----------

export type Meeting = { id: string; title: string; startsAt: string; minutes: number; link: string; agenda: string; by: string; cancelled: boolean };

export async function listMeetings(productId: string): Promise<Meeting[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string; title: string; starts_at: string; minutes: number; link: string; agenda: string; by: string; cancelled_at: string | null }>(
    'SELECT m.id, m.title, m.starts_at, m.minutes, m.link, m.agenda, u.name AS by, m.cancelled_at FROM meetings m JOIN users u ON u.id = m.created_by WHERE m.product_id = ? ORDER BY m.starts_at ASC',
    [productId],
  );
  return rows.map((r) => ({ id: r.id, title: r.title, startsAt: r.starts_at, minutes: Number(r.minutes), link: r.link, agenda: r.agenda, by: r.by, cancelled: Boolean(r.cancelled_at) }));
}

export async function scheduleMeeting(user: { id: string; name: string }, productId: string, admin: boolean, input: { title?: unknown; startsAt?: unknown; minutes?: unknown; link?: unknown; agenda?: unknown }, now = new Date()): Promise<Ok> {
  const db = await getDb();
  if (!(await isMember(productId, user.id, admin, db))) return { ok: false, error: 'Only people at the table can schedule meetings.' };
  const title = typeof input.title === 'string' ? input.title.trim().slice(0, 100) : '';
  if (title.length < 3) return { ok: false, error: 'Give the meeting a title.' };
  const start = typeof input.startsAt === 'string' ? new Date(input.startsAt) : null;
  if (!start || Number.isNaN(start.getTime()) || start.getTime() < now.getTime() - 3_600_000) return { ok: false, error: 'Pick a start time in the future.' };
  const minutes = Number(input.minutes ?? 30);
  if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) return { ok: false, error: 'Meetings last 5 minutes to 8 hours.' };
  const link = typeof input.link === 'string' ? input.link.trim() : '';
  if (link && !/^https:\/\/[^\s<>"]{4,300}$/.test(link)) return { ok: false, error: 'Use an https:// meeting link, or leave it empty to meet in the built-in voice room.' };
  const agenda = typeof input.agenda === 'string' ? input.agenda.trim().slice(0, 800) : '';
  if (!(await hitRateLimit(`meet:${user.id}`, 20, 3600, now.getTime())).allowed) return { ok: false, error: 'Too many meetings in an hour.' };
  await db.run('INSERT INTO meetings (id, product_id, title, starts_at, minutes, link, agenda, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [randomId(), productId, title, iso(start), minutes, link, agenda, user.id, iso(now)]);
  await systemMessage(db, productId, `${user.name} scheduled "${title}" for ${iso(start).slice(0, 16).replace('T', ' ')} UTC.`, now);
  const p = await db.get<{ name: string; slug: string }>('SELECT name, slug FROM products WHERE id = ?', [productId]);
  for (const m of await membersOf(productId, db)) if (m.id !== user.id && m.current) await notify(m.id, `Meeting at ${p?.name}: ${title}, ${iso(start).slice(0, 16).replace('T', ' ')} UTC.`, `/p/${p?.slug}/workspace#meetings`, db);
  return { ok: true };
}

export async function cancelMeeting(userId: string, meetingId: string, admin: boolean, now = new Date()): Promise<Ok> {
  const db = await getDb();
  const m = await db.get<{ product_id: string; created_by: string; title: string }>('SELECT product_id, created_by, title FROM meetings WHERE id = ?', [meetingId]);
  const p = m ? await db.get<{ owner_id: string }>('SELECT owner_id FROM products WHERE id = ?', [m.product_id]) : undefined;
  if (!m || !p || (m.created_by !== userId && p.owner_id !== userId && !admin)) return { ok: false, error: 'Only the organiser or the client can cancel.' };
  await db.run('UPDATE meetings SET cancelled_at = ? WHERE id = ?', [iso(now), meetingId]);
  await systemMessage(db, m.product_id, `Meeting "${m.title}" was cancelled.`, now);
  return { ok: true };
}

// ---------- company ----------

export function companySlug(name: string): string {
  return name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50);
}

export async function setCompany(ownerId: string, productId: string, name: unknown): Promise<Ok> {
  const v = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim() : '';
  if (v.length > 80 || /[<>]|https?:/i.test(v)) return { ok: false, error: 'Company names are up to 80 characters, without links.' };
  const db = await getDb();
  const n = await db.run('UPDATE products SET company_name = ?, updated_at = ? WHERE id = ? AND owner_id = ?', [v, iso(), productId, ownerId]);
  return n ? { ok: true } : { ok: false, error: 'Not found.' };
}

export async function companyTables(slug: string): Promise<{ name: string; logoId: string | null; color: string; tables: { slug: string; name: string; tagline: string; status: string; seats: number; createdAt: string }[] } | null> {
  if (!/^[a-z0-9-]{1,50}$/.test(slug)) return null;
  const db = await getDb();
  const rows = await db.all<{ slug: string; name: string; tagline: string; status: string; company_name: string; logo_id: string | null; brand_color: string; created_at: string; n: number }>(
    `SELECT p.slug, p.name, p.tagline, p.status, p.company_name, p.logo_id, p.brand_color, p.created_at, (SELECT COUNT(*) FROM seats s WHERE s.product_id = p.id) AS n
     FROM products p WHERE p.company_name <> '' AND p.visibility = 'public' AND p.is_test = 0 AND p.status IN ('open', 'closed') ORDER BY p.created_at DESC LIMIT 200`,
  );
  const mine = rows.filter((r) => companySlug(r.company_name) === slug);
  if (!mine.length) return null;
  const withLogo = mine.find((r) => r.logo_id);
  return {
    name: mine[0].company_name,
    logoId: withLogo?.logo_id ?? null,
    color: withLogo?.brand_color ?? '',
    tables: mine.map((r) => ({ slug: r.slug, name: r.name, tagline: r.tagline, status: r.status, seats: Number(r.n), createdAt: r.created_at })),
  };
}

export { ROLES };

// ---------- the brief ----------

/** The client edits the project description and main question at any time. The edit time is shown on the project. */
export async function editBrief(userId: string, productId: string, input: { description?: unknown; question?: unknown }, now = new Date()): Promise<Ok> {
  const clean = (v: unknown, min: number, max: number) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '').slice(0, max + 1);
  const description = clean(input.description, 20, 1500);
  if (description.length < 20 || description.length > 1500) return { ok: false, error: 'The description is 20–1500 characters.' };
  const question = clean(input.question, 8, 240);
  if (question.length < 8 || question.length > 240) return { ok: false, error: 'The main question is 8–240 characters.' };
  if (/\b[\w.+-]+@[\w-]+\.[\w.]+\b/.test(description + question)) return { ok: false, error: 'Keep email addresses out of the brief. Use the table chat.' };
  if (!(await hitRateLimit(`brief:${userId}`, 30, 3600, now.getTime())).allowed) return { ok: false, error: 'Too many edits in an hour.' };
  const db = await getDb();
  const p = await ownerOf(db, productId);
  if (!p || p.owner_id !== userId) return { ok: false, error: 'Only the client can edit the brief.' };
  if (p.status === 'hidden') return { ok: false, error: 'This project is hidden.' };
  await db.run('UPDATE products SET description = ?, question = ?, brief_edited_at = ?, updated_at = ? WHERE id = ?', [description, question, iso(now), iso(now), productId]);
  await systemMessage(db, productId, 'The client edited the project brief.', now);
  return { ok: true };
}
