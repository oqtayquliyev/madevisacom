// Closing out a table's money: unfilled seats become platform credit, an empty table gets one
// automatic extension, refunds void anything still in clearing, and credit can fund the next table.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { ROLES, seatName } from './roles.ts';
import { APPEAL_WINDOW_MS, committedRewards, creditRejected, reverseReward } from './takes.ts';
import { coveredRewards, balanceDue, splitBudget, MIN_BUDGET_CENTS, type FeeTier } from './budget.ts';
import type { ProductRow, SeatRow } from './tables.ts';

export const EXTENSION_MS = 3 * 86_400_000;

export async function creditBalance(userId: string, tx?: Db): Promise<number> {
  const db = tx ?? (await getDb());
  const r = await db.get<{ total: number }>('SELECT SUM(amount_cents) AS total FROM credit_entries WHERE user_id = ?', [userId]);
  return Number(r?.total ?? 0);
}

export interface CreditRow {
  id: string;
  amount_cents: number;
  kind: string;
  memo: string;
  created_at: string;
}

export async function creditHistory(userId: string, limit = 50): Promise<CreditRow[]> {
  const db = await getDb();
  return db.all<CreditRow>('SELECT id, amount_cents, kind, memo, created_at FROM credit_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT ?', [userId, limit]);
}

/**
 * One automatic extension: a table that reaches its deadline with open seats and no one holding them
 * gets three more days, once. Runs before settlement so the creator's money is not released early.
 */
export async function extendEmptyTables(now = new Date()): Promise<number> {
  const db = await getDb();
  const rows = await db.all<ProductRow>("SELECT * FROM products WHERE status = 'open' AND extended_at IS NULL AND deadline_at <= ?", [nowIso(now)]);
  let n = 0;
  for (const p of rows) {
    const seats = await db.all<SeatRow>('SELECT * FROM seats WHERE product_id = ?', [p.id]);
    const open = seats.filter((s) => s.status === 'open' || (s.status === 'taken' && s.hold_expires_at && s.hold_expires_at <= nowIso(now)));
    const taken = seats.filter((s) => s.status !== 'open' && !open.includes(s));
    if (!open.length || taken.length > 0) continue;
    const until = nowIso(new Date(now.getTime() + EXTENSION_MS));
    const changed = await db.run("UPDATE products SET deadline_at = ?, extended_at = ?, updated_at = ? WHERE id = ? AND extended_at IS NULL", [until, nowIso(now), nowIso(now), p.id]);
    if (changed) {
      n++;
      await notify(p.owner_id, `${p.name} had no reviewers by its deadline, so we extended it by 3 days. This happens once.`, `/p/${p.slug}`, db);
    }
  }
  return n;
}

/**
 * Closes tables past their deadline and returns the money for seats nobody filled as platform credit.
 * A seat counts as filled when a reviewer submitted work for it. Seats rejected for good (appeal window gone,
 * or the rejection upheld) also return to the creator. Safe to run repeatedly.
 */
export async function settleExpiredTables(now = new Date()): Promise<{ closed: number; creditedCents: number }> {
  const db = await getDb();
  const iso = nowIso(now);
  const closed = await db.run("UPDATE products SET status = 'closed', updated_at = ? WHERE status = 'open' AND deadline_at <= ?", [iso, iso]);
  const tables = await db.all<ProductRow>("SELECT * FROM products WHERE funded_at IS NOT NULL AND settled_at IS NULL AND status = 'closed' AND deadline_at <= ?", [iso]);
  let credited = 0;
  for (const p of tables) {
    credited += await db.tx(async (t) => {
      const seats = await t.all<SeatRow>('SELECT * FROM seats WHERE product_id = ?', [p.id]);
      // Only money actually received comes back: with a deposit, unfilled seats may never have been paid for.
      const covered = coveredRewards(Number(p.paid_cents ?? 0), Number(p.budget_cents) || p.reward_pool_cents + p.fee_cents, p.reward_pool_cents);
      const credited = await t.get<{ total: number }>("SELECT COALESCE(SUM(amount_cents), 0) AS total FROM credit_entries WHERE product_id = ? AND amount_cents > 0", [p.id]);
      const pendingSum = seats.reduce((a, x) => a + Number(x.reward_pending ?? 0), 0);
      let room = Math.max(0, covered - (await committedRewards(t, p.id)) - pendingSum - Number(credited?.total ?? 0));
      let sum = 0;
      let unresolved = 0;
      for (const s of seats) {
        const lapsed = s.status === 'open' || (s.status === 'taken' && (!s.hold_expires_at || s.hold_expires_at <= iso));
        if (lapsed) {
          const back = Math.min(s.reward_cents, room);
          if (back > 0) {
            const n = await t.run(
              `INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'unfilled', ?, ?, ?, ?)
               ON CONFLICT (kind, seat_id) DO NOTHING`,
              [randomId(), p.owner_id, back, p.id, s.id, `Unfilled ${seatName(s)} seat · ${p.name}`, iso],
            );
            if (n) {
              sum += back;
              room -= back;
            }
          }
        } else if (s.status === 'rejected') {
          const d = await t.get<{ status: string }>('SELECT status FROM disputes WHERE seat_id = ?', [s.id]);
          const windowOver = s.decided_at ? new Date(s.decided_at).getTime() + APPEAL_WINDOW_MS <= now.getTime() : true;
          if (d ? d.status === 'upheld' : windowOver) {
            if (s.reward_cents > 0) {
              const before = await creditBalance(p.owner_id, t);
              await creditRejected(t, s, now);
              sum += (await creditBalance(p.owner_id, t)) - before;
            }
          } else unresolved++;
        } else if (['taken', 'submitted', 'revision'].includes(s.status)) unresolved++;
      }
      if (!unresolved) await t.run('UPDATE products SET settled_at = ? WHERE id = ?', [iso, p.id]);
      if (sum > 0) await notify(p.owner_id, `${(sum / 100).toFixed(2)} USD from unfilled or rejected seats at ${p.name} was added to your platform credit.`, '/earnings', t);
      return sum;
    });
  }
  return { closed, creditedCents: credited };
}

