// GET/POST /api/human/profile — the signed-in person's saved capability profile and role-market filters.
import { currentUser } from '@/lib/session.ts';
import { getProfile, saveProfile } from '@/lib/human/store.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const u = await currentUser();
  if (!u) return Response.json({ signedIn: false });
  return Response.json({ signedIn: true, profile: await getProfile(u.id) });
}

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'Sign in to save your profile.' }, { status: 401 });
  if (!(await hitRateLimit(`hxprofile:${u.id}`, 60, 600)).allowed) return Response.json({ error: 'Saving too often. Wait a minute.' }, { status: 429 });
  // Same-origin only: the form posts JSON from our own pages.
  const origin = req.headers.get('origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return Response.json({ error: 'Bad origin' }, { status: 403 });
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }
  const arr = (v: unknown) => (Array.isArray(v) ? v.map(String) : undefined);
  const saved = await saveProfile(u.id, { caps: arr(body.caps), env: arr(body.env), prefs: arr(body.prefs), filters: typeof body.filters === 'string' ? body.filters : undefined });
  return Response.json({ ok: true, profile: saved });
}
