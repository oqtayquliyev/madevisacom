// Admin-editable settings, stored as JSON in app_settings. Server-only.
// Pricing: Gumroad price tiers (one product per fixed amount), the custom pay-what-you-want product,
// the deposit rule for big budgets and the per-table seat limit.
import { getDb, nowIso, type Db } from './db.ts';
import { env, whopConfigured, type AppEnv } from './env.ts';
import { DEFAULT_FEE_TIERS, DEFAULT_RULES, HARD_MAX_SEATS, MIN_BUDGET_CENTS, MIN_SEATS, type FeeTier, type PricingRules, type Tier } from './budget.ts';
import { audit } from './audit.ts';

async function read<T>(key: string, db?: Db): Promise<T | null> {
  const d = db ?? (await getDb());
  try {
    const row = await d.get<{ value: string }>('SELECT value FROM app_settings WHERE key = ?', [key]);
    return row ? (JSON.parse(row.value) as T) : null;
  } catch {
    return null;
  }
}

async function write(key: string, value: unknown, by: string | null, db?: Db): Promise<void> {
  const d = db ?? (await getDb());
  await d.run(
    `INSERT INTO app_settings (key, value, updated_by, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_by = excluded.updated_by, updated_at = excluded.updated_at`,
    [key, JSON.stringify(value), by, nowIso()],
  );
}

type StoredPricing = Partial<PricingRules>;

/** Pricing rules: database settings over defaults. The env Gumroad product is the custom product until one is set here. */
export async function getPricing(e: AppEnv = env(), db?: Db): Promise<PricingRules> {
  const s = (await read<StoredPricing>('pricing', db)) ?? {};
  const envCustom = e.gumroad.productUrl && e.gumroad.productId ? { url: e.gumroad.productUrl, productId: e.gumroad.productId } : null;
  return {
    ...DEFAULT_RULES,
    ...s,
    tiers: Array.isArray(s.tiers) ? s.tiers.filter((t) => t && Number.isInteger(t.cents)) : [],
    custom: s.custom && s.custom.url && s.custom.productId ? s.custom : envCustom,
    payoneerUrl: typeof s.payoneerUrl === 'string' && s.payoneerUrl ? s.payoneerUrl : null,
    payoneerEnabled: Boolean(s.payoneerEnabled || s.payoneerUrl),
    payoneerHomeCountry: typeof s.payoneerHomeCountry === 'string' ? s.payoneerHomeCountry : 'AZ',
    maxSeats: Math.min(HARD_MAX_SEATS, Math.max(MIN_SEATS, Number(s.maxSeats ?? DEFAULT_RULES.maxSeats))),
    feePercent: Number.isInteger(s.feePercent) ? Number(s.feePercent) : e.rewards.feePercent,
    proFeePercent: Number.isInteger(s.proFeePercent) ? Number(s.proFeePercent) : e.rewards.proFeePercent,
    feeTiers: feeTiersFrom(s, e),
  };
}

/** Saved tiers; or one flat tier when only flat fees were saved; or the defaults, with the env fees on the first tier. */
function feeTiersFrom(s: StoredPricing, e: AppEnv): FeeTier[] {
  if (Array.isArray(s.feeTiers) && s.feeTiers.length) return s.feeTiers.slice().sort((a, b) => a.fromCents - b.fromCents);
  if (Number.isInteger(s.feePercent) || Number.isInteger(s.proFeePercent)) {
    return [{ fromCents: 0, clientPct: Number(s.feePercent ?? e.rewards.feePercent), proPct: Number(s.proFeePercent ?? e.rewards.proFeePercent) }];
  }
  return DEFAULT_FEE_TIERS.map((t, i) => (i === 0 ? { ...t, clientPct: e.rewards.feePercent, proPct: e.rewards.proFeePercent } : t));
}

/** Every Gumroad product id a sale may belong to. */
export function allowedProductIds(rules: PricingRules, e: AppEnv = env()): string[] {
  return [...new Set([e.gumroad.productId, rules.custom?.productId, ...rules.tiers.map((t) => t.productId)].filter((x): x is string => Boolean(x)))];
}

/** Payments are ready when Whop is configured (preferred dynamic checkout), or legacy Gumroad fallback. */
export function paymentsReady(rules: PricingRules, e: AppEnv = env()): boolean {
  if (whopConfigured(e)) return true;
  return Boolean(e.gumroad.webhookToken && e.gumroad.accessToken && (rules.custom || rules.tiers.some((t) => t.url && t.productId)));
}

function cleanCheckoutUrl(v: unknown): string | null {
  if (typeof v !== 'string' || !v.trim()) return null;
  try {
    const u = new URL(v.trim());
    if (u.protocol !== 'https:') return null;
    if (
      !/(^|\.)whop\.com$/i.test(u.hostname) &&
      !/(^|\.)gumroad\.com$/i.test(u.hostname) &&
      !/^gum\.co$/i.test(u.hostname)
    ) {
      return null;
    }
    return u.toString();
  } catch {
    return null;
  }
}

export interface PricingInput {
  tiers: { dollars: unknown; url: unknown; productId: unknown }[];
  customUrl: unknown;
  customProductId: unknown;
  depositAboveDollars: unknown;
  depositPercent: unknown;
  maxSeats: unknown;
  adminTestPurchases: unknown;
  payoneerUrl?: unknown;
  payoneerEnabled?: unknown;
  clientFeePercent?: unknown;
  proFeePercent?: unknown;
  /** Fee tiers: budgets from $X → client %, professional %. */
  feeTiers?: { fromDollars: unknown; clientPct: unknown; proPct: unknown }[];
  payoneerHomeCountry?: unknown;
}

