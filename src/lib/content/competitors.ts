// Published fee models of other hiring platforms, used by the comparison pages and the fee calculator.
// Pure data, safe in client components. Figures are from each platform's public help/pricing pages and
// independent 2026 reviews (Toptal does not publish its markup, so that figure is an estimate and labelled as one).
// Re-check every quarter; FEES_CHECKED is shown next to every comparison.

export const FEES_CHECKED = 'November 2026';

export interface PlatformModel {
  key: 'whoismoth' | 'upwork' | 'fiverr' | 'toptal';
  name: string;
  /** One line on how the platform makes money. */
  model: string;
  /** What the client pays for work valued at `work` dollars, for one hire. */
  clientPays: (work: number) => number;
  /** What the professional receives for work valued at `work` dollars. */
  proGets: (work: number) => number;
  /** Extra costs per additional hire on the same project (contract fees and the like). */
  perExtraHire: number;
  /** What it costs a freelancer to apply to 20 jobs a month, in dollars. */
  applyCost20: number;
  notes: string[];
}

export function platformModels(clientPct: number, proPct: number): PlatformModel[] {
  return [
    {
      key: 'whoismoth',
      name: 'WhoIsMoth',
      model: `${clientPct}% client fee + ${proPct}% professional fee, flat. Nothing else.`,
      clientPays: (w) => w * (1 + clientPct / 100),
      proGets: (w) => w * (1 - proPct / 100),
      perExtraHire: 0,
      applyCost20: 0,
      notes: ['One checkout for the whole team', '60 free Connects a month', 'No subscription, no markup, no contract fees', 'Unfilled roles refunded'],
    },
    {
      key: 'upwork',
      name: 'Upwork',
      model: 'Client marketplace fee (about 5% on the Basic plan, higher on others) + contract initiation fee; freelancer fee 0–15% (around 10% typical); Connects to apply.',
      clientPays: (w) => w * 1.05 + 4.95,
      proGets: (w) => w * 0.9,
      perExtraHire: 4.95,
      applyCost20: 20 * 6 * 0.15,
      notes: ['Fees vary by plan, payment method and contract', 'Contract initiation fee on each new contract', 'Connects cost $0.15 each; most proposals use 6–16'],
    },
    {
      key: 'fiverr',
      name: 'Fiverr',
      model: '5.5% buyer service fee (plus a small-order fee on small orders); sellers give up 20%.',
      clientPays: (w) => w * 1.055 + (w < 200 ? 3.5 : 0),
      proGets: (w) => w * 0.8,
      perExtraHire: 0,
      applyCost20: 0,
      notes: ['Sellers keep 80%, tips included', 'Small-order fee on orders under $200', 'Gig model: one seller per order'],
    },
    {
      key: 'toptal',
      name: 'Toptal',
      model: 'A blended rate with an undisclosed markup (independently estimated at 30–50%), a $79/month subscription and a $500 refundable deposit.',
      clientPays: (w) => w * 1.4 + 79,
      proGets: (w) => w,
      perExtraHire: 0,
      applyCost20: 0,
      notes: ['Markup not published; 40% used here as a mid-range estimate', '$79 monthly subscription', '$500 refundable deposit per engagement'],
    },
  ];
}

/** Platform share of what the client pays, in percent. */
export const takeRate = (m: PlatformModel, w: number) => {
  const c = m.clientPays(w);
  return c ? Math.round(((c - m.proGets(w)) / c) * 1000) / 10 : 0;
};
