// Numbers for the dashboard: money over a period (daily buckets) and the money activity list.
import { getDb } from './db.ts';

export const RANGES = { '7d': 7, '30d': 30, '90d': 90, '12m': 365 } as const;
export type RangeKey = keyof typeof RANGES;
export const RANGE_LABEL: Record<RangeKey, string> = { '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days', '12m': 'Last 12 months' };

export function isRange(v: unknown): v is RangeKey {
  return typeof v === 'string' && v in RANGES;
}

export interface MoneyEvent {
  at: string;
  cents: number;
  label: string;
  dir: 'in' | 'out';
}

/** Money that came in (approved work) and went out (project payments, payouts) for one person. */
export async function moneyEvents(userId: string, since: string): Promise<MoneyEvent[]> {
  const db = await getDb();
  const ledger = await db.all<{ kind: string; amount_cents: number; memo: string; created_at: string }>(
    'SELECT kind, amount_cents, memo, created_at FROM ledger_entries WHERE user_id = ? AND created_at >= ? ORDER BY created_at DESC',
    [userId, since],
  );
  const orders = await db.all<{ amount_cents: number; paid_at: string; name: string }>(
    "SELECT o.amount_cents, o.paid_at, p.name FROM orders o JOIN products p ON p.id = o.product_id WHERE p.owner_id = ? AND o.status = 'paid' AND o.is_test = 0 AND o.paid_at >= ? ORDER BY o.paid_at DESC",
    [userId, since],
  );
  const out: MoneyEvent[] = [];
  for (const l of ledger) {
    if (l.kind === 'reward' || l.kind === 'payout_return') out.push({ at: l.created_at, cents: Math.abs(l.amount_cents), label: l.memo || (l.kind === 'reward' ? 'Approved work' : 'Payout returned'), dir: 'in' });
    else if (l.kind === 'payout') out.push({ at: l.created_at, cents: Math.abs(l.amount_cents), label: l.memo || 'Payout', dir: 'out' });
    else if (l.kind === 'reversal') out.push({ at: l.created_at, cents: Math.abs(l.amount_cents), label: l.memo || 'Reversal', dir: 'out' });
  }
  for (const o of orders) out.push({ at: o.paid_at, cents: o.amount_cents, label: `Payment for ${o.name}`, dir: 'out' });
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

/** Daily totals for this period and the one before it, for the chart. */
export function series(events: MoneyEvent[], dir: 'in' | 'out', days: number, now = new Date()): { current: number[]; previous: number[]; labels: string[] } {
  const day = 86_400_000;
  const end = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) + day;
  const bucket = days > 120 ? 30 : days > 45 ? 7 : 1;
  const n = Math.ceil(days / bucket);
  const current = new Array(n).fill(0);
  const previous = new Array(n).fill(0);
  for (const e of events) {
    if (e.dir !== dir) continue;
    const age = Math.floor((end - Date.parse(e.at)) / day);
    if (age < 0) continue;
    const i = Math.floor(age / bucket);
    if (i < n) current[n - 1 - i] += e.cents;
    else if (i < 2 * n) previous[2 * n - 1 - i] += e.cents;
  }
  const labels = Array.from({ length: n }, (_, i) => new Date(end - (n - i) * bucket * day).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
  return { current, previous, labels };
}
