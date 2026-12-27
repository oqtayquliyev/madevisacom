// Server-only Whop Checkout & Webhook client (zero external SDK required).
// Supports:
//   1. Dynamic one-time checkout links via POST /api/v1/checkout_configurations (any amount — great for tables, deposits, balances, milestones).
//   2. Pre-created Whop Checkout Links / Plans (plan_... or checkout link URL) for fixed products, subscriptions, and future paid offerings.
//   3. Standard Webhooks HMAC-SHA256 verification using Whop's raw ws_... secret bytes + replay window check.
//   4. Server-to-server payment confirmation via GET /api/v1/payments/{id}.
import { createHmac } from 'node:crypto';
import { safeEqual } from './crypto.ts';
import type { AppEnv } from './env.ts';

const WHOP_API_BASE = 'https://api.whop.com/api/v1';
const MAX_WEBHOOK_AGE_SEC = 300; // 5 minutes replay window

/** Whop base card processing fees (no monthly fee, no Gumroad 10% platform fee). */
export const WHOP_FEES = {
  pct: 2.7,
  fixedCents: 30,
  internationalPct: 1.5,
};

export function whopCost(saleCents: number, international = false): number {
  const pct = WHOP_FEES.pct + (international ? WHOP_FEES.internationalPct : 0);
  return Math.round((saleCents * pct) / 100) + WHOP_FEES.fixedCents;
}

export interface WhopCheckoutInput {
  amountCents: number;
  currency?: string;
  /** Optional existing Whop plan id (plan_...) for fixed products or subscriptions. Omit for dynamic one-time amount. */
  planId?: string | null;
  redirectUrl: string;
  metadata: Record<string, string>;
  title?: string;
}

export type WhopCheckoutResult =
  | { ok: true; purchaseUrl: string; configId: string }
  | { ok: false; error: string; transient?: boolean };

export async function createWhopCheckout(
  input: WhopCheckoutInput,
  e: AppEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<WhopCheckoutResult> {
  if (!e.whop.apiKey || !e.whop.companyId) {
    return { ok: false, error: 'whop_not_configured' };
  }
  const currency = (input.currency || 'usd').toLowerCase();
  const payload: Record<string, unknown> = {
    account_id: e.whop.companyId,
    mode: 'payment',
    redirect_url: input.redirectUrl,
    metadata: input.metadata,
  };
  if (input.planId) {
    payload.variant_id = input.planId;
  } else {
    if (!Number.isInteger(input.amountCents) || input.amountCents < 100) {
      return { ok: false, error: 'invalid_amount' };
    }
    payload.variant = {
      billing_type: 'one_time',
      initial_price: Number((input.amountCents / 100).toFixed(2)),
      currency,
      release_method: 'buy_now',
      ...(input.title ? { title: input.title.slice(0, 120) } : {}),
    };
  }

  let res: Response;
  try {
    res = await fetchImpl(`${WHOP_API_BASE}/checkout_configurations`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${e.whop.apiKey}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, error: 'provider_unavailable', transient: true };
  }
  if (res.status >= 500) return { ok: false, error: 'provider_unavailable', transient: true };
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !body) {
    return { ok: false, error: typeof body?.message === 'string' ? body.message : `whop_http_${res.status}` };
  }
  const purchaseUrl = typeof body.purchase_url === 'string' ? body.purchase_url : null;
  const configId = typeof body.id === 'string' ? body.id : '';
  if (!purchaseUrl) return { ok: false, error: 'missing_purchase_url' };
  try {
    const u = new URL(purchaseUrl);
    if (u.protocol !== 'https:' || !/(^|\.)whop\.com$/i.test(u.hostname)) {
      return { ok: false, error: 'invalid_purchase_url' };
    }
  } catch {
    return { ok: false, error: 'invalid_purchase_url' };
  }
  return { ok: true, purchaseUrl, configId };
}

/** Strict URL validator for admin-entered Whop checkout links. */
export function cleanWhopUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const u = new URL(v.trim());
    if (u.protocol !== 'https:') return null;
    if (!/(^|\.)whop\.com$/i.test(u.hostname)) return null;
    return u.toString();
  } catch {
    return null;
  }
}

export interface WhopPaymentInfo {
  id: string;
  planId: string;
  status: string;
  amountCents: number;
  currency: string;
  refunded: boolean;
  disputed: boolean;
  test: boolean;
  metadata: Record<string, string>;
}

export type WhopVerifyResult =
  | { ok: true; payment: WhopPaymentInfo }
  | { ok: false; error: string; transient?: boolean };

