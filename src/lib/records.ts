// Public track records, ratings, reports and the other trust surfaces:
// reviewer record, creator decision record (with auto-warnings), creator ratings, reports and moderation,
// saved reviewers, tips from credit, the private-table view log, identity badge, account export and deletion.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { hitRateLimit } from './ratelimit.ts';
import { ROLES, isRole, seatName } from './roles.ts';
import { creditBalance } from './settlement.ts';
import { balances } from './takes.ts';
import { sendEmail } from './email.ts';
import { env, emailConfigured } from './env.ts';
import type { SeatRow } from './tables.ts';

// ---------- reviewer record ----------

export interface ReviewerRecord {
  submitted: number;
  approved: number;
  rejected: number;
  approvalRate: number | null;
  revisionRate: number | null;
  onTimeRate: number | null;
  lapses: number;
  avgQuality: number | null;
}

export async function reviewerRecord(userId: string): Promise<ReviewerRecord> {
  const db = await getDb();
  const s = await db.get<{ submitted: number; approved: number; rejected: number }>(
    `SELECT SUM(CASE WHEN status IN ('submitted','revision','approved','rejected') THEN 1 ELSE 0 END) AS submitted,
            SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected FROM seats WHERE judge_id = ?`,
    [userId],
  );
  const rev = await db.get<{ n: number }>(
    "SELECT COUNT(DISTINCT e.seat_id) AS n FROM contribution_events e JOIN seats s ON s.id = e.seat_id WHERE s.judge_id = ? AND e.kind = 'revision_requested'",
    [userId],
  );
  const lapses = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM hold_lapses WHERE user_id = ?', [userId]);
  const ratings = await db.all<{ q_relevance: number | null; q_specific: number | null; q_actionable: number | null; q_evidence: number | null }>(
    'SELECT q_relevance, q_specific, q_actionable, q_evidence FROM takes WHERE judge_id = ? AND (q_relevance IS NOT NULL OR q_specific IS NOT NULL OR q_actionable IS NOT NULL OR q_evidence IS NOT NULL)',
    [userId],
  );
  const vals = ratings.flatMap((r) => [r.q_relevance, r.q_specific, r.q_actionable, r.q_evidence]).filter((v): v is number => v !== null && v !== undefined).map(Number);
  const submitted = Number(s?.submitted ?? 0);
  const approved = Number(s?.approved ?? 0);
  const rejected = Number(s?.rejected ?? 0);
  const l = Number(lapses?.n ?? 0);
  return {
    submitted,
    approved,
    rejected,
    approvalRate: approved + rejected ? approved / (approved + rejected) : null,
    revisionRate: submitted ? Number(rev?.n ?? 0) / submitted : null,
    onTimeRate: submitted + l ? submitted / (submitted + l) : null,
    lapses: l,
    avgQuality: vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : null,
  };
}

// ---------- creator record ----------

export interface CreatorRecord {
  decisions: number;
  medianDecisionHours: number | null;
  rejected: number;
  rejectionRate: number | null;
  disputes: number;
  overturned: number;
  overturnRate: number | null;
  tables: number;
  fundedTables: number;
  ratings: number;
  briefClear: number | null;
  fair: number | null;
  warned: boolean;
}

export const WARN_REJECTION_RATE = 0.4;
export const WARN_OVERTURN_RATE = 0.3;
export const WARN_MIN_DECISIONS = 5;
export const WARN_MIN_DISPUTES = 3;

export function creatorWarning(r: Pick<CreatorRecord, 'decisions' | 'rejectionRate' | 'disputes' | 'overturnRate'>): string | null {
  if (r.decisions >= WARN_MIN_DECISIONS && (r.rejectionRate ?? 0) >= WARN_REJECTION_RATE) return `rejects ${Math.round((r.rejectionRate ?? 0) * 100)}% of the takes they decide on`;
  if (r.disputes >= WARN_MIN_DISPUTES && (r.overturnRate ?? 0) >= WARN_OVERTURN_RATE) return `had ${Math.round((r.overturnRate ?? 0) * 100)}% of their rejections overturned on appeal`;
  return null;
}

