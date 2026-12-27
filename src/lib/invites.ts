// Invite links for single seats: "Invite someone to the table" (for example from LinkedIn).
// Whoever opens a link is told who invited them and to which role, signs up if needed,
// and continues at that product. Private tables are reachable through an accepted invite.
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';
import { ROLES, type RoleKey } from './roles.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';

const TOKEN = /^[A-Za-z0-9_-]{20,64}$/;
export const MAX_ACTIVE_INVITES_PER_TABLE = 10;

export interface InviteRow {
  id: string;
  product_id: string;
  seat_id: string;
  token: string;
  created_by: string;
  accepted_by: string | null;
  accepted_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

/** The owner's link for one open seat. Asking again returns the same link until it is revoked. */
export async function createInvite(ownerId: string, seatId: string, now = new Date()): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const db = await getDb();
  const seat = await db.get<{ id: string; product_id: string; status: string; owner_id: string }>(
    'SELECT s.id, s.product_id, s.status, p.owner_id FROM seats s JOIN products p ON p.id = s.product_id WHERE s.id = ?',
    [seatId],
  );
  if (!seat || seat.owner_id !== ownerId) return { ok: false, error: 'You can only invite people to your own table.' };
  if (seat.status !== 'open') return { ok: false, error: 'That seat is already taken.' };
  const existing = await db.get<{ token: string }>('SELECT token FROM invites WHERE seat_id = ? AND revoked_at IS NULL', [seatId]);
  if (existing) return { ok: true, token: existing.token };
  const active = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM invites WHERE product_id = ? AND revoked_at IS NULL', [seat.product_id]);
  if (Number(active?.n ?? 0) >= MAX_ACTIVE_INVITES_PER_TABLE) return { ok: false, error: 'This table has a lot of open invite links already.' };
  const token = randomId(24);
  await db.run('INSERT INTO invites (id, product_id, seat_id, token, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?)', [randomId(), seat.product_id, seatId, token, ownerId, nowIso(now)]);
  await audit('invite.created', ownerId, { seatId }, db);
  return { ok: true, token };
}

export async function revokeInvite(ownerId: string, seatId: string, now = new Date()): Promise<boolean> {
  const db = await getDb();
  const n = await db.run(
    `UPDATE invites SET revoked_at = ? WHERE seat_id = ? AND revoked_at IS NULL
       AND product_id IN (SELECT id FROM products WHERE owner_id = ?)`,
    [nowIso(now), seatId, ownerId],
  );
  return n > 0;
}

export async function activeInvites(productId: string): Promise<Map<string, string>> {
  const db = await getDb();
  const rows = await db.all<{ seat_id: string; token: string }>('SELECT seat_id, token FROM invites WHERE product_id = ? AND revoked_at IS NULL', [productId]);
  return new Map(rows.map((r) => [r.seat_id, r.token]));
}

export interface InviteView {
  token: string;
  role: RoleKey;
  rewardCents: number;
  seatOpen: boolean;
  seatId: string;
  productId: string;
  productName: string;
  productTagline: string;
  slug: string;
  inviterName: string;
  inviterHandle: string;
  ownerId: string;
  acceptedBy: string | null;
}

export async function getInvite(token: unknown): Promise<InviteView | null> {
  if (typeof token !== 'string' || !TOKEN.test(token)) return null;
  const db = await getDb();
  const r = await db.get<{ role: RoleKey; reward_cents: number; status: string; seat_id: string; product_id: string; name: string; tagline: string; slug: string; pstatus: string; iname: string; ihandle: string; owner_id: string; accepted_by: string | null }>(
    `SELECT s.role, s.reward_cents, s.status, i.seat_id, i.product_id, p.name, p.tagline, p.slug, p.status AS pstatus,
            u.name AS iname, u.handle AS ihandle, p.owner_id, i.accepted_by
     FROM invites i JOIN seats s ON s.id = i.seat_id JOIN products p ON p.id = i.product_id JOIN users u ON u.id = i.created_by
     WHERE i.token = ? AND i.revoked_at IS NULL`,
    [token],
  );
  if (!r || r.pstatus === 'hidden') return null;
  return {
    token,
    role: r.role,
    rewardCents: r.reward_cents,
    seatOpen: r.status === 'open',
    seatId: r.seat_id,
    productId: r.product_id,
    productName: r.name,
    productTagline: r.tagline,
    slug: r.slug,
    inviterName: r.iname,
    inviterHandle: r.ihandle,
    ownerId: r.owner_id,
    acceptedBy: r.accepted_by,
  };
}

/** Signed-in person opens the link: remember it (this unlocks private tables for them) and tell the owner once. */
export async function acceptInvite(token: string, userId: string, now = new Date()): Promise<InviteView | null> {
  const inv = await getInvite(token);
  if (!inv) return null;
  if (userId === inv.ownerId) return inv;
  const db = await getDb();
  const first = await db.run('UPDATE invites SET accepted_by = ?, accepted_at = ? WHERE token = ? AND accepted_by IS NULL', [userId, nowIso(now), token]);
  if (first > 0) await notify(inv.ownerId, `Someone opened your invite for the ${ROLES[inv.role].name} seat on ${inv.productName}.`, `/p/${inv.slug}`, db);
  return inv;
}

export async function hasAcceptedInvite(productId: string, userId: string | null): Promise<boolean> {
  if (!userId) return false;
  const db = await getDb();
  return Boolean(await db.get('SELECT 1 AS x FROM invites WHERE product_id = ? AND accepted_by = ?', [productId, userId]));
}
