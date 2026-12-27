// Read models and actions for the admin dashboard. Every caller must have
// passed the server-side admin gate (ADMIN_EMAILS) first.
import { getDb, nowIso } from './db.ts';
import { audit } from './audit.ts';
import { proofHost, isHostVerified } from './ownership.ts';
import { balances } from './takes.ts';
import { verifySale, fulfilOrder } from './payments.ts';
import type { AppEnv } from './env.ts';
import { allowedProductIds, getPricing } from './settings.ts';

export async function adminStats() {
  const db = await getDb();
  const one = async (sql: string, p: unknown[] = []) => Number((await db.get<{ n: number }>(sql, p))?.n ?? 0);
  return {
    users: await one('SELECT COUNT(*) AS n FROM users'),
    openTables: await one("SELECT COUNT(*) AS n FROM products WHERE status = 'open'"),
    awaitingFunding: await one("SELECT COUNT(*) AS n FROM products WHERE status = 'awaiting_funding'"),
    takesToDecide: await one("SELECT COUNT(*) AS n FROM seats WHERE status = 'submitted'"),
    openDisputes: await one("SELECT COUNT(*) AS n FROM disputes WHERE status = 'open'"),
    flagged: await one("SELECT COUNT(*) AS n FROM takes WHERE flags <> ''"),
    fundedCents: await one("SELECT COALESCE(SUM(amount_cents), 0) AS n FROM orders WHERE status = 'paid'"),
    owedCents: await one('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM ledger_entries'),
  };
}

export async function adminUsers(q = '') {
  const db = await getDb();
  const like = `%${q.toLowerCase().replace(/[%_]/g, '')}%`;
  return db.all<{ id: string; email: string; name: string; handle: string; email_verified_at: string | null; banned_at: string | null; created_at: string; has_google: number; has_password: number; email_flag: string | null; identity_verified_at: string | null; creator_warned_at: string | null; totp_enabled_at: string | null; linked: number; account_type: string | null; country: string | null; headline: string | null; projects: number; last_seen: string | null }>(
    `SELECT u.id, u.email, u.name, u.handle, u.email_verified_at, u.banned_at, u.created_at, u.email_flag, u.identity_verified_at, u.creator_warned_at, u.totp_enabled_at,
       u.account_type, u.country, u.headline,
       (SELECT COUNT(*) FROM products p WHERE p.owner_id = u.id) AS projects,
       (SELECT MAX(s.created_at) FROM sessions s WHERE s.user_id = u.id) AS last_seen,
       (SELECT COUNT(*) FROM account_links l WHERE l.user_a = u.id OR l.user_b = u.id) AS linked,
       CASE WHEN EXISTS (SELECT 1 FROM auth_accounts a WHERE a.user_id = u.id AND a.provider = 'google') THEN 1 ELSE 0 END AS has_google,
       CASE WHEN u.password_hash IS NULL THEN 0 ELSE 1 END AS has_password
     FROM users u WHERE LOWER(u.email) LIKE ? OR LOWER(u.handle) LIKE ? ORDER BY u.created_at DESC LIMIT 200`,
    [like, like],
  );
}

export async function setBanned(adminId: string, userId: string, banned: boolean): Promise<void> {
  const db = await getDb();
  await db.run('UPDATE users SET banned_at = ? WHERE id = ?', [banned ? nowIso() : null, userId]);
  if (banned) await db.run('DELETE FROM sessions WHERE user_id = ?', [userId]);
  await audit(banned ? 'user.banned' : 'user.unbanned', adminId, { userId });
}

export interface AdminTableRow {
  id: string;
  slug: string;
  name: string;
  status: string;
  reward_pool_cents: number;
  fee_cents: number;
  funded_at: string | null;
  created_at: string;
  owner_email: string;
  owner_id: string;
  url: string;
  filled: number;
  flags: string[];
}

