// Day-to-day workflow around a seat: the message thread (with contact-detail masking), "needs info" pauses,
// skipping a step, reminders, and the sweep that returns abandoned holds to the table.
import { getDb, nowIso, type Db } from './db.ts';
import { historyEnd } from './workspace.ts';
import { randomId } from './crypto.ts';
import { notify } from './notify.ts';
import { sendEmail } from './email.ts';
import { env, emailConfigured } from './env.ts';
import { hitRateLimit } from './ratelimit.ts';
import { audit } from './audit.ts';
import { logEvent, resetSeatRecord } from './protocol.ts';
import { getProduct, recordLapse, type ProductRow, type SeatRow } from './tables.ts';
import { autoApproveAt } from './takes.ts';

export const HOUR = 3_600_000;
export const MAX_PAUSE_MS = 5 * 86_400_000;

// ---------- contact-detail masking ----------

const HIDDEN = '[contact details hidden: keep the conversation on WhoIsMoth]';
const PATTERNS: RegExp[] = [
  /\b(?:whatsapp|telegram|skype|signal|discord|wechat|viber|line)\b\s*(?:id|handle|number|name|me)?\s*[:@]\s*[\w.+:@-]{3,}/gi, // "telegram: name", "telegram @name"
  /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, // email
  /(?:https?:\/\/)?(?:wa\.me|t\.me|telegram\.me|discord\.gg|discord\.com\/invite|signal\.me|m\.me|join\.skype\.com)\S*/gi, // messenger links
  /(?<![\w.])(?:\+?\d[\d\s().-]{7,}\d)(?![\w])/g, // phone numbers
];

/** Replaces emails, phone numbers and off-platform messenger handles. Returns the safe text and whether anything was hidden. */
export function maskContacts(text: string): { text: string; masked: boolean } {
  let out = text;
  let masked = false;
  for (const re of PATTERNS) {
    out = out.replace(re, () => {
      masked = true;
      return HIDDEN;
    });
  }
  return { text: out, masked };
}

// ---------- messages ----------

export interface MessageRow {
  id: string;
  seat_id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  attachment_id: string | null;
  masked: number;
  created_at: string;
}

interface Ctx {
  seat: SeatRow;
  product: ProductRow;
}

async function context(db: Db, seatId: string): Promise<Ctx | null> {
  const seat = await db.get<SeatRow>('SELECT * FROM seats WHERE id = ?', [seatId]);
  const product = seat ? await getProduct(seat.product_id, db) : null;
  return seat && product ? { seat, product } : null;
}

/** Only the creator and the seat's reviewer (and admins reading for a dispute) can see a thread. */
export async function canSeeThread(seatId: string, userId: string, isAdmin: boolean): Promise<boolean> {
  const db = await getDb();
  const c = await context(db, seatId);
  if (!c) return false;
  return isAdmin || c.seat.judge_id === userId || c.product.owner_id === userId;
}

export async function listMessages(seatId: string, userId: string, isAdmin = false): Promise<MessageRow[]> {
  if (!(await canSeeThread(seatId, userId, isAdmin))) return [];
  const db = await getDb();
  return db.all<MessageRow>(
    'SELECT m.id, m.seat_id, m.sender_id, u.name AS sender_name, m.body, m.attachment_id, m.masked, m.created_at FROM messages m JOIN users u ON u.id = m.sender_id WHERE m.seat_id = ? ORDER BY m.created_at, m.id LIMIT 300',
    [seatId],
  );
}

