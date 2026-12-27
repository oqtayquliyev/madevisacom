// Unified paid-product checkout registry for Whop.
// Add ANY future paid item here (subscriptions, featured jobs, CV reviews, verified certificates, bundles)
// — prices are strictly resolved on the server so clients can never tamper with checkout amounts.
import { createWhopCheckout, type WhopCheckoutResult } from './whop.ts';
import type { AppEnv } from './env.ts';
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';
import { audit } from './audit.ts';
import { notify } from './notify.ts';

export type CatalogItemKey =
  | 'featured_job'
  | 'verified_certificate'
  | 'pro_membership'
  | 'cv_review';

export interface CatalogItem {
  key: CatalogItemKey;
  title: string;
  description: string;
  /** Default one-time price in cents when no Whop plan ID override is configured. */
  defaultAmountCents: number;
  /** Optional env var containing a pre-created Whop plan ID (plan_...) from your Whop dashboard. */
  planEnvKey: string;
  /** Where to redirect the buyer after payment completes. */
  returnPath: string;
}

export const PAID_CATALOG: Record<CatalogItemKey, CatalogItem> = {
  featured_job: {
    key: 'featured_job',
    title: 'MadeVisa Featured Job Posting',
    description: 'Pin your international or visa-sponsored opening to the top of MadeVisa Jobs for 30 days.',
    defaultAmountCents: 9900,
    planEnvKey: 'WHOP_PLAN_FEATURED_JOB',
    returnPath: '/jobs?checkout=success',
  },
  verified_certificate: {
    key: 'verified_certificate',
    title: 'MadeVisa Verified Capability Certificate',
    description: 'Official shareable capability verification certificate linked to your assessment record.',
    defaultAmountCents: 2900,
    planEnvKey: 'WHOP_PLAN_CERTIFICATE',
    returnPath: '/assessments?checkout=success',
  },
  pro_membership: {
    key: 'pro_membership',
    title: 'MadeVisa Pro Membership',
    description: 'Priority visa job alerts, full salary breakdowns, and unlimited capability drills.',
    defaultAmountCents: 1900,
    planEnvKey: 'WHOP_PLAN_PRO',
    returnPath: '/dashboard?checkout=success',
  },
  cv_review: {
    key: 'cv_review',
    title: 'MadeVisa International CV & Relocation Review',
    description: 'Human-reviewed feedback tailored to your target country visa routes and hiring norms.',
    defaultAmountCents: 7900,
    planEnvKey: 'WHOP_PLAN_CV_REVIEW',
    returnPath: '/dashboard?checkout=success',
  },
};

export function isCatalogItemKey(v: unknown): v is CatalogItemKey {
  return typeof v === 'string' && v in PAID_CATALOG;
}

export async function startCatalogCheckout(
  itemKey: CatalogItemKey,
  userId: string,
  e: AppEnv,
  extraMeta: Record<string, string> = {},
): Promise<WhopCheckoutResult & { ref?: string }> {
  const item = PAID_CATALOG[itemKey];
  const ref = randomId(18);
  const planId = (process.env[item.planEnvKey] || '').trim() || null;
  const redirectUrl = `${e.appUrl}${item.returnPath}`;
  const result = await createWhopCheckout(
    {
      amountCents: item.defaultAmountCents,
      planId,
      title: item.title,
      redirectUrl,
      metadata: {
        madevisa_ref: ref,
        order_kind: `catalog:${item.key}`,
        user_id: userId,
        ...extraMeta,
      },
    },
    e,
  );
  if (result.ok) {
    await audit('checkout.catalog_started', userId, {
      itemKey: item.key,
      ref,
      amountCents: item.defaultAmountCents,
      configId: result.configId,
      planId,
    });
  }
  return { ...result, ref: result.ok ? ref : undefined };
}

/**
 * Called by /api/webhooks/whop when a `catalog:*` payment succeeds.
 * Records the entitlement cleanly in app_settings / audit log and notifies the buyer so every new
 * paid feature you launch can plug directly into one verified webhook flow.
 */
export async function fulfilCatalogPayment(
  orderKind: string,
  paymentId: string,
  userId: string | undefined,
  amountCents: number,
  ref: string,
): Promise<'fulfilled' | 'unknown_item'> {
  const key = orderKind.slice('catalog:'.length);
  if (!isCatalogItemKey(key)) return 'unknown_item';
  const item = PAID_CATALOG[key];
  const db = await getDb();
  const entitlementKey = `entitlement:${userId || 'guest'}:${paymentId}`;
  await db.run(
    `INSERT INTO app_settings (key, value, updated_by, updated_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT (key) DO NOTHING`,
    [
      entitlementKey,
      JSON.stringify({ itemKey: key, title: item.title, paymentId, ref, amountCents, paidAt: nowIso() }),
      userId ?? null,
      nowIso(),
    ],
  );
  if (userId) {
    await notify(
      userId,
      `Payment confirmed for ${item.title} ($${(amountCents / 100).toFixed(2)}).`,
      item.returnPath.split('?')[0] || '/dashboard',
      db,
      { email: 'payment received' },
    );
  }
  await audit('payment.catalog_fulfilled', userId ?? null, { itemKey: key, paymentId, ref, amountCents });
  return 'fulfilled';
}