/** Automated first look at every table, so a human reads the ones worth reading: a creator's first paid table, the same link posted by two accounts, a security seat nobody has proven ownership for. */
export async function adminTables(): Promise<AdminTableRow[]> {
  const db = await getDb();
  const rows = await db.all<Omit<AdminTableRow, 'flags'>>(
    `SELECT p.id, p.slug, p.name, p.status, p.reward_pool_cents, p.fee_cents, p.funded_at, p.created_at, p.url, p.owner_id, u.email AS owner_email,
       (SELECT COUNT(*) FROM seats s WHERE s.product_id = p.id AND s.status IN ('submitted','approved','rejected','revision')) AS filled
     FROM products p JOIN users u ON u.id = p.owner_id ORDER BY p.created_at DESC LIMIT 200`,
  );
  const out: AdminTableRow[] = [];
  for (const r of rows) {
    const flags: string[] = [];
    const earlier = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM products WHERE owner_id = ? AND created_at < ?', [r.owner_id, r.created_at]);
    if (Number(earlier?.n ?? 0) === 0 && r.reward_pool_cents > 0) flags.push('first paid table');
    if (r.url) {
      const dup = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM products WHERE url = ? AND owner_id <> ?', [r.url, r.owner_id]);
      if (Number(dup?.n ?? 0) > 0) flags.push('same link as another account');
    }
    const sec = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seats WHERE product_id = ? AND role = 'breaker'", [r.id]);
    if (Number(sec?.n ?? 0) > 0) {
      const host = proofHost(r.url);
      if (!(await isHostVerified(r.owner_id, host))) flags.push('security seat, ownership unproven');
    }
    out.push({ ...r, flags });
  }
  return out;
}

export async function adminDisputes() {
  const db = await getDb();
  return db.all<{ id: string; seat_id: string; reason: string; status: string; created_at: string; judge_handle: string; product_name: string; product_slug: string; decision_reason: string | null; resolution_note: string; stage: string; settle_until: string | null; creator_reply: string; proposal: string; proposal_until: string | null; judge_accepts: number | null; owner_accepts: number | null }>(
    `SELECT d.id, d.seat_id, d.reason, d.status, d.created_at, d.resolution_note, d.stage, d.settle_until, d.creator_reply, d.proposal, d.proposal_until, d.judge_accepts, d.owner_accepts, u.handle AS judge_handle, p.name AS product_name, p.slug AS product_slug, s.decision_reason
     FROM disputes d JOIN seats s ON s.id = d.seat_id JOIN products p ON p.id = s.product_id JOIN users u ON u.id = d.judge_id
     ORDER BY CASE WHEN d.status = 'open' THEN 0 ELSE 1 END, d.created_at DESC LIMIT 200`,
  );
}

export async function adminFlagged() {
  const db = await getDb();
  return db.all<{ seat_id: string; flags: string; headline: string; judge_handle: string; product_name: string; product_slug: string; status: string }>(
    `SELECT t.seat_id, t.flags, t.headline, u.handle AS judge_handle, p.name AS product_name, p.slug AS product_slug, s.status
     FROM takes t JOIN seats s ON s.id = t.seat_id JOIN products p ON p.id = s.product_id JOIN users u ON u.id = t.judge_id
     WHERE t.flags <> '' ORDER BY t.updated_at DESC LIMIT 100`,
  );
}

export async function payableJudges() {
  const db = await getDb();
  const rows = await db.all<{ id: string; name: string; handle: string; email: string; payout_method: string | null; payout_details: string | null }>(
    'SELECT DISTINCT u.id, u.name, u.handle, u.email, u.payout_method, u.payout_details FROM users u JOIN ledger_entries l ON l.user_id = u.id ORDER BY u.handle',
  );
  const out = [];
  for (const r of rows) out.push({ ...r, ...(await balances(r.id)) });
  return out;
}

export async function payoutHistory(userId?: string) {
  const db = await getDb();
  return db.all<{ id: string; user_id: string; handle: string; amount_cents: number; method: string; reference: string; status: string; note: string; created_at: string }>(
    `SELECT po.id, po.user_id, u.handle, po.amount_cents, po.method, po.reference, po.status, po.note, po.created_at
     FROM payouts po JOIN users u ON u.id = po.user_id ${userId ? 'WHERE po.user_id = ?' : ''} ORDER BY po.created_at DESC LIMIT 200`,
    userId ? [userId] : [],
  );
}

