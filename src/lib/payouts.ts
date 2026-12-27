// Payout workflow. Rewards are paid by hand, once a week, from a CSV an admin exports.
// Rules enforced here: a minimum amount, a payout method on file, a legal name and country before the
// first payout, no payouts to sanctioned countries, and a second admin for large amounts.
import { trustFor } from './trust.ts';
import { getDb, nowIso } from './db.ts';
import { randomId, readSecret } from './crypto.ts';
import { env } from './env.ts';
import { audit } from './audit.ts';
import { notify } from './notify.ts';
import { balances, recordPayout } from './takes.ts';
import { requireTotp } from './totp.ts';

/** Countries we cannot send money to. Kept short and explicit; counsel should review it before launch. */
export const BLOCKED_COUNTRIES = ['KP', 'IR', 'SY', 'CU'];

/** Payouts go out on Fridays. */
export function nextPayoutDate(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  // Strictly after today, so the date shown is always one that can still be met.
  d.setUTCDate(d.getUTCDate() + (((5 - d.getUTCDay() + 7) % 7) || 7));
  return d.toISOString().slice(0, 10);
}

export interface PayableRow {
  id: string;
  name: string;
  handle: string;
  email: string;
  payout_method: string | null;
  payout_details: string | null;
  legal_name: string | null;
  country: string | null;
  availableCents: number;
  clearingCents: number;
  blocked: string | null;
}

export async function payables(now = new Date()): Promise<PayableRow[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string; name: string; handle: string; email: string; payout_method: string | null; payout_details: string | null; legal_name: string | null; country: string | null }>(
    'SELECT DISTINCT u.id, u.name, u.handle, u.email, u.payout_method, u.payout_details, u.legal_name, u.country FROM users u JOIN ledger_entries l ON l.user_id = u.id ORDER BY u.handle',
  );
  const out: PayableRow[] = [];
  for (const r of rows) {
    const b = await balances(r.id, now);
    out.push({ ...r, payout_details: readSecret(r.payout_details), availableCents: b.availableCents, clearingCents: b.clearingCents, blocked: await blockReason(r.id, now) });
  }
  return out;
}

/** How much more can be paid to this person in the rolling 7 days, by trust level. null = no cap. */
export async function payoutRoom(userId: string, now = new Date()): Promise<number | null> {
  const cap = (await trustFor(userId, now)).limits.weeklyPayoutCents;
  if (cap === null) return null;
  const db = await getDb();
  const r = await db.get<{ total: number }>("SELECT SUM(amount_cents) AS total FROM payouts WHERE user_id = ? AND status = 'sent' AND created_at >= ?", [userId, nowIso(new Date(now.getTime() - 7 * 86_400_000))]);
  const pending = await db.get<{ total: number }>("SELECT SUM(amount_cents) AS total FROM payout_requests WHERE user_id = ? AND status = 'pending'", [userId]);
  return Math.max(0, cap - Number(r?.total ?? 0) - Number(pending?.total ?? 0));
}

/** Why this person cannot be paid right now, or null. */
export async function blockReason(userId: string, _now = new Date()): Promise<string | null> {
  const db = await getDb();
  const u = await db.get<{ payout_method: string | null; payout_details: string | null; legal_name: string | null; country: string | null }>('SELECT payout_method, payout_details, legal_name, country FROM users WHERE id = ?', [userId]);
  if (!u?.payout_method || !u.payout_details) return 'No payout method saved.';
  if (!u.legal_name || !u.country) return 'Legal name and country are required before the first payout.';
  if (BLOCKED_COUNTRIES.includes(u.country)) return 'We cannot send payouts to this country.';
  if (env().taxInfoRequired) {
    const t = await db.get<{ tax_signed_at: string | null }>('SELECT tax_signed_at FROM users WHERE id = ?', [userId]);
    if (!t?.tax_signed_at) return 'Tax information (W-9 or W-8BEN) is missing. Payouts are on hold until it is complete.';
  }
  return null;
}

export type PayoutOutcome = { ok: true; status: 'sent' | 'needs_approval'; id: string } | { ok: false; error: string };

