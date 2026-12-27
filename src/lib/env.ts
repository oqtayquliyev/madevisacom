// Environment configuration with validation. Values are read lazily so tests can
// set process.env before first use. Never log the returned object.

export interface AppEnv {
  appUrl: string;
  appSecret: string;
  isProduction: boolean;
  adminEmails: string[];
  email: { apiKey: string; from: string } | null;
  devPrintEmails: boolean;
  google: { clientId: string; clientSecret: string } | null;
  whop: {
    apiKey: string | null;
    companyId: string | null;
    webhookSecret: string | null;
    defaultPlanId: string | null;
    allowTestPurchases: boolean;
  };
  gumroad: {
    productUrl: string | null;
    productId: string | null;
    webhookToken: string | null;
    accessToken: string | null;
    allowTestPurchases: boolean;
  };
  rewards: { minCents: number; maxCents: number; feePercent: number; proFeePercent: number; minHourlyCents: number };
  /** Cloudflare Turnstile. Both keys unset means the check is skipped (local development). */
  turnstile: { siteKey: string; secretKey: string } | null;
  /** Supabase Storage for uploads. Unset means uploads stay in the database. */
  storage: { url: string; serviceKey: string; bucket: string } | null;
  /** Payouts at or above this amount need a second admin to approve. */
  payoutApprovalCents: number;
  /** New tables and professional profiles wait for an admin before they are public (REVIEW_REQUIRED, default on). */
  reviewRequired: boolean;
  /** Payouts wait for a W-9 / W-8BEN (TAX_INFO_REQUIRED, default on). */
  taxInfoRequired: boolean;
  payoutMinCents: number;
}

export class EnvError extends Error {}

const bool = (v: string | undefined) => v === 'true' || v === '1';

function int(source: NodeJS.ProcessEnv, key: string, fallback: number, problems: string[]): number {
  const raw = source[key];
  if (raw === undefined || raw === '') return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < 0) {
    problems.push(`${key} must be a non-negative integer`);
    return fallback;
  }
  return n;
}

