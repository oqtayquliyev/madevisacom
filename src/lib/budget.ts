// Budget rules for a table. Pure functions, safe to import from client components.
//
// The client picks ONE budget for the team (from $25), split between the seats. WhoIsMoth takes 10% from everyone:
// the client pays the budget plus a 10% service fee, and each professional receives their seat minus a 10% fee
// (both percentages are admin settings). A $100 budget: the client pays $110, the professionals get $90, WhoIsMoth $20.
// Each fixed total can be its own Gumroad product, so the amount on Gumroad is fixed; other amounts go through one
// pay-what-you-want product. Big budgets are paid as a deposit first and the balance once the work is done.

export const MIN_BUDGET_CENTS = 2500;
export const MIN_SEATS = 3;
export const DEFAULT_MAX_SEATS = 40;
/** The admin can raise the per-table seat limit up to this (a table can have any number of roles from 3). */
export const HARD_MAX_SEATS = 200;
/** Amounts shown as buttons when the admin has not set up tiers yet. */
export const DEFAULT_PRESETS = [2500, 5000, 10000, 15000, 25000, 50000];

export interface Tier {
  cents: number;
  /** Gumroad product page for exactly this amount, e.g. https://you.gumroad.com/l/table-50 */
  url: string;
  /** Gumroad product id (Product → Advanced → product ID), used to confirm each sale. */
  productId: string;
}

/** Fees for budgets from `fromCents` up: the client pays clientPct on top, professionals give up proPct of their seat. */
export interface FeeTier {
  fromCents: number;
  clientPct: number;
  proPct: number;
}

/** One rate for every budget: 10% from the client on top, 10% from each professional's seat.
 * Lower tiers for big budgets lost money once Gumroad's own cut was paid (see platformNet), so the default is flat.
 * Admins can still set tiers in Admin → Pricing; that page shows what each tier leaves after Gumroad. */
export const DEFAULT_FEE_TIERS: FeeTier[] = [{ fromCents: 0, clientPct: 10, proPct: 10 }];

/** What Whop keeps from one card sale: 2.7% + $0.30 domestic (+1.5% international). No monthly fee, no 10% platform fee. */
export const WHOP = { pct: 2.7, fixedCents: 30, internationalPct: 1.5 };
/** Legacy Gumroad fee reference retained for comparison. */
export const GUMROAD = { pct: 10, fixedCents: 50, processingPct: 2.9, processingFixedCents: 30, internationalPct: 1.5 };

export function whopFeeCost(saleCents: number, international = false): number {
  const pct = WHOP.pct + (international ? WHOP.internationalPct : 0);
  return Math.round((saleCents * pct) / 100) + WHOP.fixedCents;
}

export function gumroadCost(saleCents: number, international = false): number {
  return whopFeeCost(saleCents, international);
}

/** What MadeVisa keeps on one fully paid table after Whop processing fees, before payout costs. */
export function platformNet(budgetCents: number, tiers: FeeTier[], international = false): { clientFeeCents: number; proFeeCents: number; gumroadCents: number; whopCents: number; netCents: number } {
  const f = feesFor(budgetCents, tiers);
  const clientFeeCents = Math.round((budgetCents * f.clientPct) / 100);
  const proFeeCents = Math.round((budgetCents * f.proPct) / 100);
  const whopCents = whopFeeCost(budgetCents + clientFeeCents, international);
  return { clientFeeCents, proFeeCents, gumroadCents: whopCents, whopCents, netCents: clientFeeCents + proFeeCents - whopCents };
}

/** The fees for a team budget. */
export function feesFor(budgetCents: number, tiers: FeeTier[]): { clientPct: number; proPct: number } {
  const list = (tiers.length ? tiers : DEFAULT_FEE_TIERS).slice().sort((a, b) => a.fromCents - b.fromCents);
  let t = list[0];
  for (const x of list) if (budgetCents >= x.fromCents) t = x;
  return { clientPct: t.clientPct, proPct: t.proPct };
}

export interface PricingRules {
  tiers: Tier[];
  /** Pay-what-you-want product (minimum $25 on Gumroad) for any other amount, deposits and balances. */
  custom: { url: string; productId: string } | null;
  /** Budgets above this are paid as a deposit plus a balance. 0 turns deposits off. */
  depositAboveCents: number;
  depositPercent: number;
  maxSeats: number;
  /** Service fee the client pays on top of the budget. */
  feePercent: number;
  /** Fee taken from what each professional earns. */
  proFeePercent: number;
  /** Fees by team budget size, smallest first. A table uses the last tier whose `fromCents` it reaches. */
  feeTiers: FeeTier[];
  /** Orders started by an admin accept Gumroad test purchases (buying your own product). */
  adminTestPurchases: boolean;
  /** Business invoices through Payoneer are offered. An admin makes a single-use Payoneer link per order and confirms payment by hand. */
  payoneerEnabled: boolean;
  /** Optional reusable Payoneer link (only if the account is eligible). Without it each order gets its own link. */
  payoneerUrl: string | null;
  /** Payoneer payment links cannot be paid from the receiver's own country. */
  payoneerHomeCountry: string;
}

