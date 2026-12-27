import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/session.ts';
import { balances, ledgerFor } from '@/lib/takes.ts';
import { getProfile } from '@/lib/users.ts';
import { payoutHistory } from '@/lib/admin.ts';
import { money } from '@/lib/roles.ts';
import { shortDate } from '@/components/ui.tsx';
import { creditBalance, creditHistory } from '@/lib/settlement.ts';
import { nextPayoutDate } from '@/lib/payouts.ts';
import { env } from '@/lib/env.ts';
import { payoutRoom } from '@/lib/payouts.ts';
import { trustFor } from '@/lib/trust.ts';
import { RefundRequestForm } from '@/components/AccountForms.tsx';
import { AppShell } from '@/components/AppShell.tsx';

export const metadata: Metadata = { title: 'Earnings' };
export const dynamic = 'force-dynamic';

const KIND = { reward: 'Reward', reversal: 'Reversal', payout: 'Payout', payout_return: 'Payout returned' } as Record<string, string>;

export default async function Earnings() {
  const user = await requireUser('/earnings');
  const [b, ledger, profile, payouts, credit, creditRows] = await Promise.all([balances(user.id), ledgerFor(user.id), getProfile(user.id), payoutHistory(user.id), creditBalance(user.id), creditHistory(user.id, 20)]);
  const minPayout = env().payoutMinCents;
  const trust = await trustFor(user.id);
  const room = await payoutRoom(user.id);
  return (
    <AppShell active="payments">
    <div className="wrap section stack" style={{ ['--gap' as string]: '28px' }}>
      <h1 className="h2" id="overview">Payments overview</h1>
      <div className="stats">
        <div className="stat">
          <b>{money(b.availableCents)}</b>
          <span>Payable now</span>
        </div>
        <div className="stat">
          <b>{money(b.clearingCents)}</b>
          <span>Clearing{b.nextClearsAt ? `, next on ${b.nextClearsAt.slice(0, 10)}` : ''}</span>
        </div>
        <div className="stat">
          <b>{money(b.pendingCents)}</b>
          <span>Waiting for client approval</span>
        </div>
        <div className="stat">
          <b>{money(b.earnedCents)}</b>
          <span>Total earned</span>
        </div>
        <div className="stat">
          <b>{money(b.paidCents)}</b>
          <span>Total paid out</span>
        </div>
      </div>
      <div className="notice small">
        Money becomes payable after a short clearing window (7, 5, 3 or 2 days depending on your level) so refunds and fraud can be caught. Payouts go out every Friday (next: {nextPayoutDate()}) once you have at least {money(minPayout)} payable, a legal name and a country in your settings.{' '}
        {profile?.payout_method ? (
          <>
            Current method: <b>{profile.payout_method}</b>.
          </>
        ) : (
          <>You have not added a payout method yet.</>
        )}{' '}
        {trust.limits.weeklyPayoutCents !== null ? <> Your {trust.label} level allows up to {money(trust.limits.weeklyPayoutCents)} in payouts per 7 days ({money(room ?? 0)} left now); anything above stays payable for the next Friday. The cap lifts as you level up.{' '}</> : null}
        <Link className="link" href="/settings#payout">
          {profile?.payout_method ? 'Change it' : 'Add one'}
        </Link>
      </div>
      {credit > 0 || creditRows.length ? (
        <section className="card stack" id="credit">
          <h2 className="h3">Platform credit: {money(credit)}</h2>
          <p className="small muted">Credit comes from seats nobody filled, rejected seats that were reversed, tips and refunds. It funds your next table. It is not a payout.</p>
          {creditRows.length ? (
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
              {creditRows.map((c) => (
                <li key={c.id}>
                  {shortDate(c.created_at)} · {c.amount_cents < 0 ? '−' : '+'}
                  {money(Math.abs(c.amount_cents))} · {c.memo}
                </li>
              ))}
            </ul>
          ) : null}
          {credit > 0 ? <RefundRequestForm maxLabel={money(credit)} /> : null}
          <Link className="link small" href="/refunds">Refund rules</Link>
        </section>
      ) : null}
      <section id="transactions">
        <h2 className="h3" style={{ marginBottom: 12 }}>
          Transactions
        </h2>
        {ledger.length ? (
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Detail</th>
                  <th className="r">Amount</th>
                </tr>
              </thead>
              <tbody>
                {ledger.map((l) => (
                  <tr key={l.id}>
                    <td className="num">{shortDate(l.created_at)}</td>
                    <td>{KIND[l.kind] ?? l.kind}</td>
                    <td>
                      {l.seat_id ? (
                        <Link className="link" href={`/seat/${l.seat_id}`}>
                          {l.memo}
                        </Link>
                      ) : (
                        l.memo
                      )}
                    </td>
                    <td className="r num" style={{ color: l.amount_cents < 0 ? 'var(--ink-2)' : 'var(--ok)' }}>
                      {l.amount_cents < 0 ? '−' : '+'}
                      {money(Math.abs(l.amount_cents))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty small">No money has moved yet. Approved takes on funded tables show up here.</p>
        )}
      </section>
      {payouts.length ? (
        <section id="payouts">
          <h2 className="h3" style={{ marginBottom: 12 }}>
            Payouts
          </h2>
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Method</th>
                  <th>Reference</th>
                  <th>Status</th>
                  <th className="r">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((p) => (
                  <tr key={p.id}>
                    <td>{shortDate(p.created_at)}</td>
                    <td>{p.method}</td>
                    <td>{p.reference || '—'}</td>
                    <td>{p.status === 'sent' ? <span className="pill pill-ok">Sent</span> : <span className="pill pill-bad">Failed, returned</span>}</td>
                    <td className="r num">{money(p.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
    </AppShell>
  );
}
