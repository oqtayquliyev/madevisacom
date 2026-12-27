// The trust ladder. Everyone starts as New and moves up on what they actually did on the
// platform, never on what they say. Each step raises limits and shortens the clearing window,
// so honest newcomers are never locked out, they just have smaller guard rails.
import { getDb, nowIso, type Db } from './db.ts';

export type TrustLevel = 'new' | 'established' | 'trusted' | 'pro';

export interface TrustLimits {
  /** Seats a person may hold at the same time. */
  maxHolds: number;
  /** Highest price of a single seat a creator may offer. null = the platform maximum. */
  maxSeatCents: number | null;
  /** Days between approval and the money becoming payable. */
  clearingDays: number;
  tablesPerDay: number;
  uploadsPerDay: number;
  /** Most that can be paid out to one person in a rolling 7 days. null = no cap. New accounts are capped lowest, to limit fraud losses. */
  weeklyPayoutCents: number | null;
}

export const LEVELS: Record<TrustLevel, { label: string; blurb: string; limits: TrustLimits }> = {
  new: { label: 'New', blurb: 'Everyone starts here.', limits: { maxHolds: 2, maxSeatCents: null, clearingDays: 7, tablesPerDay: 2, uploadsPerDay: 5, weeklyPayoutCents: 10_000 } },
  established: { label: 'Established', blurb: '3 approved takes, or 1 funded table.', limits: { maxHolds: 3, maxSeatCents: null, clearingDays: 5, tablesPerDay: 5, uploadsPerDay: 10, weeklyPayoutCents: 50_000 } },
  trusted: { label: 'Trusted', blurb: '10 approved takes at 80%+, 30 days on the platform.', limits: { maxHolds: 5, maxSeatCents: null, clearingDays: 3, tablesPerDay: 10, uploadsPerDay: 15, weeklyPayoutCents: 200_000 } },
  pro: { label: 'Pro', blurb: '25 approved takes at 90%+ and a verified identity.', limits: { maxHolds: 8, maxSeatCents: null, clearingDays: 2, tablesPerDay: 20, uploadsPerDay: 30, weeklyPayoutCents: null } },
};

/** A seat priced above this needs a role badge (3 approved takes in that role). */
export const BADGE_REQUIRED_ABOVE_CENTS = 5000;
export const BADGE_APPROVALS = 3;
/** Creators' first funded tables are held to the longest clearing window as a reserve. */
export const RESERVE_TABLES = 3;
export const RESERVE_CLEARING_DAYS = 7;

export interface TrustStats {
  approved: number;
  rejected: number;
  approvalRate: number | null;
  fundedTables: number;
  ageDays: number;
  identityVerified: boolean;
  lapses90d: number;
  banned: boolean;
}

export interface Trust {
  level: TrustLevel;
  label: string;
  limits: TrustLimits;
  stats: TrustStats;
  next: { level: TrustLevel; label: string; needs: string[] } | null;
}

/** Pure: the level for a set of stats. */
export function levelFor(s: TrustStats): TrustLevel {
  if (s.banned) return 'new';
  const rate = s.approvalRate ?? 0;
  if (s.approved >= 25 && rate >= 0.9 && s.identityVerified && s.lapses90d <= 2) return 'pro';
  if (((s.approved >= 10 && rate >= 0.8) || s.fundedTables >= 5) && s.ageDays >= 30 && s.lapses90d <= 3) return 'trusted';
  if (s.approved >= 3 || s.fundedTables >= 1) return 'established';
  return 'new';
}

function needsFor(level: TrustLevel, s: TrustStats): { level: TrustLevel; label: string; needs: string[] } | null {
  if (level === 'pro') return null;
  const needs: string[] = [];
  if (level === 'new') {
    needs.push(`${Math.max(0, 3 - s.approved)} more approved take${3 - s.approved === 1 ? '' : 's'}, or fund one table`);
    return { level: 'established', label: LEVELS.established.label, needs };
  }
  if (level === 'established') {
    if (s.approved < 10) needs.push(`${10 - s.approved} more approved takes`);
    if ((s.approvalRate ?? 0) < 0.8) needs.push('an approval rate of 80% or more');
    if (s.ageDays < 30) needs.push(`${30 - s.ageDays} more days on the platform`);
    return { level: 'trusted', label: LEVELS.trusted.label, needs: needs.length ? needs : ['keep going: your next review lifts you up'] };
  }
  if (s.approved < 25) needs.push(`${25 - s.approved} more approved takes`);
  if ((s.approvalRate ?? 0) < 0.9) needs.push('an approval rate of 90% or more');
  if (!s.identityVerified) needs.push('a verified identity (ask support)');
  return { level: 'pro', label: LEVELS.pro.label, needs };
}