export async function paymentLog() {
  const db = await getDb();
  const orders = await db.all<{ id: string; ref: string; amount_cents: number; status: string; external_sale_id: string | null; is_test: number; created_at: string; paid_at: string | null; product_name: string; product_slug: string }>(
    `SELECT o.id, o.ref, o.amount_cents, o.status, o.external_sale_id, o.is_test, o.created_at, o.paid_at, p.name AS product_name, p.slug AS product_slug
     FROM orders o JOIN products p ON p.id = o.product_id ORDER BY o.created_at DESC LIMIT 100`,
  );
  const events = await db.all<{ id: string; external_sale_id: string | null; outcome: string; error_code: string | null; received_at: string }>(
    'SELECT id, external_sale_id, outcome, error_code, received_at FROM payment_events ORDER BY received_at DESC LIMIT 100',
  );
  return { orders, events };
}

export async function auditLog() {
  const db = await getDb();
  return db.all<{ id: string; actor_id: string | null; action: string; metadata_json: string; created_at: string }>('SELECT * FROM audit_events ORDER BY created_at DESC LIMIT 300');
}

/** For a webhook that never arrived: confirm a Whop payment ID (pay_...) or legacy Gumroad sale id and attach it to an order ref. */
export async function confirmSaleManually(adminId: string, ref: string, saleId: string, e: AppEnv, fetchImpl: typeof fetch = fetch): Promise<{ ok: boolean; message: string }> {
  const cleanId = saleId.trim();
  if (!/^[A-Za-z0-9_=-]{4,80}$/.test(cleanId)) return { ok: false, message: 'That does not look like a Whop payment id (pay_...) or sale id.' };
  const db = await getDb();
  const order = await db.get<{ allow_test: number }>('SELECT allow_test FROM orders WHERE ref = ?', [ref]);
  if (cleanId.startsWith('pay_') || (e.whop.apiKey && !e.gumroad.accessToken)) {
    const { verifyWhopPayment } = await import('./whop.ts');
    const w = await verifyWhopPayment(cleanId, e, fetchImpl);
    if (!w.ok) return { ok: false, message: `Whop did not confirm this payment (${w.error}).` };
    if (w.payment.refunded || w.payment.disputed) return { ok: false, message: 'That payment was refunded or disputed.' };
    const outcome = await fulfilOrder(
      ref,
      { saleId: w.payment.id, productId: w.payment.planId || 'whop', priceCents: w.payment.amountCents, refunded: false, disputed: false, test: w.payment.test },
      new Date(),
      'whop_manual',
    );
    await audit('payment.manual_confirm', adminId, { ref, provider: 'whop', outcome });
    return { ok: outcome === 'funded' || outcome === 'already_funded', message: outcome.replace(/_/g, ' ') };
  }
  const v = await verifySale(cleanId, e, fetchImpl, { productIds: allowedProductIds(await getPricing(e)), allowTest: Boolean(order?.allow_test) });
  if (!v.ok) return { ok: false, message: `Provider did not confirm this sale (${v.error}).` };
  if (v.sale.refunded || v.sale.disputed) return { ok: false, message: 'That sale was refunded or disputed.' };
  const outcome = await fulfilOrder(ref, v.sale);
  await audit('payment.manual_confirm', adminId, { ref, provider: 'gumroad', outcome });
  return { ok: outcome === 'funded' || outcome === 'already_funded', message: outcome.replace(/_/g, ' ') };
}