export function readEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const problems: string[] = [];
  const isProduction = source.NODE_ENV === 'production';

  const appUrl = (source.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  try {
    const u = new URL(appUrl);
    if (isProduction && u.protocol !== 'https:') problems.push('APP_URL must use https in production');
  } catch {
    problems.push('APP_URL must be an absolute URL');
  }

  const g = globalThis as unknown as { __mvFallbackSecret?: string };
  let appSecret = source.APP_SECRET || '';
  if (!appSecret) {
    if (!g.__mvFallbackSecret) {
      const load = (process as unknown as { getBuiltinModule?: (id: string) => { randomBytes: (n: number) => { toString: (enc: string) => string } } }).getBuiltinModule;
      g.__mvFallbackSecret = load ? load('node:crypto').randomBytes(32).toString('hex') : Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
    }
    appSecret = g.__mvFallbackSecret;
  } else if (appSecret.length < 32) {
    problems.push('APP_SECRET must be at least 32 characters');
  }

  const adminEmails = (source.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  const email = source.RESEND_API_KEY && source.EMAIL_FROM ? { apiKey: source.RESEND_API_KEY, from: source.EMAIL_FROM } : null;
  const devPrintEmails = bool(source.AUTH_DEV_PRINT_EMAILS);
  if (devPrintEmails && isProduction) problems.push('AUTH_DEV_PRINT_EMAILS must not be enabled in production');

  const google =
    source.GOOGLE_CLIENT_ID && source.GOOGLE_CLIENT_SECRET
      ? { clientId: source.GOOGLE_CLIENT_ID, clientSecret: source.GOOGLE_CLIENT_SECRET }
      : null;

  const whopWebhookSecret = source.WHOP_WEBHOOK_SECRET || null;
  if (whopWebhookSecret && whopWebhookSecret.length < 16) problems.push('WHOP_WEBHOOK_SECRET must be at least 16 characters');

  const webhookToken = source.GUMROAD_WEBHOOK_SECRET || null;
  if (webhookToken && webhookToken.length < 24) problems.push('GUMROAD_WEBHOOK_SECRET must be at least 24 characters');
  const productUrl = source.GUMROAD_PRODUCT_URL || null;
  if (productUrl) {
    try {
      if (new URL(productUrl).protocol !== 'https:') problems.push('GUMROAD_PRODUCT_URL must use https');
    } catch {
      problems.push('GUMROAD_PRODUCT_URL must be an absolute URL');
    }
  }

  const minCents = int(source, 'REWARD_MIN_CENTS', 300, problems);
  const maxCents = int(source, 'REWARD_MAX_CENTS', 10_000_000, problems);
  const feePercent = int(source, 'PLATFORM_FEE_PERCENT', 10, problems);
  const proFeePercent = int(source, 'PRO_FEE_PERCENT', 10, problems);
  if (proFeePercent > 50) problems.push('PRO_FEE_PERCENT must be 50 or less');
  if (minCents < 100) problems.push('REWARD_MIN_CENTS must be at least 100');
  if (maxCents < minCents) problems.push('REWARD_MAX_CENTS must be at least REWARD_MIN_CENTS');
  const minHourlyCents = int(source, 'MIN_HOURLY_CENTS', 1200, problems);
  const payoutApprovalCents = int(source, 'PAYOUT_APPROVAL_CENTS', 20_000, problems);
  const payoutMinCents = int(source, 'PAYOUT_MIN_CENTS', 2000, problems);
  if (feePercent > 50) problems.push('PLATFORM_FEE_PERCENT must be 50 or less');

  if (problems.length) throw new EnvError(`Invalid configuration: ${problems.join('; ')}`);

  return {
    taxInfoRequired: !['0', 'false', 'off'].includes(String(source.TAX_INFO_REQUIRED ?? '').toLowerCase()),
    reviewRequired: !['0', 'false', 'off'].includes(String(source.REVIEW_REQUIRED ?? '').toLowerCase()),
    appUrl,
    appSecret,
    isProduction,
    adminEmails,
    email,
    devPrintEmails,
    google,
    whop: {
      apiKey: source.WHOP_API_KEY || null,
      companyId: source.WHOP_COMPANY_ID || null,
      webhookSecret: whopWebhookSecret,
      defaultPlanId: source.WHOP_DEFAULT_PLAN_ID || null,
      allowTestPurchases: bool(source.WHOP_ALLOW_TEST_PURCHASES),
    },
    gumroad: {
      productUrl,
      productId: source.GUMROAD_PRODUCT_ID || null,
      webhookToken,
      accessToken: source.GUMROAD_ACCESS_TOKEN || null,
      allowTestPurchases: bool(source.GUMROAD_ALLOW_TEST_PURCHASES),
    },
    rewards: { minCents, maxCents, feePercent, proFeePercent, minHourlyCents },
    turnstile: source.TURNSTILE_SITE_KEY && source.TURNSTILE_SECRET_KEY ? { siteKey: source.TURNSTILE_SITE_KEY, secretKey: source.TURNSTILE_SECRET_KEY } : null,
    storage:
      source.SUPABASE_URL && source.SUPABASE_SERVICE_ROLE_KEY
        ? { url: source.SUPABASE_URL.replace(/\/+$/, ''), serviceKey: source.SUPABASE_SERVICE_ROLE_KEY, bucket: source.SUPABASE_STORAGE_BUCKET || 'uploads' }
        : null,
    payoutApprovalCents,
    payoutMinCents,
  };
}

let cached: AppEnv | null = null;
export function env(): AppEnv {
  if (!cached) cached = readEnv();
  return cached;
}
export function setEnvForTests(e: AppEnv | null): void {
  cached = e;
}

/** Whop is the primary checkout provider; Gumroad stays supported only if its legacy env vars are configured. */
export function whopConfigured(e: AppEnv = env()): boolean {
  return Boolean(e.whop.apiKey && e.whop.companyId && e.whop.webhookSecret);
}

export function paymentsConfigured(e: AppEnv = env()): boolean {
  return whopConfigured(e) || Boolean(e.gumroad.productUrl && e.gumroad.productId && e.gumroad.webhookToken && e.gumroad.accessToken);
}

export function emailConfigured(e: AppEnv = env()): boolean {
  return e.email !== null || (e.devPrintEmails && !e.isProduction);
}

export function isAdminEmail(email: string | null | undefined, e: AppEnv = env()): boolean {
  return Boolean(email && e.adminEmails.includes(email.trim().toLowerCase()));
}
