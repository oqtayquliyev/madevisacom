// Generic authenticated checkout API for any paid item in PAID_CATALOG (powered by Whop).
// Prices are always looked up server-side — clients only pass the itemKey.
import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/session.ts';
import { env } from '@/lib/env.ts';
import { isCatalogItemKey, startCatalogCheckout } from '@/lib/checkout.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  // Basic Origin check for cookie-authenticated mutations.
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (origin && host) {
    try {
      if (new URL(origin).host !== host) {
        return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }
  }

  const user = await currentUser();
  if (!user) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  if (!(await hitRateLimit(`checkout:${user.id}`, 12, 3600)).allowed) {
    return NextResponse.json({ error: 'Too many checkout attempts. Try again shortly.' }, { status: 429 });
  }

  const body = (await req.json().catch(() => null)) as { itemKey?: unknown; targetId?: unknown } | null;
  if (!body || !isCatalogItemKey(body.itemKey)) {
    return NextResponse.json({ error: 'Unknown paid item' }, { status: 400 });
  }

  const extraMeta: Record<string, string> = {};
  if (typeof body.targetId === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(body.targetId)) {
    extraMeta.target_id = body.targetId;
  }

  const res = await startCatalogCheckout(body.itemKey, user.id, env(), extraMeta);
  if (!res.ok) {
    const status = res.error === 'whop_not_configured' ? 503 : res.transient ? 503 : 400;
    return NextResponse.json(
      { error: res.error === 'whop_not_configured' ? 'Whop checkout is not configured yet.' : res.error },
      { status },
    );
  }
  return NextResponse.json({ url: res.purchaseUrl, ref: res.ref });
}