export const DEFAULT_RULES: PricingRules = {
  tiers: [],
  custom: null,
  depositAboveCents: 25000,
  depositPercent: 20,
  maxSeats: DEFAULT_MAX_SEATS,
  feePercent: 10,
  proFeePercent: 10,
  feeTiers: [],
  adminTestPurchases: true,
  payoneerEnabled: false,
  payoneerUrl: null,
  payoneerHomeCountry: 'AZ',
};

/** Budget buttons (what the team gets). */
export function presetAmounts(_rules?: unknown): number[] {
  return DEFAULT_PRESETS;
}

/** The client's service fee is added on top: a $50 budget costs the client $55 at 10%; the team shares $50. */
export function splitBudget(budgetCents: number, fee: number | FeeTier[]): { feeCents: number; poolCents: number; totalCents: number; feePercent: number } {
  const feePercent = typeof fee === 'number' ? fee : feesFor(budgetCents, fee).clientPct;
  const feeCents = Math.round((budgetCents * feePercent) / 100);
  return { feeCents, poolCents: budgetCents, totalCents: budgetCents + feeCents, feePercent };
}

/** What a professional receives for a seat after the WhoIsMoth fee. */
export function proNet(cents: number, proFeePercent: number): number {
  return cents - Math.round((cents * proFeePercent) / 100);
}

/** An even split of the pool across n seats, in whole dollars where possible; leftovers go to the earliest seats. */
export function evenSplit(poolCents: number, n: number): number[] {
  if (n <= 0) return [];
  const dollars = Math.floor(poolCents / 100);
  const base = Math.floor(dollars / n);
  let extraDollars = dollars - base * n;
  const cents = poolCents - dollars * 100;
  return Array.from({ length: n }, (_, i) => {
    let v = base * 100;
    if (extraDollars > 0) {
      v += 100;
      extraDollars--;
    }
    if (i === 0) v += cents;
    return v;
  });
}

/** The deposit for a budget, or 0 when the whole budget is paid up front. Prefers an amount that has its own fixed-price tier. */
export function depositFor(budgetCents: number, rules: Pick<PricingRules, 'depositAboveCents' | 'depositPercent' | 'tiers' | 'custom'>): number {
  if (!rules.depositAboveCents || budgetCents <= rules.depositAboveCents) return 0;
  const target = Math.max(MIN_BUDGET_CENTS, Math.round((budgetCents * rules.depositPercent) / 100 / 100) * 100);
  const near = rules.tiers
    .map((t) => t.cents)
    .filter((c) => c >= MIN_BUDGET_CENTS && c < budgetCents && c >= target * 0.5 && c <= target * 1.5)
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
  if (near) return near;
  return Math.min(target, budgetCents - MIN_BUDGET_CENTS);
}

/** How much of the reward pool the money received so far covers (the fee is taken proportionally). */
export function coveredRewards(paidCents: number, budgetCents: number, poolCents: number): number {
  if (budgetCents <= 0) return 0;
  return Math.floor((Math.min(paidCents, budgetCents) * poolCents) / budgetCents);
}

export function balanceDue(budgetCents: number, paidCents: number): number {
  return Math.max(0, budgetCents - paidCents);
}

/** Which Gumroad product takes a payment of this amount: its own fixed tier first, otherwise the custom (pay-what-you-want) one. */
export function checkoutFor(amountCents: number, rules: Pick<PricingRules, 'tiers' | 'custom'>): { url: string; productId: string; fixed: boolean } | null {
  const tier = rules.tiers.find((t) => t.cents === amountCents && t.url && t.productId);
  if (tier) return { url: tier.url, productId: tier.productId, fixed: true };
  if (rules.custom && amountCents >= MIN_BUDGET_CENTS) return { url: rules.custom.url, productId: rules.custom.productId, fixed: false };
  return null;
}

export function usd(cents: number): string {
  const v = cents / 100;
  return `$${Number.isInteger(v) ? v.toLocaleString('en-US') : v.toFixed(2)}`;
}