function parseAmountToCents(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.round(raw * 100);
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    const n = Number(raw);
    if (Number.isFinite(n)) return Math.round(n * 100);
  }
  if (raw && typeof raw === 'object') {
    const amt = (raw as Record<string, unknown>).amount;
    if (amt !== undefined) return parseAmountToCents(amt);
  }
  return 0;
}

function normalizeMetadata(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof v === 'string') out[k] = v;
      else if (typeof v === 'number' || typeof v === 'boolean') out[k] = String(v);
    }
  }
  return out;
}

export function extractWhopPayment(data: Record<string, unknown>): WhopPaymentInfo {
  const id = String(data.id ?? '');
  const planId = String(data.plan_id ?? data.variant_id ?? (data.plan as Record<string, unknown> | undefined)?.id ?? '');
  const status = String(data.status ?? data.substatus ?? '').toLowerCase();
  const amountCents =
    parseAmountToCents(data.total) ||
    parseAmountToCents(data.final_amount) ||
    parseAmountToCents(data.subtotal) ||
    parseAmountToCents(data.amount_after_fees);
  const totalObj = data.total && typeof data.total === 'object' ? (data.total as Record<string, unknown>) : null;
  const currency = String(totalObj?.currency ?? data.currency ?? 'usd').toLowerCase();
  const refunded = Boolean(
    data.refunded_amount ||
      status === 'refunded' ||
      status === 'partially_refunded' ||
      data.refunded === true,
  );
  const disputed = Boolean(status === 'disputed' || status === 'chargeback' || data.disputed === true);
  const test = Boolean(data.test === true || data.is_test === true || data.mode === 'test');
  return {
    id,
    planId,
    status,
    amountCents,
    currency,
    refunded,
    disputed,
    test,
    metadata: normalizeMetadata(data.metadata),
  };
}

/** Server-to-server check of a Whop payment ID. */
export async function verifyWhopPayment(
  paymentId: string,
  e: AppEnv,
  fetchImpl: typeof fetch = fetch,
): Promise<WhopVerifyResult> {
  if (!e.whop.apiKey) return { ok: false, error: 'no_verification_method' };
  if (!/^pay_[A-Za-z0-9_-]{4,80}$/.test(paymentId) && !/^[A-Za-z0-9_-]{4,80}$/.test(paymentId)) {
    return { ok: false, error: 'invalid_payment_id' };
  }
  let res: Response;
  try {
    res = await fetchImpl(`${WHOP_API_BASE}/payments/${encodeURIComponent(paymentId)}`, {
      headers: {
        Authorization: `Bearer ${e.whop.apiKey}`,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    return { ok: false, error: 'provider_unavailable', transient: true };
  }
  if (res.status >= 500) return { ok: false, error: 'provider_unavailable', transient: true };
  const body = (await res.json().catch(() => null)) as Record<string, unknown> | null;
  if (!res.ok || !body) return { ok: false, error: 'payment_not_found' };
  const payment = extractWhopPayment(body);
  if (payment.id !== paymentId) return { ok: false, error: 'payment_not_found' };
  return { ok: true, payment };
}

/**
 * Standard Webhooks HMAC-SHA256 verification tailored to Whop's `ws_...` secret format.
 * Whop signs `${webhook-id}.${webhook-timestamp}.${rawBody}` using the raw UTF-8 secret string (including `ws_`).
 */
export function verifyWhopWebhookSignature(
  rawBody: string,
  headers: Headers,
  secret: string | null,
  nowSec = Math.floor(Date.now() / 1000),
): { ok: true; webhookId: string } | { ok: false; error: string } {
  if (!secret) return { ok: false, error: 'missing_secret' };
  const webhookId = headers.get('webhook-id') ?? '';
  const webhookTimestamp = headers.get('webhook-timestamp') ?? '';
  const signatureHeader = headers.get('webhook-signature') ?? '';
  if (!webhookId || !webhookTimestamp || !signatureHeader) {
    return { ok: false, error: 'missing_headers' };
  }
  const ts = Number(webhookTimestamp);
  if (!Number.isFinite(ts) || Math.abs(nowSec - ts) > MAX_WEBHOOK_AGE_SEC) {
    return { ok: false, error: 'stale_timestamp' };
  }
  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expected = createHmac('sha256', secret).update(signedPayload, 'utf8').digest('base64');
  const candidates = signatureHeader
    .split(' ')
    .map((part) => part.trim())
    .filter((part) => part.startsWith('v1,'))
    .map((part) => part.slice(3));
  if (!candidates.length) return { ok: false, error: 'no_v1_signature' };
  const valid = candidates.some((cand) => safeEqual(cand, expected));
  return valid ? { ok: true, webhookId } : { ok: false, error: 'bad_signature' };
}
