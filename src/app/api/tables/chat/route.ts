// The private table channel: GET ?product=<id>&since=<iso> → { messages, members } (members only).
import { currentUser, isAdmin } from '@/lib/session.ts';
import { listChat } from '@/lib/workspace.ts';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const product = url.searchParams.get('product') ?? '';
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(product)) return Response.json({ ok: false, error: 'Unknown table.' }, { status: 400 });
  const since = url.searchParams.get('since');
  const user = await currentUser();
  if (!user) return Response.json({ ok: false, error: 'Sign in to read the table chat.' }, { status: 401 });
  const r = await listChat(product, user.id, await isAdmin(user), since && /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(since) ? since : null);
  return Response.json(r, { status: r.ok ? 200 : 403, headers: { 'Cache-Control': 'no-store' } });
}
