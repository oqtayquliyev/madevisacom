// Seat requests: someone who wants a seat first asks the client. The client sees the request on the table page and approves or declines. When a table is set to "approve who sits", the seat can only be
// taken by someone whose request was approved. Otherwise a request is a polite way to ask and nothing more.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';
import { hitRateLimit } from './ratelimit.ts';
import { notify } from './notify.ts';
import { audit } from './audit.ts';
import { ROLES, type RoleKey } from './roles.ts';
import { checkMessage } from './chatFilter.ts';
import { hasConnects } from './connects.ts';

export const APPROVAL_VALID_MS = 48 * 3_600_000;
const MAX_PENDING_PER_PRODUCT = 25;
const MAX_PENDING_PER_USER = 6;

export interface SeatRequest {
  id: string;
  seatId: string;
  role: RoleKey;
  handle: string;
  name: string;
  status: 'pending' | 'approved' | 'declined' | 'cancelled';
  at: string;
  mine: boolean;
  /** The proposal: only the client (and the sender) can read it. */
  note: string;
  link: string;
  imageUrl: string | null;
}

interface Row {
  id: string;
  seat_id: string;
  product_id: string;
  user_id: string;
  status: SeatRequest['status'];
  created_at: string;
  decided_at: string | null;
  note: string;
  link: string;
  upload_id: string | null;
}

export type RequestResult = { ok: true; request: { id: string; status: SeatRequest['status'] } } | { ok: false; error: string };

import { PROPOSAL_MIN, PROPOSAL_MAX } from './requestLimits.ts';
export { PROPOSAL_MIN, PROPOSAL_MAX };
export interface ProposalIn {
  text: string;
  link?: string;
  uploadId?: string | null;
}
const BLOCKED_HOSTS = /(^|\.)(t\.me|wa\.me|discord\.gg|discord\.com|paypal\.me|bit\.ly|tinyurl\.com|cutt\.ly|goo\.gl|linktr\.ee)$/i;

/** One https link, no logins in it, no raw IP addresses, no chat or payment shortcuts. Returns '' when empty. */
export function cleanProposalLink(raw: unknown): { ok: true; link: string } | { ok: false; error: string } {
  if (raw === undefined || raw === null || raw === '') return { ok: true, link: '' };
  if (typeof raw !== 'string') return { ok: false, error: 'That link does not look right.' };
  const t = raw.trim();
  if (!t) return { ok: true, link: '' };
  if (t.length > 200 || /\s/.test(t)) return { ok: false, error: 'Use one short link (200 characters at most).' };
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return { ok: false, error: 'Links must start with https://' };
  }
  if (u.protocol !== 'https:' || u.username || u.password) return { ok: false, error: 'Links must start with https:// and have no login in them.' };
  if (!u.hostname.includes('.') || /^[\d.]+$/.test(u.hostname) || u.hostname.includes(':') || BLOCKED_HOSTS.test(u.hostname)) return { ok: false, error: 'That kind of link is not allowed. Link to your portfolio or work.' };
  return { ok: true, link: u.toString().slice(0, 200) };
}

