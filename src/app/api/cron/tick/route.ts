// Daily housekeeping (Cloudflare cron trigger → worker.ts): remind people, release abandoned holds, auto-approve takes creators left
// undecided, move disputes along, extend or settle tables at their deadline (unfilled seats become credit),
// warn creators with poor decision records, and clear expired sessions, tokens and old keys.
import { safeEqual } from '@/lib/crypto.ts';
import { runDaily } from '@/lib/cron.ts';

export const runtime = 'nodejs';
export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get('authorization') ?? '';
  if (!secret || !safeEqual(auth, `Bearer ${secret}`)) return new Response('unauthorized', { status: 401 });
  return Response.json(await runDaily());
}