/** A refunded order: everything still in clearing is voided. Cleared rewards stay with reviewers and are flagged for an admin. */
export async function voidTableRewards(productId: string, memo: string, now = new Date(), tx?: Db): Promise<{ voidedCents: number; clearedSeats: number }> {
  const run = async (db: Db) => {
    const seats = await db.all<{ id: string }>("SELECT id FROM seats WHERE product_id = ? AND status = 'approved'", [productId]);
    let voided = 0;
    let cleared = 0;
    for (const s of seats) {
      const v = await reverseReward(db, s.id, memo, now, { onlyUncleared: true });
      if (v) voided += v;
      else {
        const r = await db.get('SELECT 1 AS x FROM ledger_entries WHERE seat_id = ? AND kind = ?', [s.id, 'reward']);
        const rev = await db.get('SELECT 1 AS x FROM ledger_entries WHERE seat_id = ? AND kind = ?', [s.id, 'reversal']);
        if (r && !rev) cleared++;
      }
    }
    if (voided || cleared) await audit('table.rewards_voided', null, { productId, voided, cleared }, db);
    return { voidedCents: voided, clearedSeats: cleared };
  };
  return tx ? run(tx) : (await getDb()).tx(run);
}

// ---------- using credit ----------

/** Pays what is due on a table (the opening payment or the balance) from platform credit, when the credit covers it. */
export async function fundWithCredit(userId: string, productId: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const p = await db.get<ProductRow>('SELECT * FROM products WHERE id = ?', [productId]);
    if (!p || p.owner_id !== userId) return { ok: false as const, error: 'Not found.' };
    const budget = Number(p.budget_cents) || p.reward_pool_cents + p.fee_cents;
    const due = balanceDue(budget, Number(p.paid_cents ?? 0));
    if (p.status === 'hidden' || due <= 0) return { ok: false as const, error: 'Nothing is due on this table.' };
    const bal = await creditBalance(userId, db);
    // Pay everything that is due when the balance covers it, otherwise at least the next payment (the deposit).
    const { nextPayment } = await import('./payments.ts');
    const next = nextPayment(p);
    const cost = bal >= due ? due : next && bal >= next.amountCents ? next.amountCents : 0;
    if (!cost) return { ok: false as const, error: `Your balance is ${(bal / 100).toFixed(2)} USD; this table needs ${((next?.amountCents ?? due) / 100).toFixed(2)} USD.` };
    const n = await db.run(
      `INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'spent', ?, NULL, ?, ?)`,
      [randomId(), userId, -cost, p.id, `Paid ${p.name} from credit`, nowIso(now)],
    );
    if (!n) return { ok: false as const, error: 'Could not use your credit.' };
    await db.run('UPDATE products SET paid_cents = paid_cents + ?, updated_at = ? WHERE id = ?', [cost, nowIso(now), p.id]);
    await db.run("UPDATE products SET status = 'open', funded_at = ?, updated_at = ? WHERE id = ? AND status = 'awaiting_funding'", [nowIso(now), nowIso(now), p.id]);
    const { releasePendingRewards } = await import('./payments.ts');
    await releasePendingRewards(db, p.id, now);
    await audit('table.funded_by_credit', userId, { productId: p.id, cost }, db);
    return { ok: true as const };
  });
}

