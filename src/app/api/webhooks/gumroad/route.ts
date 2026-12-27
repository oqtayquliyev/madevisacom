// Gumroad Ping. Configure in Gumroad → Settings → Advanced → Ping as
//   https://<your-domain>/api/webhooks/gumroad?token=<GUMROAD_WEBHOOK_SECRET>
// The token only screens out noise; every sale is re-verified with Gumroad's API.
import { handleGumroadPing } from '@/lib/payments.ts';
import { env } from '@/lib/env.ts';
import { audit } from '@/lib/audit.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { clientKey } from '@/lib/session.ts';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const token = new URL(req.url).searchParams.get('token');
  const result = await handleGumroadPing(await req.text(), token, env());
  if (result.outcome === 'bad_token' && (await hitRateLimit(await clientKey('webhook_bad_token'), 5, 3600)).allowed) {
    await audit('security.webhook_bad_token', null);
  }
  return new Response(result.outcome, { status: result.httpStatus, headers: { 'Content-Type': 'text/plain' } });
}