export async function savePricing(adminId: string, input: PricingInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const tiers: Tier[] = [];
  for (const t of input.tiers) {
    const raw = String(t.dollars ?? '').trim();
    const url = String(t.url ?? '').trim();
    const pid = String(t.productId ?? '').trim();
    if (!raw && !url && !pid) continue;
    const cents = Math.round(Number(raw) * 100);
    if (!Number.isFinite(cents) || cents < MIN_BUDGET_CENTS) return { ok: false, error: `Every price tier must be at least $${MIN_BUDGET_CENTS / 100}.` };
    const clean = cleanCheckoutUrl(url);
    if (!clean) return { ok: false, error: `The link for the $${cents / 100} tier must be an https Whop checkout link.` };
    if (!/^[A-Za-z0-9_=-]{4,80}$/.test(pid)) return { ok: false, error: `Add the Whop plan ID for the $${cents / 100} tier.` };
    if (tiers.some((x) => x.cents === cents)) return { ok: false, error: `There are two tiers for $${cents / 100}.` };
    tiers.push({ cents, url: clean, productId: pid });
  }
  tiers.sort((a, b) => a.cents - b.cents);
  const cu = String(input.customUrl ?? '').trim();
  const cp = String(input.customProductId ?? '').trim();
  let custom: PricingRules['custom'] = null;
  if (cu || cp) {
    const clean = cleanCheckoutUrl(cu);
    if (!clean) return { ok: false, error: 'The custom amount link must be an https Whop checkout link.' };
    if (!/^[A-Za-z0-9_=-]{4,80}$/.test(cp)) return { ok: false, error: 'Add the Whop plan/product ID of the custom amount product.' };
    custom = { url: clean, productId: cp };
  }
  const above = Math.round(Number(input.depositAboveDollars ?? 0) * 100);
  if (!Number.isFinite(above) || above < 0) return { ok: false, error: 'The deposit threshold must be $0 or more.' };
  const pct = Number(input.depositPercent ?? 20);
  if (!Number.isInteger(pct) || pct < 5 || pct > 90) return { ok: false, error: 'The deposit is between 5% and 90% of the budget.' };
  const maxSeats = Number(input.maxSeats ?? 5);
  if (!Number.isInteger(maxSeats) || maxSeats < MIN_SEATS || maxSeats > HARD_MAX_SEATS) return { ok: false, error: `Seats per table: between ${MIN_SEATS} and ${HARD_MAX_SEATS}.` };
  let payoneerUrl: string | null = null;
  const pr = String(input.payoneerUrl ?? '').trim();
  if (pr) {
    try {
      const u = new URL(pr);
      if (u.protocol !== 'https:' || !/(^|\.)payoneer\.com$/i.test(u.hostname)) throw new Error('host');
      payoneerUrl = u.toString();
    } catch {
      return { ok: false, error: 'The Payoneer link must be an https link on payoneer.com.' };
    }
  }
  const value: StoredPricing = { tiers, custom, depositAboveCents: above, depositPercent: pct, maxSeats, adminTestPurchases: input.adminTestPurchases === true || input.adminTestPurchases === 'on', payoneerUrl,
    payoneerEnabled: input.payoneerEnabled === true || input.payoneerEnabled === 'on' || Boolean(payoneerUrl),
    payoneerHomeCountry: typeof input.payoneerHomeCountry === 'string' && /^[A-Z]{2}$/.test(input.payoneerHomeCountry) ? input.payoneerHomeCountry : '' };
  for (const [k, raw] of [['feePercent', input.clientFeePercent], ['proFeePercent', input.proFeePercent]] as const) {
    if (raw === undefined || raw === null || raw === '') continue;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 40) return { ok: false, error: 'Fees are whole percentages from 0 to 40.' };
    value[k] = n;
  }
  if (Array.isArray(input.feeTiers)) {
    const tiers: FeeTier[] = [];
    for (const t of input.feeTiers) {
      const from = String(t.fromDollars ?? '').trim();
      const c = String(t.clientPct ?? '').trim();
      const pr = String(t.proPct ?? '').trim();
      if (!from && !c && !pr) continue;
      const fromCents = Math.round(Number(from || '0') * 100);
      const clientPct = Number(c);
      const proPct = Number(pr);
      if (!Number.isFinite(fromCents) || fromCents < 0) return { ok: false, error: 'Fee tiers start at $0 or more.' };
      if (![clientPct, proPct].every((n) => Number.isFinite(n) && n >= 0 && n <= 40 && Math.round(n * 10) === n * 10)) return { ok: false, error: 'Fee percentages are 0 to 40 (one decimal at most).' };
      if (tiers.some((x) => x.fromCents === fromCents)) return { ok: false, error: `Two fee tiers start at $${fromCents / 100}.` };
      tiers.push({ fromCents, clientPct, proPct });
    }
    if (tiers.length) {
      tiers.sort((a, b) => a.fromCents - b.fromCents);
      if (tiers[0].fromCents !== 0) return { ok: false, error: 'The first fee tier must start at $0.' };
      value.feeTiers = tiers;
      value.feePercent = tiers[0].clientPct;
      value.proFeePercent = tiers[0].proPct;
    }
  } else if (value.feePercent !== undefined || value.proFeePercent !== undefined) {
    value.feeTiers = undefined;
  }
  await write('pricing', value, adminId);
  await audit('settings.pricing', adminId, { tiers: tiers.length, custom: Boolean(custom), above, pct, maxSeats });
  return { ok: true };
}