/** Admin sends a payout (after paying it by hand). Large amounts wait for a second admin. */
export async function submitPayout(adminId: string, userId: string, amountCents: number, method: string, reference: string, note: string, totp: unknown, now = new Date()): Promise<PayoutOutcome> {
  const e = env();
  const code = await requireTotp(adminId, totp);
  if (!code.ok) return code;
  if (!Number.isInteger(amountCents) || amountCents < e.payoutMinCents) return { ok: false, error: `The minimum payout is ${(e.payoutMinCents / 100).toFixed(2)} USD.` };
  const why = await blockReason(userId, now);
  if (why) return { ok: false, error: why };
  const b = await balances(userId, now);
  if (amountCents > b.availableCents) return { ok: false, error: `The payable balance is only ${(b.availableCents / 100).toFixed(2)} USD.` };
  const room = await payoutRoom(userId, now);
  if (room !== null && amountCents > room) return { ok: false, error: `This person's level allows ${(room / 100).toFixed(2)} USD more in the next 7 days. The rest stays payable and goes out later.` };
  if (amountCents >= e.payoutApprovalCents) {
    const id = randomId();
    const db = await getDb();
    await db.run(
      "INSERT INTO payout_requests (id, user_id, amount_cents, method, reference, note, status, requested_by, created_at) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?)",
      [id, userId, amountCents, method.trim().slice(0, 40), reference.trim().slice(0, 120), note.trim().slice(0, 500), adminId, nowIso(now)],
    );
    await audit('payout.requested', adminId, { requestId: id, userId, amountCents }, db);
    return { ok: true, status: 'needs_approval', id };
  }
  const r = await recordPayout(adminId, userId, amountCents, method, reference, note, now);
  return r.ok ? { ok: true, status: 'sent', id: r.id } : r;
}

/** A different admin approves a large payout. The requester cannot approve their own. */
export async function approvePayoutRequest(approverId: string, requestId: string, approve: boolean, totp: unknown, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const code = await requireTotp(approverId, totp);
  if (!code.ok) return code;
  const db = await getDb();
  const r = await db.get<{ id: string; user_id: string; amount_cents: number; method: string; reference: string; note: string; status: string; requested_by: string }>('SELECT * FROM payout_requests WHERE id = ?', [requestId]);
  if (!r || r.status !== 'pending') return { ok: false, error: 'This request is not pending.' };
  if (r.requested_by === approverId) return { ok: false, error: 'A second admin has to approve this payout.' };
  if (!approve) {
    await db.run("UPDATE payout_requests SET status = 'rejected', approved_by = ?, decided_at = ? WHERE id = ?", [approverId, nowIso(now), requestId]);
    await audit('payout.request_rejected', approverId, { requestId }, db);
    return { ok: true };
  }
  const paid = await recordPayout(approverId, r.user_id, Number(r.amount_cents), r.method, r.reference, `${r.note} (requested by an admin, approved by another)`.trim(), now);
  if (!paid.ok) return paid;
  await db.run("UPDATE payout_requests SET status = 'approved', approved_by = ?, payout_id = ?, decided_at = ? WHERE id = ?", [approverId, paid.id, nowIso(now), requestId]);
  await audit('payout.request_approved', approverId, { requestId, payoutId: paid.id }, db);
  return { ok: true };
}

export async function pendingPayoutRequests() {
  const db = await getDb();
  return db.all<{ id: string; user_id: string; handle: string; amount_cents: number; method: string; reference: string; created_at: string; requested_by: string }>(
    "SELECT r.id, r.user_id, u.handle, r.amount_cents, r.method, r.reference, r.created_at, r.requested_by FROM payout_requests r JOIN users u ON u.id = r.user_id WHERE r.status = 'pending' ORDER BY r.created_at",
  );
}

/** CSV for the weekly batch: everyone payable above the minimum who has no block. Details are decrypted, so the export is audit-logged. */
export async function weeklyCsv(adminId: string, now = new Date()): Promise<string> {
  const e = env();
  const rows: (PayableRow & { payCents: number })[] = [];
  for (const r of await payables(now)) {
    if (r.blocked) continue;
    const room = await payoutRoom(r.id, now);
    const payCents = room === null ? r.availableCents : Math.min(r.availableCents, room);
    if (payCents >= e.payoutMinCents) rows.push({ ...r, payCents });
  }
  const q = (v: string | number | null) => `"${String(v ?? '').replace(/"/g, '""').replace(/^([=+\-@])/, "'$1")}"`;
  const lines = ['user_id,handle,legal_name,country,method,details,amount_usd'];
  for (const r of rows) lines.push([r.id, r.handle, r.legal_name, r.country, r.payout_method, r.payout_details, (r.payCents / 100).toFixed(2)].map(q).join(','));
  await audit('payout.csv_exported', adminId, { rows: rows.length }, await getDb());
  return lines.join('\n');
}

export async function notifyPayoutSchedule(userId: string): Promise<void> {
  await notify(userId, `Payouts go out every Friday. Your next one is ${nextPayoutDate()}.`, '/earnings');
}