export async function postMessage(userId: string, seatId: string, body: unknown, attachmentId: unknown = null, now = new Date()): Promise<{ ok: true; masked: boolean } | { ok: false; error: string }> {
  const raw = typeof body === 'string' ? body.replace(/\r\n/g, '\n').trim() : '';
  if (raw.length < 1 || raw.length > 2000) return { ok: false, error: 'Write a message of up to 2000 characters.' };
  const rl = await hitRateLimit(`msg:${userId}`, 30, 3600, now.getTime());
  if (!rl.allowed) return { ok: false, error: `You are sending messages quickly. Try again in ${Math.ceil(rl.retryAfterSeconds / 60)} minutes.` };
  return (await getDb()).tx(async (db) => {
    const c = await context(db, seatId);
    if (!c || !c.seat.judge_id) return { ok: false as const, error: 'There is nobody to message at this seat yet.' };
    if (userId !== c.seat.judge_id && userId !== c.product.owner_id) return { ok: false as const, error: 'Not found.' };
    let att: string | null = null;
    if (typeof attachmentId === 'string' && attachmentId) {
      const up = await db.get<{ id: string }>('SELECT id FROM uploads WHERE id = ? AND owner_id = ? AND attached = 0', [attachmentId, userId]);
      if (!up) return { ok: false as const, error: 'That attachment is no longer available. Upload it again.' };
      await db.run('UPDATE uploads SET attached = 1 WHERE id = ?', [up.id]);
      att = up.id;
    }
    const m = maskContacts(raw);
    await db.run('INSERT INTO messages (id, seat_id, sender_id, body, attachment_id, masked, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [randomId(), seatId, userId, m.text, att, m.masked ? 1 : 0, nowIso(now)]);
    const other = userId === c.product.owner_id ? c.seat.judge_id : c.product.owner_id;
    await notify(other, `New message about ${c.product.name}.`, userId === c.product.owner_id ? `/seat/${seatId}` : `/p/${c.product.slug}#seat-${c.seat.position}`, db);
    // A creator's reply answers a "needs info" pause.
    if (c.seat.paused_at && userId === c.product.owner_id) await resumeIn(db, c, userId, now);
    return { ok: true as const, masked: m.masked };
  });
}

// ---------- needs-info pause ----------

async function resumeIn(db: Db, c: Ctx, actorId: string, now: Date): Promise<void> {
  if (!c.seat.paused_at) return;
  const paused = Math.min(now.getTime() - new Date(c.seat.paused_at).getTime(), MAX_PAUSE_MS);
  const hold = c.seat.hold_expires_at ? new Date(new Date(c.seat.hold_expires_at).getTime() + paused) : null;
  await db.run('UPDATE seats SET paused_at = NULL, paused_reason = NULL, hold_expires_at = ? WHERE id = ?', [hold ? nowIso(hold) : null, c.seat.id]);
  await logEvent(db, c.seat.id, 'resumed', `The hold clock restarted after ${Math.max(1, Math.round(paused / HOUR))} hour(s) paused`, actorId, now);
  if (c.seat.judge_id && actorId !== c.seat.judge_id) await notify(c.seat.judge_id, `${c.product.name}: the creator answered. Your hold clock is running again.`, `/seat/${c.seat.id}`, db);
}

/** The reviewer is missing something they need from the creator. The hold clock stops until the creator replies (5 days at most). */
export async function requestInfo(judgeId: string, seatId: string, question: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const q = question.trim();
  if (q.length < 10 || q.length > 600) return { ok: false, error: 'Say what you need from the creator (10–600 characters).' };
  return (await getDb()).tx(async (db) => {
    const c = await context(db, seatId);
    if (!c || c.seat.judge_id !== judgeId) return { ok: false as const, error: 'Not found.' };
    if (c.seat.status !== 'taken' && c.seat.status !== 'revision') return { ok: false as const, error: 'You can only pause a seat you are working on.' };
    if (c.seat.paused_at) return { ok: false as const, error: 'This seat is already paused.' };
    const used = await db.get<{ n: number }>("SELECT COUNT(*) AS n FROM contribution_events WHERE seat_id = ? AND kind = 'paused'", [seatId]);
    if (Number(used?.n ?? 0) >= 2) return { ok: false as const, error: 'A seat can be paused twice. Message the creator instead.' };
    await db.run('UPDATE seats SET paused_at = ?, paused_reason = ? WHERE id = ?', [nowIso(now), q, seatId]);
    await db.run('INSERT INTO messages (id, seat_id, sender_id, body, masked, created_at) VALUES (?, ?, ?, ?, 0, ?)', [randomId(), seatId, judgeId, maskContacts(`Needs info: ${q}`).text, nowIso(now)]);
    await logEvent(db, seatId, 'paused', q.slice(0, 300), judgeId, now);
    await notify(c.product.owner_id, `${c.product.name}: a reviewer needs information from you. Their hold clock is paused until you reply.`, `/p/${c.product.slug}#seat-${c.seat.position}`, db);
    return { ok: true as const };
  });
}

export async function resumeSeat(userId: string, seatId: string, now = new Date()): Promise<boolean> {
  return (await getDb()).tx(async (db) => {
    const c = await context(db, seatId);
    if (!c || !c.seat.paused_at || (userId !== c.product.owner_id && userId !== c.seat.judge_id)) return false;
    await resumeIn(db, c, userId, now);
    return true;
  });
}

// ---------- skipping a step ----------

/** Creator skips an open seat (for example a Security tester they do not need). Sequential tables then move on. */
export async function skipSeat(ownerId: string, seatId: string, skip: boolean, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  return (await getDb()).tx(async (db) => {
    const c = await context(db, seatId);
    if (!c || c.product.owner_id !== ownerId) return { ok: false as const, error: 'Not found.' };
    if (skip && (c.seat.status !== 'open' || c.seat.judge_id)) return { ok: false as const, error: 'Only a seat nobody holds can be skipped.' };
    await db.run('UPDATE seats SET skipped_at = ? WHERE id = ?', [skip ? nowIso(now) : null, seatId]);
    await audit(skip ? 'seat.skipped' : 'seat.unskipped', ownerId, { seatId }, db);
    return { ok: true as const };
  });
}

// ---------- sweeps and reminders (daily cron) ----------

async function tell(db: Db, userId: string, text: string, href: string, subject: string): Promise<void> {
  await notify(userId, text, href, db);
  if (!emailConfigured()) return;
  const u = await db.get<{ email: string; notify_email: number }>('SELECT email, notify_email FROM users WHERE id = ?', [userId]);
  if (u?.notify_email) await sendEmail(env(), u.email, subject, `${text}\n\n${env().appUrl}${href}`);
}

async function once(db: Db, seatId: string, kind: string, now: Date): Promise<boolean> {
  return (await db.run('INSERT INTO seat_reminders (seat_id, kind, sent_at) VALUES (?, ?, ?) ON CONFLICT (seat_id, kind) DO NOTHING', [seatId, kind, nowIso(now)])) > 0;
}

export interface SweepResult {
  holdReminders: number;
  approveReminders: number;
  lapsed: number;
  resumed: number;
}

export async function runReminders(now = new Date()): Promise<SweepResult> {
  const db = await getDb();
  const iso = nowIso(now);
  const out: SweepResult = { holdReminders: 0, approveReminders: 0, lapsed: 0, resumed: 0 };

  // Reviewers: 24h and 6h before the hold ends.
  const holds = await db.all<SeatRow & { pname: string }>(
    "SELECT s.*, p.name AS pname FROM seats s JOIN products p ON p.id = s.product_id WHERE s.status = 'taken' AND s.paused_at IS NULL AND s.hold_expires_at IS NOT NULL AND s.judge_id IS NOT NULL AND s.hold_expires_at > ?",
    [iso],
  );
  for (const s of holds) {
    const left = new Date(s.hold_expires_at!).getTime() - now.getTime();
    const kind = left <= 6 * HOUR ? 'hold_6h' : left <= 24 * HOUR ? 'hold_24h' : null;
    if (!kind) continue;
    if (kind === 'hold_6h' && (await db.get('SELECT 1 AS x FROM seat_reminders WHERE seat_id = ? AND kind = ?', [s.id, 'hold_6h']))) continue;
    if (!(await once(db, s.id, kind, now))) continue;
    // A 24h reminder that was missed (cron runs daily) is covered by the 6h one, so both may fire on the same pass: only the nearer one is sent.
    await tell(db, s.judge_id!, `${s.pname}: your seat hold ends in about ${kind === 'hold_6h' ? '6' : '24'} hours. Submit your take or leave the seat so someone else can use it.`, `/seat/${s.id}`, 'Your WhoIsMoth seat is about to expire');
    out.holdReminders++;
  }

  // Creators: day 2 and day 4 after a take is submitted, before it approves itself.
  const waiting = await db.all<SeatRow & { pname: string; owner_id: string; slug: string }>(
    "SELECT s.*, p.name AS pname, p.owner_id, p.slug FROM seats s JOIN products p ON p.id = s.product_id WHERE s.status = 'submitted' AND s.submitted_at IS NOT NULL",
  );
  for (const s of waiting) {
    const age = now.getTime() - new Date(s.submitted_at!).getTime();
    const kind = age >= 4 * 86_400_000 ? 'approve_d4' : age >= 2 * 86_400_000 ? 'approve_d2' : null;
    if (!kind) continue;
    if (kind === 'approve_d4' && (await db.get('SELECT 1 AS x FROM seat_reminders WHERE seat_id = ? AND kind = ?', [s.id, 'approve_d4']))) continue;
    if (!(await once(db, s.id, kind, now))) continue;
    const due = autoApproveAt(s);
    await tell(db, s.owner_id, `${s.pname}: a take is waiting for your decision. It approves itself on ${due ? due.toISOString().slice(0, 10) : 'day 5'} if you do nothing.`, `/p/${s.slug}#seat-${s.position}`, 'A take is waiting for your decision');
    out.approveReminders++;
  }

  // Pauses never last more than five days.
  const paused = await db.all<SeatRow>("SELECT * FROM seats WHERE paused_at IS NOT NULL AND paused_at <= ?", [nowIso(new Date(now.getTime() - MAX_PAUSE_MS))]);
  for (const s of paused) {
    const c = await context(db, s.id);
    if (c) {
      await db.tx((t) => resumeIn(t, c, c.product.owner_id, now));
      out.resumed++;
    }
  }

  // Holds that ran out without a submission go back to the table, and the lapse counts against the reviewer's record.
  const lapsed = await db.all<SeatRow & { pname: string }>(
    "SELECT s.*, p.name AS pname FROM seats s JOIN products p ON p.id = s.product_id WHERE s.status = 'taken' AND s.paused_at IS NULL AND s.hold_expires_at IS NOT NULL AND s.hold_expires_at <= ? AND s.judge_id IS NOT NULL",
    [iso],
  );
  for (const s of lapsed) {
    await db.tx(async (t) => {
      const fresh = await t.get<SeatRow>("SELECT * FROM seats WHERE id = ? AND status = 'taken' AND hold_expires_at <= ?", [s.id, iso]);
      if (!fresh?.judge_id) return;
      await recordLapse(t, fresh.judge_id, fresh.id, now);
      await historyEnd(t, fresh.id, fresh.judge_id, 'lapsed', now);
      await t.run("UPDATE seats SET status = 'open', judge_id = NULL, via_spin = 0, claimed_at = NULL, hold_expires_at = NULL, terms_accepted_at = NULL, terms_snapshot = '', hold_ms = NULL WHERE id = ?", [fresh.id]);
      await t.run('DELETE FROM takes WHERE seat_id = ?', [fresh.id]);
      await resetSeatRecord(t, fresh.id);
      await notify(fresh.judge_id, `${s.pname}: your seat hold ended and the seat went back to the table.`, '/dashboard', t);
    });
    out.lapsed++;
  }
  return out;
}
