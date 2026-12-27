import type { Metadata } from 'next';
import Link from 'next/link';
import { env } from '@/lib/env.ts';
import { getPricing } from '@/lib/settings.ts';
import { feesFor } from '@/lib/budget.ts';
import { money } from '@/lib/roles.ts';
import { LEVELS } from '@/lib/trust.ts';
import { MONTHLY_CONNECTS } from '@/lib/connects.ts';
import { FeeCalculator } from '@/components/FeeCalculator.tsx';
import { FeeCompare } from '@/components/content/FeeCompare.tsx';
import { faqJsonLd } from '@/lib/seo.ts';
import { ldScript } from '@/lib/content/jsonld.ts';
import { IBolt, IBriefcase, ICheck, IClock, IShield, IUser, IWallet } from '@/components/Icons.tsx';

export const metadata: Metadata = {
  title: 'Pricing and fees: one flat fee, no Connects, no markup',
  description: 'What clients pay, what professionals keep, and how MadeVisa fees compare with Upwork, Fiverr and Toptal. No subscription, no paid applications, no contract fees. Unfilled roles refunded.',
  alternates: { canonical: '/pricing' },
};
export const dynamic = 'force-dynamic';

export default async function PricingPage() {
  const e = env();
  const rules = await getPricing(e);
  const base = feesFor(0, rules.feeTiers);
  const tiers = rules.feeTiers.length > 1 ? rules.feeTiers : null;
  const examples = [10000, 50000, 100000, 500000];
  const faq: [string, string][] = [
    ['Are there any other fees?', `No. Clients pay the team budget plus ${base.clientPct}%. Professionals receive their role budget minus ${base.proPct}%. There are no subscriptions, no contract or initiation fees, and no charge to apply for work.`],
    ['What if a role is never filled?', 'The money for an unfilled role comes back to you, under the refund policy.'],
    ['How does this compare with Upwork, Fiverr and Toptal?', 'Use the calculator on this page. In short: professionals keep more than on Fiverr and never pay to apply as on Upwork, and clients see every price, unlike Toptal’s blended rates.'],
  ];
  return (
    <div className="wrap section pr">
      <script type="application/ld+json" dangerouslySetInnerHTML={ldScript(faqJsonLd(faq))} />
      <header className="pr-head">
        <h1>Pricing and fees</h1>
        <p>One flat fee on each side. No subscription, no paid applications, no contract fees, no markup. Posting a project is free; fees apply only when work is paid.</p>
      </header>

      <div className="pr-plans">
        <section className="pr-plan">
          <span className="pr-ico">
            <IBriefcase size={22} />
          </span>
          <h2>Clients</h2>
          <p className="pr-big">
            <b className="hl">{base.clientPct}%</b> service fee
          </p>
          <p className="pr-sub">Added on top of the team budget at checkout.</p>
          <ul>
            <li>
              <ICheck size={16} /> Publish projects and add any number of roles
            </li>
            <li>
              <ICheck size={16} /> A budget per role, fixed or hourly
            </li>
            <li>
              <ICheck size={16} /> Budget held, released role by role on approval
            </li>
            <li>
              <ICheck size={16} /> Unfilled roles come back to you
            </li>
          </ul>
          <Link className="btn btn-ink" href="/submit">
            Publish a project
          </Link>
        </section>
        <section className="pr-plan pr-plan-pro">
          <span className="pr-ico">
            <IUser size={22} />
          </span>
          <h2>Professionals</h2>
          <p className="pr-big">
            Keep <b className="up">{100 - base.proPct}%</b>
          </p>
          <p className="pr-sub">A {base.proPct}% fee comes off each paid seat.</p>
          <ul>
            <li>
              <IBolt size={16} /> {MONTHLY_CONNECTS} free Connects every month, 1 per application
            </li>
            <li>
              <ICheck size={16} /> The price is fixed before you start
            </li>
            <li>
              <ICheck size={16} /> Paid when your part is approved
            </li>
            <li>
              <ICheck size={16} /> Free profile in the talent directory
            </li>
          </ul>
          <Link className="btn btn-ink" href="/tables">
            Find a project
          </Link>
        </section>
      </div>

      <section className="pr-calc">
        <div>
          <h2>Try a budget</h2>
          <p>See what the client pays and what the team receives.</p>
        </div>
        <FeeCalculator tiers={rules.feeTiers} depositAboveCents={rules.depositAboveCents} depositPercent={rules.depositPercent} />
      </section>

      <section>
        <h2 className="pr-h2">Examples</h2>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Team budget</th>
                <th className="r">Client pays</th>
                <th className="r">Professionals receive</th>
              </tr>
            </thead>
            <tbody>
              {examples.map((b) => {
                const f = feesFor(b, rules.feeTiers);
                return (
                  <tr key={b}>
                    <td className="num">{money(b)}</td>
                    <td className="r num">{money(b + Math.round((b * f.clientPct) / 100))}</td>
                    <td className="r num">{money(b - Math.round((b * f.proPct) / 100))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {tiers ? (
          <p className="pr-note">
            Bigger budgets pay less: {tiers.map((t) => `${t.clientPct}% / ${t.proPct}% from ${money(t.fromCents)}`).join(', ')}.
          </p>
        ) : null}
      </section>

      <section className="pr-calc pr-vs">
        <div>
          <h2>Compare with other platforms</h2>
          <p>
            The same project on Upwork, Fiverr, Toptal and MadeVisa. Add people to see how per-contract costs add up. <Link href="/compare" className="link">Full comparison</Link>
          </p>
        </div>
        <FeeCompare clientPct={base.clientPct} proPct={base.proPct} initial={3000} />
      </section>

      <section>
        <h2 className="pr-h2">Never charged on MadeVisa</h2>
        <ul className="lp-why">
          <li>
            <b>$0</b>
            <span>to apply for a project: 60 free Connects every month</span>
          </li>
          <li>
            <b>$0</b>
            <span>per contract or per role added</span>
          </li>
          <li>
            <b>$0</b>
            <span>monthly subscription, for clients or professionals</span>
          </li>
          <li>
            <b>0%</b>
            <span>hidden markup: you see every role’s price</span>
          </li>
        </ul>
      </section>

      <section className="pr-facts">
        <div>
          <IWallet size={20} />
          <b>Deposits</b>
          <p>{rules.depositAboveCents ? `Projects above ${money(rules.depositAboveCents)} open with a ${rules.depositPercent}% deposit. The rest is due when the work is done.` : 'Every project is paid up front.'}</p>
        </div>
        <div>
          <IClock size={20} />
          <b>Clearing and payouts</b>
          <p>
            Approved money clears in {Object.values(LEVELS)
              .map((l) => l.limits.clearingDays)
              .join(', ')}{' '}
            days depending on your level. Payouts go out every Friday from {money(e.payoutMinCents)}.
          </p>
        </div>
        <div>
          <IShield size={20} />
          <b>Taxes</b>
          <p>Professionals add a W-9 or W-8BEN before the first payout. You are responsible for taxes on what you earn.</p>
        </div>
        <div>
          <IBolt size={20} />
          <b>Payment</b>
          <p>Card checkout in USD.{rules.payoneerEnabled ? ' Companies can also pay by Payoneer invoice.' : ''} Refunds follow the <Link href="/refunds">refund policy</Link>.</p>
        </div>
      </section>

      <section>
        <h2 className="pr-h2">Questions</h2>
        <div className="seo-faq">
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
