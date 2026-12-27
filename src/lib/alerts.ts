// Role-match alerts and fill-time estimates. Reviewers who listed a role in their skills hear about new
// open seats in that role (in the app, and by email when they allow it), at most a few times a day.
import { getDb, nowIso } from './db.ts';
import { notify } from './notify.ts';
import { sendEmail } from './email.ts';
import { env, emailConfigured } from './env.ts';
import { ROLES, isRole, type RoleKey } from './roles.ts';

export const MAX_ALERTS_PER_DAY = 3;

export interface AlertResult {
  notified: number;
  emailed: number;
}

/** Tells matching reviewers about a table that just opened. Safe to call twice: a person is told once per table. */
export async function sendMatchAlerts(productId: string, now = new Date()): Promise<AlertResult> {
  const db = await getDb();
  const p = await db.get<{ id: string; slug: string; name: string; owner_id: string; visibility: string; status: string }>('SELECT id, slug, name, owner_id, visibility, status FROM products WHERE id = ?', [productId]);
  if (!p || p.status !== 'open' || p.visibility !== 'public') return { notified: 0, emailed: 0 };
  const seats = await db.all<{ role: string; reward_cents: number }>("SELECT role, reward_cents FROM seats WHERE product_id = ? AND status = 'open'", [productId]);
  const roles = [...new Set(seats.map((s) => s.role))].filter(isRole);
  if (!roles.length) return { notified: 0, emailed: 0 };
  const since = nowIso(new Date(now.getTime() - 86_400_000));
  const people = await db.all<{ id: string; email: string; skills: string; notify_email: number }>(
    "SELECT id, email, skills, notify_email FROM users WHERE banned_at IS NULL AND deleted_at IS NULL AND match_alerts = 1 AND skills <> '' AND id <> ? AND email_verified_at IS NOT NULL LIMIT 2000",
    [p.owner_id],
  );
  let notified = 0;
  let emailed = 0;
  for (const u of people) {
    const mine = u.skills.split(',').filter(isRole);
    const hit = roles.filter((r) => mine.includes(r));
    if (!hit.length) continue;
    const today = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM match_alert_log WHERE user_id = ? AND created_at >= ?', [u.id, since]);
    if (Number(today?.n ?? 0) >= MAX_ALERTS_PER_DAY) continue;
    const first = await db.run('INSERT INTO match_alert_log (user_id, product_id, created_at) VALUES (?, ?, ?) ON CONFLICT (user_id, product_id) DO NOTHING', [u.id, productId, nowIso(now)]);
    if (!first) continue;
    const role = hit[0];
    const seat = seats.find((s) => s.role === role)!;
    const pay = seat.reward_cents > 0 ? ` · $${(seat.reward_cents / 100).toFixed(2)}` : ' · free seat';
    await notify(u.id, `A ${ROLES[role as RoleKey].name.toLowerCase()} seat opened at ${p.name}${pay}.`, `/p/${p.slug}`, db);
    notified++;
    if (u.notify_email && emailConfigured()) {
      const e = env();
      const r = await sendEmail(e, u.email, `A ${ROLES[role as RoleKey].name} seat opened on WhoIsMoth`, `A ${ROLES[role as RoleKey].name.toLowerCase()} seat opened at ${p.name}${pay}.\n\nOpen the table: ${e.appUrl}/p/${p.slug}\n\nYou get this because you listed ${ROLES[role as RoleKey].name} as a skill. Turn alerts off in Settings.`);
      if (r.ok) emailed++;
    }
  }
  return { notified, emailed };
}

// ---------- fill-time estimate ----------

const DEFAULT_HOURS: Record<string, number> = { designer: 20, copywriter: 16, analyst: 24, breaker: 36, human: 12, developer: 30, marketer: 20, investor: 48, user: 10, tester: 16, humanizer: 14, strategist: 24 };

export interface FillEstimate {
  hours: number;
  basedOn: 'history' | 'typical';
  label: string;
}

/** Median hours between a table opening and each role's seat being taken, from past tables; typical values when history is thin. */
export async function estimateFill(roles: RoleKey[]): Promise<FillEstimate> {
  const db = await getDb();
  const hours: number[] = [];
  let history = 0;
  for (const r of new Set(roles)) {
    const rows = await db.all<{ claimed_at: string; created_at: string }>(
      "SELECT s.claimed_at, p.created_at FROM seats s JOIN products p ON p.id = s.product_id WHERE s.role = ? AND s.claimed_at IS NOT NULL AND s.status IN ('submitted','approved','revision','rejected') ORDER BY s.claimed_at DESC LIMIT 60",
      [r],
    );
    const h = rows.map((x) => (new Date(x.claimed_at).getTime() - new Date(x.created_at).getTime()) / 3_600_000).filter((x) => x >= 0).sort((a, b) => a - b);
    if (h.length >= 5) {
      hours.push(h[Math.floor(h.length / 2)]);
      history++;
    } else hours.push(DEFAULT_HOURS[r] ?? 24);
  }
  // The table is full when its slowest seat fills.
  const worst = Math.max(...hours, 1);
  const rounded = worst < 48 ? Math.max(1, Math.round(worst)) : Math.round(worst / 24) * 24;
  const label = rounded < 48 ? `about ${rounded} hour${rounded === 1 ? '' : 's'}` : `about ${Math.round(rounded / 24)} days`;
  return { hours: rounded, basedOn: history ? 'history' : 'typical', label };
}