export async function creatorRecord(ownerId: string): Promise<CreatorRecord> {
  const db = await getDb();
  const rows = await db.all<{ status: string; submitted_at: string | null; decided_at: string | null; decision_reason: string | null }>(
    `SELECT s.status, s.submitted_at, s.decided_at, s.decision_reason FROM seats s JOIN products p ON p.id = s.product_id
     WHERE p.owner_id = ? AND s.judge_id IS NOT NULL AND s.status IN ('approved','rejected')`,
    [ownerId],
  );
  // Auto-approvals are not decisions the creator made.
  const decided = rows.filter((r) => !(r.decision_reason ?? '').startsWith('Approved automatically'));
  const rejected = rows.filter((r) => r.status === 'rejected').length;
  const hours = decided
    .filter((r) => r.submitted_at && r.decided_at)
    .map((r) => (new Date(r.decided_at!).getTime() - new Date(r.submitted_at!).getTime()) / 3_600_000)
    .sort((a, b) => a - b);
  const d = await db.get<{ n: number; o: number }>(
    `SELECT COUNT(*) AS n, SUM(CASE WHEN d.status = 'overturned' THEN 1 ELSE 0 END) AS o FROM disputes d JOIN seats s ON s.id = d.seat_id JOIN products p ON p.id = s.product_id WHERE p.owner_id = ? AND d.status IN ('upheld','overturned')`,
    [ownerId],
  );
  const t = await db.get<{ n: number; f: number }>("SELECT COUNT(*) AS n, SUM(CASE WHEN funded_at IS NOT NULL THEN 1 ELSE 0 END) AS f FROM products WHERE owner_id = ? AND status <> 'hidden'", [ownerId]);
  const r = await db.get<{ n: number; b: number | null; f: number | null }>('SELECT COUNT(*) AS n, AVG(brief_clear) AS b, AVG(fair) AS f FROM creator_ratings WHERE ratee_id = ?', [ownerId]);
  const u = await db.get<{ creator_warned_at: string | null }>('SELECT creator_warned_at FROM users WHERE id = ?', [ownerId]);
  const disputes = Number(d?.n ?? 0);
  const overturned = Number(d?.o ?? 0);
  return {
    decisions: decided.length,
    medianDecisionHours: hours.length ? hours[Math.floor(hours.length / 2)] : null,
    rejected,
    rejectionRate: decided.length ? decided.filter((x) => x.status === 'rejected').length / decided.length : null,
    disputes,
    overturned,
    overturnRate: disputes ? overturned / disputes : null,
    tables: Number(t?.n ?? 0),
    fundedTables: Number(t?.f ?? 0),
    ratings: Number(r?.n ?? 0),
    briefClear: r?.b == null ? null : Number(r.b),
    fair: r?.f == null ? null : Number(r.f),
    warned: Boolean(u?.creator_warned_at),
  };
}

/** Daily: creators whose numbers cross the published thresholds get a warning, and an admin can see who. */
export async function checkCreatorHealth(now = new Date()): Promise<number> {
  const db = await getDb();
  const owners = await db.all<{ owner_id: string }>('SELECT DISTINCT p.owner_id FROM products p JOIN users u ON u.id = p.owner_id WHERE u.banned_at IS NULL AND (u.creator_warned_at IS NULL OR u.creator_warned_at < ?)', [nowIso(new Date(now.getTime() - 30 * 86_400_000))]);
  let warned = 0;
  for (const o of owners) {
    const why = creatorWarning(await creatorRecord(o.owner_id));
    if (!why) continue;
    await db.run('UPDATE users SET creator_warned_at = ? WHERE id = ?', [nowIso(now), o.owner_id]);
    await notify(o.owner_id, `Your decision record shows you ${why}. Reviewers can see this. Check the rejection reasons you use, and consider approving takes that meet your published criteria.`, '/guidelines', db);
    await audit('creator.warned', null, { ownerId: o.owner_id, why }, db);
    warned++;
  }
  return warned;
}

