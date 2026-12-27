// Table meetings with voice. Audio itself flows browser to browser (WebRTC); the server only relays the small
// connection messages ("signals") between people at one table, and only to the client and the people seated there.
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';

export const SIGNAL_TTL_MS = 120_000;
export const PEER_TTL_MS = 12_000;
const KINDS = new Set(['hello', 'offer', 'answer', 'ice', 'bye']);
const MAX_PAYLOAD = 6000;

export interface SignalIn {
  to?: string;
  kind: string;
  payload?: string;
}
export interface SignalOut {
  id: string;
  from: string;
  to: string;
  kind: string;
  payload: string;
}
export interface VoicePeer {
  handle: string;
  name: string;
  muted: boolean;
}

/** The client and the people seated at the table may join its meeting; nobody else. */
export async function canJoinVoice(userId: string, productId: string): Promise<boolean> {
  const db = await getDb();
  const p = await db.get<{ owner_id: string; status: string }>('SELECT owner_id, status FROM products WHERE id = ?', [productId]);
  if (!p || p.status === 'hidden') return false;
  if (p.owner_id === userId) return true;
  return Boolean(await db.get('SELECT 1 AS x FROM seats WHERE product_id = ? AND judge_id = ?', [productId, userId]));
}

export function cleanSignals(raw: unknown): SignalIn[] {
  if (!Array.isArray(raw)) return [];
  const out: SignalIn[] = [];
  for (const r of raw.slice(0, 20)) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    if (typeof o.kind !== 'string' || !KINDS.has(o.kind)) continue;
    const payload = typeof o.payload === 'string' ? o.payload : '';
    if (payload.length > MAX_PAYLOAD) continue;
    const to = typeof o.to === 'string' && /^[a-z0-9_-]{1,40}$/i.test(o.to) ? o.to : '';
    out.push({ kind: o.kind, to, payload });
  }
  return out;
}

/** Store my signals, then return what other people sent me (or everybody) since `since`, plus who is in the call. */
export async function exchangeSignals(
  user: { id: string; handle: string; name: string },
  productId: string,
  send: SignalIn[],
  since: string,
  now = new Date(),
): Promise<{ signals: SignalOut[]; peers: VoicePeer[]; at: string } | null> {
  if (!(await canJoinVoice(user.id, productId))) return null;
  const db = await getDb();
  for (const s of send) {
    await db.run('INSERT INTO voice_signals (id, product_id, from_handle, to_handle, kind, payload, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [randomId(), productId, user.handle, s.to ?? '', s.kind, s.payload ?? '', nowIso(now)]);
  }
  if (Math.random() < 0.05) await db.run('DELETE FROM voice_signals WHERE created_at < ?', [nowIso(new Date(now.getTime() - SIGNAL_TTL_MS))]);
  const floor = nowIso(new Date(now.getTime() - SIGNAL_TTL_MS));
  const from = /^\d{4}-\d\d-\d\dT/.test(since) && since > floor ? since : floor;
  const rows = await db.all<{ id: string; from_handle: string; to_handle: string; kind: string; payload: string }>(
    `SELECT id, from_handle, to_handle, kind, payload FROM voice_signals
     WHERE product_id = ? AND created_at >= ? AND from_handle <> ? AND (to_handle = '' OR to_handle = ?) ORDER BY created_at ASC LIMIT 200`,
    [productId, from, user.handle, user.handle],
  );
  const hellos = await db.all<{ from_handle: string; payload: string; name: string }>(
    `SELECT v.from_handle, v.payload, u.name FROM voice_signals v JOIN users u ON u.handle = v.from_handle
     WHERE v.product_id = ? AND v.kind = 'hello' AND v.created_at > ? AND v.from_handle <> ? ORDER BY v.created_at ASC`,
    [productId, nowIso(new Date(now.getTime() - PEER_TTL_MS)), user.handle],
  );
  const byHandle = new Map<string, VoicePeer>();
  for (const h of hellos) {
    let muted = false;
    try {
      muted = Boolean((JSON.parse(h.payload) as { muted?: boolean }).muted);
    } catch {
      /* default */
    }
    byHandle.set(h.from_handle, { handle: h.from_handle, name: h.name, muted });
  }
  // a "bye" after the latest hello means they left
  const byes = rows.filter((r) => r.kind === 'bye').map((r) => r.from_handle);
  for (const b of byes) byHandle.delete(b);
  return {
    signals: rows.filter((r) => r.kind !== 'hello').map((r) => ({ id: r.id, from: r.from_handle, to: r.to_handle, kind: r.kind, payload: r.payload })),
    peers: [...byHandle.values()],
    at: nowIso(new Date(now.getTime() - 1500)),
  };
}