// ---------- the client changes the budget and the split ----------

export interface SplitInput {
  budgetCents: number;
  seats: { seatId: string; cents: number }[];
}

/**
 * The client re-divides the budget, or raises / lowers it. Rules that keep it fair to people already working:
 * a seat someone accepted can be raised but not lowered; approved and rejected seats are final; every seat pays
 * at least the minimum; the seats add up to the team's share of the budget. A higher budget adds to the balance due
 * (paid by the client later, at least $25 at a time); money already paid beyond a lower budget becomes platform credit.
 */
export async function adjustSplit(ownerId: string, productId: string, input: SplitInput, minSeatCents: number, feePercent: number | FeeTier[], now = new Date()): Promise<{ ok: true; dueCents: number; creditedCents: number } | { ok: false; error: string }> {
  if (!Number.isInteger(input.budgetCents) || input.budgetCents < MIN_BUDGET_CENTS) return { ok: false, error: `The minimum budget is $${MIN_BUDGET_CENTS / 100}.` };
  return (await getDb()).tx(async (db) => {
    const p = await db.get<ProductRow>('SELECT * FROM products WHERE id = ?', [productId]);
    if (!p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (p.status === 'hidden' || p.settled_at) return { ok: false as const, error: 'This table is settled; its budget can no longer change.' };
    const seats = await db.all<SeatRow>('SELECT * FROM seats WHERE product_id = ? ORDER BY position', [productId]);
    const want = new Map(input.seats.map((x) => [x.seatId, Math.round(Number(x.cents))]));
    const { poolCents, feeCents, totalCents } = splitBudget(input.budgetCents, feePercent);
    let total = 0;
    const changes: { id: string; cents: number }[] = [];
    for (const seat of seats) {
      const next = want.has(seat.id) ? want.get(seat.id)! : seat.reward_cents;
      if (!Number.isInteger(next) || next < 0) return { ok: false as const, error: 'Amounts must be whole cents.' };
      const final = seat.status === 'approved' || seat.status === 'rejected';
      if (final && next !== seat.reward_cents) return { ok: false as const, error: `The ${seatName(seat)} seat is already decided; its amount is final.` };
      const committed = seat.status !== 'open' && !(seat.status === 'taken' && seat.hold_expires_at && seat.hold_expires_at <= nowIso(now));
      if (committed && next < seat.reward_cents) return { ok: false as const, error: `Someone accepted the ${seatName(seat)} seat at ${(seat.reward_cents / 100).toFixed(2)} USD. You can raise it, not lower it.` };
      if (!final && next < minSeatCents) return { ok: false as const, error: `Every seat pays at least ${(minSeatCents / 100).toFixed(2)} USD.` };
      total += next;
      if (next !== seat.reward_cents) changes.push({ id: seat.id, cents: next });
    }
    if (total !== poolCents) return { ok: false as const, error: `The seats add up to ${(total / 100).toFixed(2)} USD, but the budget is ${(poolCents / 100).toFixed(2)} USD.` };
    const paid = Number(p.paid_cents ?? 0);
    const due = balanceDue(totalCents, paid);
    if (due > 0 && due < MIN_BUDGET_CENTS && paid > 0) return { ok: false as const, error: `Payments are at least $${MIN_BUDGET_CENTS / 100}. Raise the budget by at least that much, or keep it as it is.` };
    const surplus = Math.max(0, paid - totalCents);
    for (const c of changes) await db.run('UPDATE seats SET reward_cents = ? WHERE id = ?', [c.cents, c.id]);
    await db.run('UPDATE products SET budget_cents = ?, reward_pool_cents = ?, fee_cents = ?, paid_cents = ?, deposit_cents = CASE WHEN paid_cents = 0 THEN 0 ELSE deposit_cents END, updated_at = ? WHERE id = ?', [
      totalCents,
      poolCents,
      feeCents,
      paid - surplus,
      nowIso(now),
      productId,
    ]);
    if (surplus > 0) {
      await db.run(`INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'budget_cut', ?, NULL, ?, ?)`, [
        randomId(),
        ownerId,
        surplus,
        productId,
        `Budget lowered · ${p.name}`,
        nowIso(now),
      ]);
    }
    for (const c of changes) {
      const seat = seats.find((x) => x.id === c.id)!;
      if (seat.judge_id && c.cents > seat.reward_cents) await notify(seat.judge_id, `${p.name} raised your seat to ${(c.cents / 100).toFixed(2)} USD.`, `/seat/${seat.id}`, db);
    }
    const { releasePendingRewards } = await import('./payments.ts');
    await releasePendingRewards(db, productId, now);
    await audit('table.split_adjusted', ownerId, { productId, budgetCents: input.budgetCents, totalCents, changes: changes.length, surplus }, db);
    return { ok: true as const, dueCents: due, creditedCents: surplus };
  });
}

/**
 * Nobody sat down (or the client changed their mind before anyone did): close the table and give back everything paid.
 * The money goes to platform credit and a cash refund request is opened for it automatically.
 */
export async function cancelAndRefund(ownerId: string, productId: string, now = new Date()): Promise<{ ok: true; refundCents: number } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const p = await db.get<ProductRow>('SELECT * FROM products WHERE id = ?', [productId]);
    if (!p || p.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (p.settled_at) return { ok: false as const, error: 'This table is already settled.' };
    const busy = await db.get<{ n: number }>(
      "SELECT COUNT(*) AS n FROM seats WHERE product_id = ? AND (status IN ('submitted','revision','approved','rejected') OR (status = 'taken' AND hold_expires_at > ?))",
      [productId, nowIso(now)],
    );
    if (Number(busy?.n ?? 0) > 0) return { ok: false as const, error: 'Someone is already working at this table. Close it to new people instead; unfilled seats come back as credit after the deadline.' };
    const paid = Number(p.paid_cents ?? 0);
    await db.run("UPDATE products SET status = 'closed', settled_at = ?, updated_at = ? WHERE id = ?", [nowIso(now), nowIso(now), productId]);
    if (paid > 0) {
      await db.run(`INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'cancelled', ?, NULL, ?, ?)`, [
        randomId(),
        ownerId,
        paid,
        productId,
        `Table cancelled before anyone started · ${p.name}`,
        nowIso(now),
      ]);
      await db.run('INSERT INTO refund_requests (id, user_id, amount_cents, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
        randomId(),
        ownerId,
        paid,
        'open',
        `Automatic: ${p.name} was cancelled before anyone was hired.`,
        nowIso(now),
      ]);
    }
    await audit('table.cancelled', ownerId, { productId, refundCents: paid }, db);
    return { ok: true as const, refundCents: paid };
  });
}