export async function requestSeat(userId: string, seatId: string, proposal?: ProposalIn, now = new Date()): Promise<RequestResult> {
  const db = await getDb();
  const seat = await db.get<{ id: string; product_id: string; role: RoleKey; status: string; judge_id: string | null; hold_expires_at: string | null; skipped_at: string | null }>('SELECT id, product_id, role, status, judge_id, hold_expires_at, skipped_at FROM seats WHERE id = ?', [String(seatId)]);
  if (!seat) return { ok: false, error: 'That seat does not exist.' };
  const p = await db.get<{ id: string; owner_id: string; slug: string; name: string; status: string; deadline_at: string }>('SELECT id, owner_id, slug, name, status, deadline_at FROM products WHERE id = ?', [seat.product_id]);
  if (!p || p.status !== 'open' || p.deadline_at <= nowIso(now)) return { ok: false, error: 'This table is not open.' };
  if (p.owner_id === userId) return { ok: false, error: 'This is your own table.' };
  const free = seat.status === 'open' || (seat.status === 'taken' && seat.hold_expires_at !== null && seat.hold_expires_at <= nowIso(now));
  if (!free || seat.skipped_at) return { ok: false, error: 'That seat is taken.' };
  const me = await db.get<{ name: string; handle: string; email_verified_at: string | null; deleted_at: string | null }>('SELECT name, handle, email_verified_at, deleted_at FROM users WHERE id = ?', [userId]);
  if (!me || me.deleted_at) return { ok: false, error: 'Sign in first.' };
  if (!me.email_verified_at) return { ok: false, error: 'Verify your email before asking for a seat.' };
  if (await db.get('SELECT 1 AS x FROM seats WHERE product_id = ? AND judge_id = ? AND status <> ?', [p.id, userId, 'open'])) return { ok: false, error: 'You already have a seat at this table.' };
  if (!(await hitRateLimit(`seatreq:${userId}`, 12, 3600, now.getTime())).allowed) return { ok: false, error: 'You are asking for seats very quickly. Wait a little.' };
  let note = '';
  let link = '';
  let uploadId: string | null = null;
  if (!proposal) return { ok: false, error: 'Write a short proposal for the client first.' };
  {
    const chk = checkMessage(proposal.text, null, null, PROPOSAL_MAX);
    if (!chk.ok) return { ok: false, error: chk.error };
    if (chk.text.length < PROPOSAL_MIN) return { ok: false, error: `Tell the client a bit more: at least ${PROPOSAL_MIN} characters.` };
    note = chk.text;
    const l = cleanProposalLink(proposal.link);
    if (!l.ok) return l;
    link = l.link;
    if (proposal.uploadId) {
      const up = await db.get<{ owner_id: string; purpose: string; attached: number }>('SELECT owner_id, purpose, attached FROM uploads WHERE id = ?', [String(proposal.uploadId)]);
      if (!up || up.owner_id !== userId || up.purpose !== 'proposal' || up.attached) return { ok: false, error: 'That attachment is not valid. Upload it again.' };
      uploadId = String(proposal.uploadId);
    }
    // one proposal per person per table, ever: no resending, no spamming a client
    if (await db.get("SELECT 1 AS x FROM seat_requests WHERE product_id = ? AND user_id = ? AND note <> ''", [p.id, userId])) return { ok: false, error: 'You already sent a proposal to this table. You can only send one.' };
  }
  const existing = await db.get<Row>('SELECT * FROM seat_requests WHERE seat_id = ? AND user_id = ?', [seat.id, userId]);
  if (existing?.status === 'pending') return { ok: true, request: { id: existing.id, status: 'pending' } };
  if (existing?.status === 'approved' && existing.decided_at && existing.decided_at > nowIso(new Date(now.getTime() - APPROVAL_VALID_MS))) return { ok: true, request: { id: existing.id, status: 'approved' } };
  if (existing?.status === 'declined' && existing.decided_at && existing.decided_at > nowIso(new Date(now.getTime() - 24 * 3_600_000))) return { ok: false, error: 'The client said no to this one. You can ask again tomorrow.' };
  const mine = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seat_requests WHERE user_id = ? AND status = 'pending'", [userId]);
  if (Number(mine?.n ?? 0) >= MAX_PENDING_PER_USER) return { ok: false, error: 'You have several requests waiting already. Wait for answers first.' };
  const theirs = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM seat_requests WHERE product_id = ? AND status = 'pending'", [p.id]);
  if (Number(theirs?.n ?? 0) >= MAX_PENDING_PER_PRODUCT) return { ok: false, error: 'This client has a lot of requests waiting. Try again later.' };
  if (!existing && !(await hasConnects(userId, now, db))) return { ok: false, error: 'You have used all 60 Connects in this cycle. They top back up to 60 on your monthly renewal day.' };
  const id = existing?.id ?? randomId();
  if (existing) await db.run("UPDATE seat_requests SET status = 'pending', created_at = ?, decided_at = NULL, note = ?, link = ?, upload_id = ? WHERE id = ?", [nowIso(now), note || existing.note, link || existing.link, uploadId ?? existing.upload_id, id]);
  else await db.run("INSERT INTO seat_requests (id, seat_id, product_id, user_id, status, note, link, upload_id, created_at) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?)", [id, seat.id, p.id, userId, note, link, uploadId, nowIso(now)]);
  if (uploadId) await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [uploadId]);
  await notify(p.owner_id, `${me.name} asked for the ${ROLES[seat.role]?.name ?? 'open'} seat at ${p.name}.`, `/p/${p.slug}`, db);
  await audit('seat.requested', userId, { productId: p.id, seatId: seat.id }, db);
  return { ok: true, request: { id, status: 'pending' } };
}

export async function cancelRequest(userId: string, requestId: string): Promise<boolean> {
  const db = await getDb();
  return (await db.run("UPDATE seat_requests SET status = 'cancelled', decided_at = ? WHERE id = ? AND user_id = ? AND status = 'pending'", [nowIso(), String(requestId), userId])) > 0;
}