// ---------- ratings ----------

/** The reviewer rates the creator: was the brief clear, was the decision fair. One rating per seat, after a decision. */
export async function rateCreator(judgeId: string, seatId: string, briefClear: number, fair: number, comment: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  if (![briefClear, fair].every((n) => Number.isInteger(n) && n >= 1 && n <= 5)) return { ok: false, error: 'Rate from 1 to 5.' };
  const db = await getDb();
  const seat = await db.get<SeatRow & { owner_id: string }>('SELECT s.*, p.owner_id FROM seats s JOIN products p ON p.id = s.product_id WHERE s.id = ?', [seatId]);
  if (!seat || seat.judge_id !== judgeId) return { ok: false, error: 'Not found.' };
  if (seat.status !== 'approved' && seat.status !== 'rejected') return { ok: false, error: 'You can rate the creator once they have decided on your take.' };
  const n = await db.run('INSERT INTO creator_ratings (seat_id, rater_id, ratee_id, brief_clear, fair, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (seat_id) DO NOTHING', [seatId, judgeId, seat.owner_id, briefClear, fair, comment.trim().slice(0, 500), nowIso(now)]);
  return n ? { ok: true } : { ok: false, error: 'You already rated this creator for this seat.' };
}

export async function myRating(seatId: string): Promise<{ brief_clear: number; fair: number } | null> {
  const db = await getDb();
  return (await db.get<{ brief_clear: number; fair: number }>('SELECT brief_clear, fair FROM creator_ratings WHERE seat_id = ?', [seatId])) ?? null;
}

// ---------- reports + moderation ----------

export const REPORT_KINDS = ['table', 'take', 'user', 'message'] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];
import { REPORT_REASONS } from './report-reasons.ts';
export { REPORT_REASONS };
export type ReportReason = keyof typeof REPORT_REASONS;
/** Moderators aim to answer within this long. */
export const REPORT_TARGET_MS = 48 * 3_600_000;

export async function fileReport(reporterId: string, kind: string, targetId: string, reason: string, detail: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(REPORT_KINDS as readonly string[]).includes(kind)) return { ok: false, error: 'Unknown item.' };
  if (!(reason in REPORT_REASONS)) return { ok: false, error: 'Pick a reason.' };
  if (typeof targetId !== 'string' || !/^[A-Za-z0-9_-]{6,60}$/.test(targetId)) return { ok: false, error: 'Unknown item.' };
  const rl = await hitRateLimit(`report:${reporterId}`, 10, 86_400, now.getTime());
  if (!rl.allowed) return { ok: false, error: `You have sent many reports today. Try again in ${Math.ceil(rl.retryAfterSeconds / 3600)} hours.` };
  const db = await getDb();
  const exists =
    kind === 'table' ? await db.get('SELECT 1 AS x FROM products WHERE id = ?', [targetId])
    : kind === 'take' ? await db.get('SELECT 1 AS x FROM seats WHERE id = ?', [targetId])
    : kind === 'user' ? await db.get('SELECT 1 AS x FROM users WHERE id = ?', [targetId])
    : await db.get('SELECT 1 AS x FROM messages WHERE id = ?', [targetId]);
  if (!exists) return { ok: false, error: 'That item no longer exists.' };
  const n = await db.run('INSERT INTO reports (id, reporter_id, target_kind, target_id, reason, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (reporter_id, target_kind, target_id) DO NOTHING', [randomId(), reporterId, kind, targetId, reason, detail.trim().slice(0, 800), nowIso(now)]);
  return n ? { ok: true } : { ok: false, error: 'You already reported this. We will look at it.' };
}