// ---------- one user, everything an admin may need ----------
// Secrets are never selected: password hash, TOTP secret, payout details and the encrypted tax ID stay out of
// this read model (only their presence or last four digits are shown).
const USER_SAFE_COLS = [
  'id', 'email', 'email_verified_at', 'name', 'handle', 'bio', 'skills', 'portfolio_url', 'payout_method', 'notify_email', 'banned_at',
  'created_at', 'onboarded_at', 'identity_verified_at', 'legal_name', 'country', 'tax_form_at', 'payout_last4', 'signup_key', 'email_flag',
  'match_alerts', 'creator_warned_at', 'totp_enabled_at', 'deleted_at', 'account_type', 'headline', 'linkedin_url', 'years_experience',
  'languages', 'rate_cents', 'available', 'company', 'client_goal', 'is_test', 'hourly_rate_cents', 'specializations', 'pro_review',
  'pro_review_note', 'avatar_id', 'client_kind', 'client_site', 'tax_form', 'tax_name', 'tax_country', 'tax_id_last4', 'tax_signed_at', 'human_skills',
];

export type AdminUserRecord = Record<string, string | number | null>;

export interface AdminUserDetail {
  user: AdminUserRecord;
  signIn: { google: boolean; password: boolean; providers: { provider: string; created_at: string }[] };
  sessions: { active: number; lastSignIn: string | null; total: number };
  counts: Record<string, number>;
  money: { ledgerCents: number; creditCents: number; paidOutCents: number; fundedCents: number };
  projects: { id: string; slug: string; name: string; status: string; review_status: string; budget_cents: number; created_at: string; seats: number }[];
  seats: { id: string; role_label: string; role: string; status: string; product: string; slug: string; claimed_at: string | null; reward_cents: number }[];
  linked: { id: string; handle: string; email: string; kind: string; created_at: string }[];
  reportsAgainst: { reason: string; status: string; created_at: string }[];
  badges: string[];
  xp: number;
  audit: { action: string; created_at: string; metadata_json: string }[];
}

