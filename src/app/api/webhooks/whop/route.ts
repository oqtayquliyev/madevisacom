// Whop Webhook endpoint.
// Configure in Whop → Developer → Webhooks:
//   URL: https://<your-domain>/api/webhooks/whop
//   Events: payment.succeeded, payment.failed, payment.refunded, dispute.created
// Copy the ws_... secret into WHOP_WEBHOOK_SECRET.
// Every webhook is verified via Standard Webhooks HMAC-SHA256 before anything is processed,
// and every payment is idempotently deduplicated and re-verified against Whop's API when configured.
import { handleWhopWebhook } from '@/lib/payments.ts';
import { env } from '@/lib/env.ts';
import { audit } from '@/lib/audit.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { clientKey } from '@/lib/session.ts';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const rawBody = await req.text();
  const result = await handleWhopWebhook(rawBody, req.headers, env());
  if (result.outcome === 'bad_signature') {
    try {
      if ((await hitRateLimit(await clientKey('webhook_bad_token'), 5, 3600)).allowed) {
        await audit('security.webhook_bad_signature', null, { provider: 'whop' });
      }
    } catch {
      /* never mask the 401 rejection */
    }
  }
  return new Response(JSON.stringify({ ok: result.httpStatus < 400, outcome: result.outcome }), {
    status: result.httpStatus,
    headers: { 'Content-Type': 'application/json' },
  });
}