export interface ReportRow {
  id: string;
  reporter: string;
  target_kind: string;
  target_id: string;
  reason: string;
  detail: string;
  status: string;
  created_at: string;
  overdue: boolean;
  others: number;
}

export async function openReports(now = new Date()): Promise<ReportRow[]> {
  const db = await getDb();
  const rows = await db.all<Omit<ReportRow, 'overdue' | 'others'> & { reporter_id: string }>(
    "SELECT r.id, u.handle AS reporter, r.reporter_id, r.target_kind, r.target_id, r.reason, r.detail, r.status, r.created_at FROM reports r JOIN users u ON u.id = r.reporter_id WHERE r.status = 'open' ORDER BY r.created_at LIMIT 200",
  );
  const out: ReportRow[] = [];
  for (const r of rows) {
    const o = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM reports WHERE target_kind = ? AND target_id = ? AND status = 'open'", [r.target_kind, r.target_id]);
    out.push({ ...r, overdue: now.getTime() - new Date(r.created_at).getTime() > REPORT_TARGET_MS, others: Math.max(0, Number(o?.n ?? 1) - 1) });
  }
  return out;
}

export async function resolveReport(adminId: string, id: string, action: 'dismiss' | 'hide' | 'ban', note: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const r = await db.get<{ target_kind: string; target_id: string; reporter_id: string; status: string }>('SELECT target_kind, target_id, reporter_id, status FROM reports WHERE id = ?', [id]);
    if (!r || r.status !== 'open') return { ok: false as const, error: 'This report is already handled.' };
    if (action === 'hide' && r.target_kind === 'table') await db.run("UPDATE products SET status = 'hidden', updated_at = ? WHERE id = ?", [nowIso(now), r.target_id]);
    if (action === 'ban') {
      let userId: string | null = null;
      if (r.target_kind === 'user') userId = r.target_id;
      else if (r.target_kind === 'table') userId = (await db.get<{ owner_id: string }>('SELECT owner_id FROM products WHERE id = ?', [r.target_id]))?.owner_id ?? null;
      else if (r.target_kind === 'take') userId = (await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [r.target_id]))?.judge_id ?? null;
      else userId = (await db.get<{ sender_id: string }>('SELECT sender_id FROM messages WHERE id = ?', [r.target_id]))?.sender_id ?? null;
      if (!userId) return { ok: false as const, error: 'Could not find the account to suspend.' };
      await db.run('UPDATE users SET banned_at = ? WHERE id = ?', [nowIso(now), userId]);
      await db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
    }
    await db.run("UPDATE reports SET status = ?, resolution = ?, resolved_by = ?, resolved_at = ? WHERE target_kind = ? AND target_id = ? AND status = 'open'", [action === 'dismiss' ? 'dismissed' : 'actioned', note.trim().slice(0, 500), adminId, nowIso(now), r.target_kind, r.target_id]);
    await notify(r.reporter_id, 'Thanks for your report. We reviewed it and took the action we judged right.', '/inbox', db);
    await audit('report.resolved', adminId, { id, action }, db);
    return { ok: true as const };
  });
}

// ---------- saved reviewers + invite again ----------

export async function saveReviewer(ownerId: string, reviewerId: string, save: boolean, now = new Date()): Promise<boolean> {
  const db = await getDb();
  if (ownerId === reviewerId) return false;
  const worked = await db.get("SELECT 1 AS x FROM seats s JOIN products p ON p.id = s.product_id WHERE p.owner_id = ? AND s.judge_id = ? AND s.status = 'approved'", [ownerId, reviewerId]);
  // Like a freelancer marketplace: you can save anyone with a public professional profile (LinkedIn on file), or anyone you worked with.
  const listed = await db.get("SELECT 1 AS x FROM users WHERE id = ? AND account_type = 'pro' AND linkedin_url <> '' AND banned_at IS NULL", [reviewerId]);
  if (!worked && !listed) return false;
  if (!save) {
    await db.run('DELETE FROM saved_reviewers WHERE owner_id = ? AND reviewer_id = ?', [ownerId, reviewerId]);
    return true;
  }
  await db.run('INSERT INTO saved_reviewers (owner_id, reviewer_id, created_at) VALUES (?, ?, ?) ON CONFLICT (owner_id, reviewer_id) DO NOTHING', [ownerId, reviewerId, nowIso(now)]);
  return true;
}