export async function trustStats(userId: string, now = new Date(), tx?: Db): Promise<TrustStats> {
  const db = tx ?? (await getDb());
  const u = await db.get<{ created_at: string; identity_verified_at: string | null; banned_at: string | null }>('SELECT created_at, identity_verified_at, banned_at FROM users WHERE id = ?', [userId]);
  const a = await db.get<{ approved: number; rejected: number }>(
    `SELECT SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved, SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected FROM seats WHERE judge_id = ?`,
    [userId],
  );
  const f = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM products WHERE owner_id = ? AND funded_at IS NOT NULL AND status <> 'hidden'", [userId]);
  const l = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM hold_lapses WHERE user_id = ? AND created_at >= ?', [userId, nowIso(new Date(now.getTime() - 90 * 86_400_000))]);
  const approved = Number(a?.approved ?? 0);
  const rejected = Number(a?.rejected ?? 0);
  const created = u ? new Date(u.created_at).getTime() : now.getTime();
  return {
    approved,
    rejected,
    approvalRate: approved + rejected > 0 ? approved / (approved + rejected) : null,
    fundedTables: Number(f?.n ?? 0),
    ageDays: Math.max(0, Math.floor((now.getTime() - created) / 86_400_000)),
    identityVerified: Boolean(u?.identity_verified_at),
    lapses90d: Number(l?.n ?? 0),
    banned: Boolean(u?.banned_at),
  };
}

export async function trustFor(userId: string, now = new Date(), tx?: Db): Promise<Trust> {
  const stats = await trustStats(userId, now, tx);
  const level = levelFor(stats);
  return { level, label: LEVELS[level].label, limits: LEVELS[level].limits, stats, next: needsFor(level, stats) };
}

// ---------- role badges ----------

export async function hasRoleBadge(userId: string, role: string, tx?: Db): Promise<boolean> {
  const db = tx ?? (await getDb());
  return Boolean(await db.get('SELECT 1 AS x FROM role_badges WHERE user_id = ? AND role = ?', [userId, role]));
}

/** Awards the badge once a person has BADGE_APPROVALS approved takes in that role. Returns true when newly earned. */
export async function maybeAwardBadge(userId: string, role: string, now = new Date(), tx?: Db): Promise<boolean> {
  const db = tx ?? (await getDb());
  const n = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats WHERE judge_id = ? AND role = ? AND status = 'approved'", [userId, role]);
  if (Number(n?.n ?? 0) < BADGE_APPROVALS) return false;
  const added = await db.run('INSERT INTO role_badges (user_id, role, earned_at) VALUES (?, ?, ?) ON CONFLICT (user_id, role) DO NOTHING', [userId, role, nowIso(now)]);
  return added > 0;
}

export async function badgesFor(userId: string): Promise<string[]> {
  const db = await getDb();
  return (await db.all<{ role: string }>('SELECT role FROM role_badges WHERE user_id = ? ORDER BY earned_at', [userId])).map((r) => r.role);
}

// ---------- clearing window ----------

/**
 * Days the reward of an approved seat stays in clearing. The reviewer's level sets the base;
 * a creator's first RESERVE_TABLES funded tables are held to the longest window, because that is
 * when a new creator is most likely to dispute or charge back.
 */
export async function clearingDaysFor(judgeId: string, ownerId: string, now = new Date(), tx?: Db): Promise<number> {
  const t = await trustFor(judgeId, now, tx);
  let days = t.limits.clearingDays;
  const db = tx ?? (await getDb());
  const n = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM products WHERE owner_id = ? AND funded_at IS NOT NULL', [ownerId]);
  if (Number(n?.n ?? 0) <= RESERVE_TABLES) days = Math.max(days, RESERVE_CLEARING_DAYS);
  return days;
}