export async function decideRequest(userId: string, admin: boolean, requestId: string, approve: boolean, now = new Date()): Promise<{ ok: true; status: 'approved' | 'declined' } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const r = await db.get<Row>('SELECT * FROM seat_requests WHERE id = ?', [String(requestId)]);
    if (!r) return { ok: false as const, error: 'Request not found.' };
    const p = await db.get<{ owner_id: string; slug: string; name: string }>('SELECT owner_id, slug, name FROM products WHERE id = ?', [r.product_id]);
    if (!p || (p.owner_id !== userId && !admin)) return { ok: false as const, error: 'Only the client can answer this.' };
    if (r.status !== 'pending') return { ok: false as const, error: 'That request was already answered.' };
    const seat = await db.get<{ role: RoleKey; status: string; hold_expires_at: string | null }>('SELECT role, status, hold_expires_at FROM seats WHERE id = ?', [r.seat_id]);
    if (approve) {
      const free = seat && (seat.status === 'open' || (seat.status === 'taken' && seat.hold_expires_at !== null && seat.hold_expires_at <= nowIso(now)));
      if (!free) return { ok: false as const, error: 'That seat is taken already.' };
      await db.run("UPDATE seat_requests SET status = 'declined', decided_at = ? WHERE seat_id = ? AND id <> ? AND status = 'pending'", [nowIso(now), r.seat_id, r.id]);
    }
    await db.run('UPDATE seat_requests SET status = ?, decided_at = ? WHERE id = ?', [approve ? 'approved' : 'declined', nowIso(now), r.id]);
    const role = ROLES[seat?.role as RoleKey]?.name ?? 'open';
    await notify(r.user_id, approve ? `Good news: the client approved your request for the ${role} seat at ${p.name}. Take it before someone else does.` : `The client could not seat you as ${role} at ${p.name} this time.`, `/p/${p.slug}`, db, { email: approve ? 'your application was accepted' : 'about your application' });
    await audit(approve ? 'seat.request.approved' : 'seat.request.declined', userId, { productId: r.product_id, seatId: r.seat_id, requestId: r.id }, db);
    return { ok: true as const, status: approve ? ('approved' as const) : ('declined' as const) };
  });
}

/** True when this person may take the seat on a table that asks for approval. */
export async function hasApproval(userId: string, seatId: string, now = new Date(), tx?: Db): Promise<boolean> {
  const db = tx ?? (await getDb());
  const r = await db.get<Row>("SELECT * FROM seat_requests WHERE seat_id = ? AND user_id = ? AND status = 'approved'", [seatId, userId]);
  return Boolean(r?.decided_at && r.decided_at > nowIso(new Date(now.getTime() - APPROVAL_VALID_MS)));
}

/** A claimed seat closes the other requests for it. */
export async function settleRequests(seatId: string, claimerId: string, now = new Date(), tx?: Db): Promise<void> {
  const db = tx ?? (await getDb());
  await db.run("UPDATE seat_requests SET status = 'declined', decided_at = ? WHERE seat_id = ? AND user_id <> ? AND status = 'pending'", [nowIso(now), seatId, claimerId]);
}

export interface RequestsView {
  /** Everyone's pending requests when the viewer is the client (or an admin). Otherwise only role and seat, no names. */
  pending: SeatRequest[];
  mine: SeatRequest[];
  isOwner: boolean;
  approveSeats: boolean;
}

export async function requestsFor(productId: string, viewerId: string | null, admin: boolean, now = new Date()): Promise<RequestsView | null> {
  const db = await getDb();
  const p = await db.get<{ owner_id: string; approve_seats: number }>('SELECT owner_id, approve_seats FROM products WHERE id = ?', [String(productId)]);
  if (!p) return null;
  const isOwner = Boolean(viewerId) && (p.owner_id === viewerId || admin);
  const rows = await db.all<Row & { handle: string; name: string; role: RoleKey }>(
    `SELECT r.*, u.handle AS handle, u.name AS name, s.role AS role FROM seat_requests r JOIN users u ON u.id = r.user_id JOIN seats s ON s.id = r.seat_id
     WHERE r.product_id = ? AND (r.status = 'pending' OR (r.user_id = ? AND r.decided_at > ?)) ORDER BY r.created_at ASC LIMIT 60`,
    [productId, viewerId ?? '', nowIso(new Date(now.getTime() - APPROVAL_VALID_MS))],
  );
  const view = (r: (typeof rows)[number], reveal: boolean): SeatRequest => ({ id: r.id, seatId: r.seat_id, role: r.role, handle: reveal ? r.handle : '', name: reveal ? r.name : 'Someone', status: r.status, at: r.created_at, mine: r.user_id === viewerId, note: reveal ? r.note : '', link: reveal ? r.link : '', imageUrl: reveal && r.upload_id ? `/api/uploads/${r.upload_id}` : null });
  return {
    pending: rows.filter((r) => r.status === 'pending').map((r) => view(r, isOwner || r.user_id === viewerId)),
    mine: rows.filter((r) => r.user_id === viewerId).map((r) => view(r, true)),
    isOwner,
    approveSeats: Boolean(p.approve_seats),
  };
}
