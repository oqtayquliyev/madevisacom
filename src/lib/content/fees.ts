// The live client and professional fees for public content pages. Reads Admin → Pricing, never blocks a page:
// if the database is slow or unavailable the env defaults are used.
import 'server-only';
import { env } from '../env.ts';
import { getPricing } from '../settings.ts';
import { feesFor } from '../budget.ts';

export interface LiveFees {
  clientPct: number;
  proPct: number;
}

export async function liveFees(): Promise<LiveFees> {
  let fallback: LiveFees = { clientPct: 10, proPct: 10 };
  try {
    const e = env();
    fallback = { clientPct: e.rewards.feePercent, proPct: e.rewards.proFeePercent };
    const rules = await Promise.race([getPricing(e), new Promise<null>((r) => setTimeout(() => r(null), 2000))]);
    if (!rules) return fallback;
    return feesFor(0, rules.feeTiers);
  } catch {
    return fallback;
  }
}

/** Replace {clientFee} {proFee} {proKeep} in content text. */
export function feeText(s: string, f: LiveFees): string {
  return s.replaceAll('{clientFee}', `${f.clientPct}%`).replaceAll('{proFee}', `${f.proPct}%`).replaceAll('{proKeep}', `${100 - f.proPct}%`);
}