export async function adminUserDetail(id: string): Promise<AdminUserDetail | null> {
  if (typeof id !== 'string' || id.length > 64) return null;
  const db = await getDb();
  const cols = await db.all<{ name: string }>(
    db.kind === 'postgres'
      ? "SELECT column_name AS name FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'users'"
      : "SELECT name FROM pragma_table_info('users')",
  );
  const have = new Set(cols.map((c) => c.name));
  const sel = USER_SAFE_COLS.filter((c) => have.has(c));
  const user = await db.get<AdminUserRecord>(`SELECT ${sel.join(', ')} FROM users WHERE id = ?`, [id]);
  if (!user) return null;
  // Each block is independent: one failing (for example a table missing on an older database) leaves the rest.
  const safe = async <T,>(p: Promise<T>, fallback: T): Promise<T> => {
    try {
      return await p;
    } catch {
      return fallback;
    }
  };
  const n = (sql: string, p: unknown[] = [id]) => safe(db.get<{ n: number }>(sql, p).then((r) => Number(r?.n ?? 0)), 0);

  const [providers, hasPw, sess, projects, seats, linked, reportsAgainst, badges, xp, auditRows] = await Promise.all([
    safe(db.all<{ provider: string; created_at: string }>('SELECT provider, created_at FROM auth_accounts WHERE user_id = ? ORDER BY created_at', [id]), []),
    safe(db.get<{ n: number }>('SELECT CASE WHEN password_hash IS NULL THEN 0 ELSE 1 END AS n FROM users WHERE id = ?', [id]), undefined),
    safe(
      db.get<{ active: number; last: string | null; total: number }>(
        'SELECT SUM(CASE WHEN expires_at > ? THEN 1 ELSE 0 END) AS active, MAX(created_at) AS last, COUNT(*) AS total FROM sessions WHERE user_id = ?',
        [nowIso(), id],
      ),
      undefined,
    ),
    safe(
      db.all<AdminUserDetail['projects'][number]>(
        `SELECT p.id, p.slug, p.name, p.status, p.review_status, p.budget_cents, p.created_at,
           (SELECT COUNT(*) FROM seats s WHERE s.product_id = p.id) AS seats
         FROM products p WHERE p.owner_id = ? ORDER BY p.created_at DESC LIMIT 50`,
        [id],
      ),
      [],
    ),
    safe(
      db.all<AdminUserDetail['seats'][number]>(
        `SELECT s.id, s.role_label, s.role, s.status, p.name AS product, p.slug, s.claimed_at, s.reward_cents
         FROM seats s JOIN products p ON p.id = s.product_id WHERE s.judge_id = ? ORDER BY s.claimed_at DESC LIMIT 50`,
        [id],
      ),
      [],
    ),
    safe(
      db.all<AdminUserDetail['linked'][number]>(
        `SELECT u.id, u.handle, u.email, l.kind, l.created_at FROM account_links l
         JOIN users u ON u.id = CASE WHEN l.user_a = ? THEN l.user_b ELSE l.user_a END
         WHERE l.user_a = ? OR l.user_b = ? ORDER BY l.created_at DESC LIMIT 20`,
        [id, id, id],
      ),
      [],
    ),
    safe(db.all<AdminUserDetail['reportsAgainst'][number]>("SELECT reason, status, created_at FROM reports WHERE target_kind = 'user' AND target_id = ? ORDER BY created_at DESC LIMIT 20", [id]), []),
    safe(db.all<{ role: string }>('SELECT role FROM role_badges WHERE user_id = ? ORDER BY earned_at', [id]).then((r) => r.map((x) => x.role)), [] as string[]),
    n('SELECT COALESCE(SUM(points), 0) AS n FROM xp_events WHERE user_id = ?'),
    safe(db.all<AdminUserDetail['audit'][number]>('SELECT action, created_at, metadata_json FROM audit_events WHERE actor_id = ? ORDER BY created_at DESC LIMIT 30', [id]), []),
  ]);

  const [takes, messages, uploads, reportsFiled, disputes, views, upvotes, requests, timeEntries, notifications, unread, ledger, credit, paidOut, funded] = await Promise.all([
    n('SELECT COUNT(*) AS n FROM takes WHERE judge_id = ?'),
    n('SELECT COUNT(*) AS n FROM table_messages WHERE user_id = ?'),
    n('SELECT COUNT(*) AS n FROM uploads WHERE owner_id = ?'),
    n('SELECT COUNT(*) AS n FROM reports WHERE reporter_id = ?'),
    n('SELECT COUNT(*) AS n FROM disputes WHERE judge_id = ?'),
    n('SELECT COUNT(*) AS n FROM table_views WHERE user_id = ?'),
    n('SELECT COUNT(*) AS n FROM upvotes WHERE user_id = ?'),
    n('SELECT COUNT(*) AS n FROM seat_requests WHERE user_id = ?'),
    n('SELECT COALESCE(SUM(minutes), 0) AS n FROM time_entries WHERE user_id = ?'),
    n('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?'),
    n('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read_at IS NULL'),
    n('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM ledger_entries WHERE user_id = ?'),
    n('SELECT COALESCE(SUM(amount_cents), 0) AS n FROM credit_entries WHERE user_id = ?'),
    n("SELECT COALESCE(SUM(amount_cents), 0) AS n FROM payouts WHERE user_id = ? AND status <> 'failed'"),
    n("SELECT COALESCE(SUM(o.amount_cents), 0) AS n FROM orders o JOIN products p ON p.id = o.product_id WHERE p.owner_id = ? AND o.status = 'paid'"),
  ]);

  return {
    user,
    signIn: { google: providers.some((p) => p.provider === 'google'), password: Number(hasPw?.n ?? 0) === 1, providers },
    sessions: { active: Number(sess?.active ?? 0), lastSignIn: sess?.last ?? null, total: Number(sess?.total ?? 0) },
    counts: {
      projects: projects.length, seats: seats.length, takes, messages, uploads, reportsFiled, disputes, views, upvotes, requests,
      minutesLogged: timeEntries, notifications, unread,
    },
    money: { ledgerCents: ledger, creditCents: credit, paidOutCents: paidOut, fundedCents: funded },
    projects,
    seats,
    linked,
    reportsAgainst,
    badges,
    xp,
    audit: auditRows,
  };
}