export interface SavedReviewer {
  id: string;
  name: string;
  handle: string;
  skills: string;
  approved: number;
}

export async function savedReviewers(ownerId: string): Promise<SavedReviewer[]> {
  const db = await getDb();
  const rows = await db.all<{ id: string; name: string; handle: string; skills: string }>(
    'SELECT u.id, u.name, u.handle, u.skills FROM saved_reviewers s JOIN users u ON u.id = s.reviewer_id WHERE s.owner_id = ? AND u.banned_at IS NULL AND u.deleted_at IS NULL ORDER BY s.created_at DESC',
    [ownerId],
  );
  const out: SavedReviewer[] = [];
  for (const r of rows) {
    const n = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats s JOIN products p ON p.id = s.product_id WHERE p.owner_id = ? AND s.judge_id = ? AND s.status = 'approved'", [ownerId, r.id]);
    out.push({ ...r, approved: Number(n?.n ?? 0) });
  }
  return out;
}

/** Personally invites a saved reviewer to an open seat. They get a notification (and an email if they allow it). */
export async function inviteSaved(ownerId: string, reviewerId: string, seatId: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const saved = await db.get('SELECT 1 AS x FROM saved_reviewers WHERE owner_id = ? AND reviewer_id = ?', [ownerId, reviewerId]);
  if (!saved) return { ok: false, error: 'Save this reviewer first.' };
  const seat = await db.get<{ id: string; role: string; slug: string; name: string; status: string; owner_id: string; pstatus: string }>(
    'SELECT s.id, s.role, s.role_label, p.slug, p.name, s.status, p.owner_id, p.status AS pstatus FROM seats s JOIN products p ON p.id = s.product_id WHERE s.id = ?',
    [seatId],
  );
  if (!seat || seat.owner_id !== ownerId) return { ok: false, error: 'Not found.' };
  if (seat.status !== 'open' || seat.pstatus !== 'open') return { ok: false, error: 'That seat is not open.' };
  const owner = await db.get<{ name: string }>('SELECT name FROM users WHERE id = ?', [ownerId]);
  const role = isRole(seat.role) ? seatName({ role: seat.role, role_label: (seat as { role_label?: string }).role_label }) : 'reviewer';
  const text = `${(owner?.name ?? 'A client').split(' ')[0]} invited you to the ${role.toLowerCase()} seat at ${seat.name}.`;
  await notify(reviewerId, text, `/p/${seat.slug}`, db);
  const u = await db.get<{ email: string; notify_email: number }>('SELECT email, notify_email FROM users WHERE id = ?', [reviewerId]);
  if (u?.notify_email && emailConfigured()) await sendEmail(env(), u.email, 'You were invited to a WhoIsMoth table', `${text}\n\n${env().appUrl}/p/${seat.slug}`);
  return { ok: true };
}

// ---------- tips ----------

export const MAX_TIP_CENTS = 5000;

