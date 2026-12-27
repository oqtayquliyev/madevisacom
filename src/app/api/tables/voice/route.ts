// Table meeting signalling for the built-in voice room: POST { room: productId, send: [...], since } -> { signals, peers, at }.
import { currentUser } from '@/lib/session.ts';
import { cleanSignals, exchangeSignals } from '@/lib/meetingVoice.ts';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: 'Sign in to join the meeting.' }, { status: 401 });
  let body: { room?: unknown; send?: unknown; since?: unknown };
  try {
    const text = await req.text();
    if (text.length > 60_000) return Response.json({ ok: false }, { status: 413 });
    body = JSON.parse(text);
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const room = typeof body.room === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(body.room) ? body.room : '';
  if (!room) return Response.json({ ok: false }, { status: 400 });
  const since = typeof body.since === 'string' ? body.since : '';
  const out = await exchangeSignals({ id: user.id, handle: user.handle, name: user.name }, room, cleanSignals(body.send), since);
  if (!out) return Response.json({ ok: false, error: 'Only the client and the people seated at this table can join its meeting.' }, { status: 403 });
  return Response.json({ ok: true, ...out }, { headers: { 'Cache-Control': 'no-store' } });
}