// ---------- cash refund of credit ----------

export async function requestCashRefund(userId: string, amountCents: number, note: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isInteger(amountCents) || amountCents <= 0) return { ok: false, error: 'Enter an amount greater than zero.' };
  return (await getDb()).tx(async (db) => {
    const bal = await creditBalance(userId, db);
    const open = await db.get<{ total: number }>("SELECT SUM(amount_cents) AS total FROM refund_requests WHERE user_id = ? AND status = 'open'", [userId]);
    if (amountCents > bal - Number(open?.total ?? 0)) return { ok: false as const, error: `You have ${((bal - Number(open?.total ?? 0)) / 100).toFixed(2)} USD of credit available to refund.` };
    await db.run('INSERT INTO refund_requests (id, user_id, amount_cents, status, note, created_at) VALUES (?, ?, ?, ?, ?, ?)', [randomId(), userId, amountCents, 'open', note.trim().slice(0, 500), nowIso(now)]);
    return { ok: true as const };
  });
}

/** An admin sent the cash back through the payment provider and records it here. */
export async function resolveRefund(adminId: string, id: string, approve: boolean, resolution: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const r = await db.get<{ id: string; user_id: string; amount_cents: number; status: string }>('SELECT id, user_id, amount_cents, status FROM refund_requests WHERE id = ?', [id]);
    if (!r || r.status !== 'open') return { ok: false as const, error: 'This request is not open.' };
    await db.run('UPDATE refund_requests SET status = ?, resolution = ?, resolved_by = ?, resolved_at = ? WHERE id = ?', [approve ? 'refunded' : 'declined', resolution.trim().slice(0, 500), adminId, nowIso(now), id]);
    if (approve) {
      await db.run(`INSERT INTO credit_entries (id, user_id, amount_cents, kind, memo, created_at) VALUES (?, ?, ?, 'cash_refund', ?, ?)`, [randomId(), r.user_id, -Number(r.amount_cents), 'Refunded to your original payment method', nowIso(now)]);
    }
    await notify(r.user_id, approve ? `Your refund of ${(Number(r.amount_cents) / 100).toFixed(2)} USD was sent.` : 'Your refund request was declined. See the note on your earnings page.', '/earnings', db);
    await audit('refund.resolved', adminId, { id, approve }, db);
    return { ok: true as const };
  });
}

export async function openRefundRequests(): Promise<{ id: string; user_id: string; name: string; email: string; amount_cents: number; note: string; created_at: string }[]> {
  const db = await getDb();
  return db.all("SELECT r.id, r.user_id, u.name, u.email, r.amount_cents, r.note, r.created_at FROM refund_requests r JOIN users u ON u.id = r.user_id WHERE r.status = 'open' ORDER BY r.created_at");
}