/** A creator thanks a reviewer from their platform credit. The tip clears like any reward. */
export async function tipReviewer(ownerId: string, seatId: string, cents: number, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!Number.isInteger(cents) || cents < 100 || cents > MAX_TIP_CENTS) return { ok: false, error: 'A tip is between $1 and $50.' };
  return (await getDb()).tx(async (db) => {
    const seat = await db.get<SeatRow & { owner_id: string; pname: string }>('SELECT s.*, p.owner_id, p.name AS pname FROM seats s JOIN products p ON p.id = s.product_id WHERE s.id = ?', [seatId]);
    if (!seat || seat.owner_id !== ownerId || !seat.judge_id) return { ok: false as const, error: 'Not found.' };
    if (seat.status !== 'approved') return { ok: false as const, error: 'You can tip once you approved the take.' };
    const given = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM credit_entries WHERE seat_id = ? AND kind = 'tip'", [seatId]);
    if (Number(given?.n ?? 0) > 0) return { ok: false as const, error: 'You already tipped this reviewer.' };
    if ((await creditBalance(ownerId, db)) < cents) return { ok: false as const, error: 'Your platform credit is lower than the tip.' };
    await db.run("INSERT INTO credit_entries (id, user_id, amount_cents, kind, product_id, seat_id, memo, created_at) VALUES (?, ?, ?, 'tip', ?, ?, ?, ?)", [randomId(), ownerId, -cents, seat.product_id, seatId, `Tip · ${seat.pname}`, nowIso(now)]);
    await db.run("INSERT INTO ledger_entries (id, user_id, kind, amount_cents, seat_id, memo, created_at, available_at) VALUES (?, ?, 'reward', ?, NULL, ?, ?, ?)", [randomId(), seat.judge_id, cents, `Tip · ${seat.pname}`, nowIso(now), nowIso(new Date(now.getTime() + 3 * 86_400_000))]);
    await notify(seat.judge_id, `${seat.pname}: the creator tipped you ${(cents / 100).toFixed(2)} USD.`, '/earnings', db);
    return { ok: true as const };
  });
}

// ---------- private table view log ----------

export async function logTableView(productId: string, userId: string, now = new Date()): Promise<void> {
  const db = await getDb();
  const recent = await db.get('SELECT 1 AS x FROM table_views WHERE product_id = ? AND user_id = ? AND created_at >= ?', [productId, userId, nowIso(new Date(now.getTime() - 3_600_000))]);
  if (!recent) await db.run('INSERT INTO table_views (id, product_id, user_id, created_at) VALUES (?, ?, ?, ?)', [randomId(), productId, userId, nowIso(now)]);
}

export async function tableViews(productId: string, limit = 50): Promise<{ handle: string; name: string; created_at: string }[]> {
  const db = await getDb();
  return db.all('SELECT u.handle, u.name, v.created_at FROM table_views v JOIN users u ON u.id = v.user_id WHERE v.product_id = ? ORDER BY v.created_at DESC LIMIT ?', [productId, limit]);
}

// ---------- identity badge (admin) ----------

export async function setIdentityVerified(adminId: string, userId: string, on: boolean, now = new Date()): Promise<boolean> {
  const db = await getDb();
  const n = await db.run('UPDATE users SET identity_verified_at = ? WHERE id = ?', [on ? nowIso(now) : null, userId]);
  if (n) await audit(on ? 'identity.verified' : 'identity.unverified', adminId, { userId }, db);
  return n > 0;
}

// ---------- export + deletion ----------

/** Everything we hold about a person, minus secrets (password hash, 2FA seed, encrypted payout details). */
export async function exportAccount(userId: string): Promise<Record<string, unknown> | null> {
  const db = await getDb();
  const u = await db.get<Record<string, unknown>>('SELECT id, email, name, handle, bio, skills, portfolio_url, payout_method, payout_last4, legal_name, country, notify_email, created_at, onboarded_at FROM users WHERE id = ?', [userId]);
  if (!u) return null;
  const get = (sql: string) => db.all<Record<string, unknown>>(sql, [userId]);
  return {
    exportedAt: nowIso(),
    profile: u,
    tablesCreated: await get('SELECT id, slug, name, tagline, url, status, reward_pool_cents, created_at FROM products WHERE owner_id = ?'),
    seatsTaken: await get('SELECT id, product_id, role, status, reward_cents, claimed_at, submitted_at, decided_at, decision_reason FROM seats WHERE judge_id = ?'),
    takes: await get('SELECT seat_id, headline, works, fixes, suggestion, score, basis, evidence_url, observations, created_at FROM takes WHERE judge_id = ?'),
    ledger: await get('SELECT kind, amount_cents, memo, created_at, available_at FROM ledger_entries WHERE user_id = ?'),
    payouts: await get('SELECT amount_cents, method, reference, status, created_at FROM payouts WHERE user_id = ?'),
    credit: await get('SELECT amount_cents, kind, memo, created_at FROM credit_entries WHERE user_id = ?'),
    messages: await get('SELECT seat_id, body, created_at FROM messages WHERE sender_id = ?'),
    notifications: await get('SELECT text, href, created_at FROM notifications WHERE user_id = ?'),
    xp: await get('SELECT role, kind, points, created_at FROM xp_events WHERE user_id = ?'),
  };
}

