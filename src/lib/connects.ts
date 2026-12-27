// Connects, like on Upwork: every user has 60 per monthly cycle and each application (a seat request or taking an
// open seat) uses 1. The balance tops back up to 60 at the start of every cycle (unused Connects do not pile up).
// Cycles start on the day of the month the person registered. Derived from records that already exist
// (seat_requests, seat_history), so there is no balance to drift out of sync.
import { getDb, type Db } from './db.ts';

export const MONTHLY_CONNECTS = 60;
export const CONNECTS_PER_APPLICATION = 1;

export function monthStart(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
}

export function nextReset(now = new Date()): string {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)).toISOString();
}

/** The current cycle for someone who registered on `registeredAt`: it starts on their sign-up day each month
 * (the last day of shorter months when that day does not exist). */
export function cycleFor(registeredAt: string | null | undefined, now = new Date()): { start: string; end: string } {
  const reg = registeredAt ? new Date(registeredAt) : null;
  if (!reg || Number.isNaN(reg.getTime())) return { start: monthStart(now), end: nextReset(now) };
  const day = reg.getUTCDate();
  const at = (y: number, m: number) => {
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return new Date(Date.UTC(y, m, Math.min(day, last)));
  };
  let start = at(now.getUTCFullYear(), now.getUTCMonth());
  if (start > now) start = at(now.getUTCFullYear(), now.getUTCMonth() - 1);
  if (start < reg) start = new Date(reg);
  const end = at(start.getUTCFullYear(), start.getUTCMonth() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

export interface Connects {
  total: number;
  used: number;
  left: number;
  resetsAt: string;
}

export async function connectsFor(userId: string, now = new Date(), tx?: Db): Promise<Connects> {
  const db = tx ?? (await getDb());
  const u = await db.get<{ created_at: string }>('SELECT created_at FROM users WHERE id = ?', [userId]);
  const cycle = cycleFor(u?.created_at, now);
  const since = cycle.start;
  const req = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM seat_requests WHERE user_id = ? AND created_at >= ?', [userId, since]);
  // Seats taken directly (not through an approved request, which already used a connect).
  const direct = await db.get<{ n: number }>(
    `SELECT COUNT(*) AS n FROM seat_history h JOIN products p ON p.id = h.product_id
     WHERE h.user_id = ? AND h.started_at >= ? AND p.is_test = 0
       AND NOT EXISTS (SELECT 1 FROM seat_requests r WHERE r.seat_id = h.seat_id AND r.user_id = h.user_id)`,
    [userId, since],
  );
  const used = (Number(req?.n ?? 0) + Number(direct?.n ?? 0)) * CONNECTS_PER_APPLICATION;
  return { total: MONTHLY_CONNECTS, used, left: Math.max(0, MONTHLY_CONNECTS - used), resetsAt: cycle.end };
}

export async function hasConnects(userId: string, now = new Date(), tx?: Db): Promise<boolean> {
  return (await connectsFor(userId, now, tx)).left >= CONNECTS_PER_APPLICATION;
}