/** Why an account cannot be deleted yet, or null. Money and open work must be settled first. */
export async function deletionBlocker(userId: string, now = new Date()): Promise<string | null> {
  const db = await getDb();
  const b = await balances(userId, now);
  if (b.availableCents + b.clearingCents + b.pendingCents > 0) return 'You still have earnings that are pending, clearing or payable. Get them paid out first.';
  if ((await creditBalance(userId)) > 0) return 'You still have platform credit. Use it or request a refund first.';
  const holds = await db.get("SELECT 1 AS x FROM seats WHERE judge_id = ? AND status IN ('taken','submitted','revision')", [userId]);
  if (holds) return 'You still hold a seat that is in progress. Finish or leave it first.';
  const tables = await db.get("SELECT 1 AS x FROM products WHERE owner_id = ? AND status IN ('open','awaiting_funding') AND EXISTS (SELECT 1 FROM seats s WHERE s.product_id = products.id AND s.status IN ('taken','submitted','revision'))", [userId]);
  if (tables) return 'One of your tables has reviewers working on it. Close it or finish the reviews first.';
  const disputes = await db.get("SELECT 1 AS x FROM disputes d JOIN seats s ON s.id = d.seat_id JOIN products p ON p.id = s.product_id WHERE d.status = 'open' AND (d.judge_id = ? OR p.owner_id = ?)", [userId, userId]);
  if (disputes) return 'You have an open dispute. Wait for it to be resolved.';
  return null;
}

/**
 * Anonymises the account. Financial records (ledger, payouts) and the reviews other people paid for stay,
 * because other people's records depend on them, but they no longer carry a name, email or payout detail.
 */
export async function deleteAccount(userId: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const why = await deletionBlocker(userId, now);
  if (why) return { ok: false, error: why };
  return (await getDb()).tx(async (db) => {
    const short = userId.slice(0, 8);
    await db.run(
      `UPDATE users SET email = ?, name = 'Deleted user', handle = ?, bio = '', skills = '', portfolio_url = NULL, payout_method = NULL, payout_details = NULL, payout_last4 = NULL,
       payout_hash = NULL, legal_name = NULL, country = NULL, password_hash = NULL, totp_secret = NULL, totp_enabled_at = NULL, notify_email = 0, match_alerts = 0, signup_key = NULL,
       deleted_at = ?, banned_at = COALESCE(banned_at, ?) WHERE id = ?`,
      [`deleted+${short}@invalid.example`, `deleted${short}`, nowIso(now), nowIso(now), userId],
    );
    await db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
    await db.run('DELETE FROM auth_accounts WHERE user_id = ?', [userId]);
    await db.run('DELETE FROM email_tokens WHERE user_id = ?', [userId]);
    await db.run('DELETE FROM notifications WHERE user_id = ?', [userId]);
    await db.run('DELETE FROM saved_reviewers WHERE owner_id = ? OR reviewer_id = ?', [userId, userId]);
    await db.run("UPDATE products SET status = 'closed', updated_at = ? WHERE owner_id = ? AND status IN ('open','awaiting_funding')", [nowIso(now), userId]);
    await audit('account.deleted', userId, {}, db);
    return { ok: true as const };
  });
}

