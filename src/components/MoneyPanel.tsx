'use client';
// The client's money controls on their table: pay (in full, a deposit, or the balance), adjust the
// budget and who gets how much, and cancel with a refund when nobody was hired.
import { useState } from 'react';
import { ROLES, type RoleKey } from '@/lib/roles.ts';
import { fundAction, fundWithCreditAction } from '@/app/actions/tables.ts';
import { adjustSplitAction, cancelTableAction, simulatePaymentAction, payoneerStartAction, payoneerSentAction } from '@/app/actions/market.ts';
import { PayTrust, CheckoutOverlay } from './PayTrust.tsx';
import { ActionForm, SubmitButton } from './FormKit.tsx';
import { splitBudget, type FeeTier } from '@/lib/budget.ts';

const usd = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export interface FundingInfo {
  productId: string;
  status: string;
  budget: number;
  pool: number;
  fee: number;
  feePercent: number;
  paid: number;
  deposit: number;
  next: { kind: 'full' | 'deposit' | 'balance'; amountCents: number } | null;
  checkout: { fixed: boolean } | null;
  paymentsReady: boolean;
  credit: number;
  canSimulate: boolean;
  isAdmin: boolean;
  pendingRewards: number;
  payoneerEnabled: boolean;
  payoneerUrl: string | null;
  payoneerBlocked: string | null;
  payoneerClaim: { code: string; amount_cents: number; pay_url: string | null } | null;
}

export function FundingPanel({ f }: { f: FundingInfo }) {
  const due = Math.max(0, f.budget - f.paid);
  const label = f.next?.kind === 'deposit' ? 'Pay the deposit' : f.next?.kind === 'balance' ? 'Pay the balance' : 'Pay and open the table';
  return (
    <div className="stack money" id="pay" style={{ ['--gap' as string]: '10px' }}>
      <div className="small">
        <div className="summary-row muted">
          <span>Budget for the team</span>
          <span className="num">{usd(f.pool)}</span>
        </div>
        <div className="summary-row muted">
          <span>Service fee ({f.feePercent}%)</span>
          <span className="num">{usd(f.fee)}</span>
        </div>
        <div className="summary-row">
          <span>Total</span>
          <b className="num">{usd(f.budget)}</b>
        </div>
        <div className="summary-row">
          <span>Paid so far</span>
          <b className="num">{usd(f.paid)}</b>
        </div>
        {due ? (
          <div className="summary-row">
            <span>Still due</span>
            <b className="num" style={{ color: 'var(--ember-ink)' }}>
              {usd(due)}
            </b>
          </div>
        ) : null}
      </div>
      {f.next?.kind === 'deposit' ? (
        <p className="tiny muted">
          Big budget: pay a {usd(f.deposit)} deposit to open the table now, and the remaining {usd(f.budget - f.deposit)} once the work is done. Approved rewards beyond the
          deposit wait until then.
        </p>
      ) : null}
      {f.pendingRewards > 0 ? <p className="notice notice-ember small">{usd(f.pendingRewards)} of approved rewards are waiting for your balance payment.</p> : null}
      {f.next ? (
        <>
          {f.credit >= f.next.amountCents ? (
            <ActionForm action={fundWithCreditAction}>
              <input type="hidden" name="productId" value={f.productId} />
              <SubmitButton className="btn btn-block" pendingText="Paying…">
                Pay {usd(f.credit >= due ? due : f.next.amountCents)} from your balance ({usd(f.credit)} available)
              </SubmitButton>
            </ActionForm>
          ) : null}
          {f.payoneerEnabled ? <PayoneerBox f={f} /> : null}
          {f.paymentsReady ? (
            <ActionForm action={fundAction}>
              <input type="hidden" name="productId" value={f.productId} />
              <SubmitButton className="btn btn-ember btn-block" pendingText="Opening Gumroad…">
                {label}: {usd(f.next.amountCents)}
              </SubmitButton>
              <p className="tiny muted" style={{ marginTop: 6 }}>
                {f.checkout?.fixed
                  ? `Secure checkout on Gumroad at a fixed ${usd(f.next.amountCents)}.`
                  : `Secure checkout on Gumroad. If it asks for an amount, enter exactly ${usd(f.next.amountCents)}.`}{' '}
                Confirmed within a minute.
                {f.isAdmin ? ' Admin: buying with your own Gumroad account makes a test purchase, and it is accepted for this order.' : ''}
              </p>
              <PayTrust compact />
              <CheckoutOverlay amount={usd(f.next.amountCents)} />
            </ActionForm>
          ) : f.payoneerEnabled ? null : (
            <p className="notice notice-warn small">Payments are not set up on this server yet.{f.isAdmin ? ' Add Gumroad products in Admin → Pricing.' : ''}</p>
          )}
          {f.canSimulate ? (
            <ActionForm action={simulatePaymentAction}>
              <input type="hidden" name="productId" value={f.productId} />
              <SubmitButton className="btn btn-sm btn-ghost btn-block" pendingText="Recording…">
                Admin test: mark {usd(f.next.amountCents)} as paid (no card)
              </SubmitButton>
            </ActionForm>
          ) : null}
        </>
      ) : (
        <p className="notice notice-ok small">Fully paid.</p>
      )}
    </div>
  );
}

/** Pay by Payoneer link: get a code, pay with it in the description, an admin confirms. */
function PayoneerBox({ f }: { f: FundingInfo }) {
  const c = f.payoneerClaim && f.next && f.payoneerClaim.amount_cents === f.next.amountCents ? f.payoneerClaim : null;
  const link = c?.pay_url ?? f.payoneerUrl;
  if (f.payoneerBlocked) {
    return (
      <div className="card card-tight small payoneer">
        <p className="strong">Business invoice (Payoneer)</p>
        <p className="tiny muted">Payoneer payment links cannot be paid from {f.payoneerBlocked}. Use the card checkout, or contact us for a bank transfer.</p>
      </div>
    );
  }
  return (
    <div className="card card-tight small stack payoneer" style={{ ['--gap' as string]: '8px' }}>
      <p className="strong">Business invoice (Payoneer)</p>
      {c && !link ? (
        <p className="tiny">
          We are preparing your Payoneer invoice for <b>{usd(c.amount_cents)}</b> (<b className="code-pill">{c.code}</b>). You get a notification with the payment link, usually within a few hours.
        </p>
      ) : !c ? (
        <ActionForm action={payoneerStartAction} className="stack">
          <input type="hidden" name="productId" value={f.productId} />
          <p className="tiny muted">For companies paying for these services. We send you a Payoneer payment request for the exact amount (card, bank transfer or Payoneer balance), usually within a few hours. Paying personally? Use the card checkout.</p>
          <input className="input" name="company" maxLength={100} placeholder="Company or business name" aria-label="Company or business name" required />
          <label className="check tiny">
            <input type="checkbox" name="business" />
            <span>I am paying on behalf of a business, for professional services</span>
          </label>
          <SubmitButton className="btn btn-sm btn-block" pendingText="…">
            Get a business invoice for {usd(f.next!.amountCents)}
          </SubmitButton>
        </ActionForm>
      ) : (
        <>
          <ol className="tiny" style={{ margin: 0, paddingLeft: 18 }}>
            <li>
              Open the Payoneer payment request and pay {c.pay_url ? <b>{usd(c.amount_cents)}</b> : <>exactly <b>{usd(c.amount_cents)}</b></>} (USD) as your business.
            </li>
            {c.pay_url ? null : (
              <li>
                Write <b className="code-pill">{c.code}</b> in the description or reference.
              </li>
            )}
            <li>Come back and press “I have paid”.</li>
          </ol>
          <a className="btn btn-sm btn-ember btn-block" href={link!} target="_blank" rel="noopener noreferrer">
            Pay {usd(c.amount_cents)} on Payoneer ↗
          </a>
          <ActionForm action={payoneerSentAction} className="stack" >
            <input type="hidden" name="productId" value={f.productId} />
            <input className="input" name="payer" maxLength={120} placeholder="Company name on the payment (helps us find it)" aria-label="Company name on the payment" />
            <SubmitButton className="btn btn-sm btn-ink btn-block" pendingText="…">
              I have paid
            </SubmitButton>
          </ActionForm>
        </>
      )}
    </div>
  );
}

export interface SplitSeat {
  id: string;
  role: RoleKey;
  cents: number;
  status: string;
  who: string | null;
  committed: boolean;
}

/** Re-divide the budget between seats, or change the budget. Final seats are locked; accepted seats can only go up. */
export function SplitEditor({ productId, budget, feeTiers, minSeatCents, seats }: { productId: string; budget: number; feeTiers: FeeTier[]; minSeatCents: number; seats: SplitSeat[] }) {
  const [b, setB] = useState(String(budget / 100));
  const [vals, setVals] = useState<string[]>(seats.map((s) => String(s.cents / 100)));
  const budgetC = Math.round((Number(b) || 0) * 100);
  const { poolCents, totalCents, feePercent } = splitBudget(budgetC, feeTiers);
  const total = vals.reduce((a, v) => a + Math.round((Number(v) || 0) * 100), 0);
  const diff = poolCents - total;
  const evenly = () => {
    const free = seats.map((s, i) => (s.status === 'approved' || s.status === 'rejected' ? null : i)).filter((x): x is number => x !== null);
    const lockedSum = seats.reduce((a, s, i) => a + (free.includes(i) ? 0 : Math.round((Number(vals[i]) || 0) * 100)), 0);
    const left = poolCents - lockedSum;
    const each = Math.floor(left / free.length / 100) * 100;
    let rem = left - each * free.length;
    setVals(
      vals.map((v, i) => {
        if (!free.includes(i)) return v;
        const extra = rem > 0 ? Math.min(rem, 100) : 0;
        rem -= extra;
        return String((each + extra) / 100);
      }),
    );
  };
  return (
    <ActionForm action={adjustSplitAction} className="stack split">
      <input type="hidden" name="productId" value={productId} />
      <label className="field" style={{ margin: 0 }}>
        <span className="label small">Budget for the team ($)</span>
        <input className="input" name="budget" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value.replace(/[^0-9.]/g, '').slice(0, 9))} />
        <span className="hint">
          You pay {usd(totalCents)} with the {feePercent}% service fee. Raising it adds to what you pay later; lowering it returns any extra as credit.
        </span>
      </label>
      {seats.map((s, i) => {
        const locked = s.status === 'approved' || s.status === 'rejected';
        return (
          <label key={s.id} className="split-row" style={{ ['--c' as string]: ROLES[s.role].color }}>
            <input type="hidden" name="seatId" value={s.id} />
            <span className="split-t">
              <b>{ROLES[s.role].name}</b>
              <i>{s.who ? `${s.who}${locked ? ' · final' : s.committed ? ' · can only go up' : ''}` : 'open seat'}</i>
            </span>
            <span className="money-input">
              <span aria-hidden="true">$</span>
              <input className="input" name="amount" inputMode="decimal" value={vals[i]} readOnly={locked} onChange={(e) => setVals((x) => x.map((v, k) => (k === i ? e.target.value.replace(/[^0-9.]/g, '').slice(0, 9) : v)))} aria-label={`${ROLES[s.role].name} amount`} />
            </span>
          </label>
        );
      })}
      <p className={`small ${diff === 0 ? 'muted' : ''}`} style={diff === 0 ? undefined : { color: 'var(--bad, #c92a2a)' }}>
        {diff === 0 ? `Seats add up to ${usd(total)}.` : diff > 0 ? `${usd(diff)} left to share out.` : `${usd(-diff)} too much: lower a seat or raise the budget.`} Minimum {usd(minSeatCents)} per seat.
      </p>
      <div className="row row-wrap" style={{ ['--gap' as string]: '8px' }}>
        <button type="button" className="btn btn-sm btn-ghost" onClick={evenly}>
          Split evenly
        </button>
        <SubmitButton className="btn btn-sm btn-ink" pendingText="Saving…" disabled={diff !== 0}>
          Save the split
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function CancelForm({ productId, paid }: { productId: string; paid: number }) {
  return (
    <ActionForm action={cancelTableAction} className="stack" >
      <input type="hidden" name="productId" value={productId} />
      <p className="tiny muted">Nobody has started yet. Cancel the table and {paid ? `get the ${usd(paid)} you paid back (refunded to your card by an admin, usually within 2 days)` : 'nothing is charged'}.</p>
      <label className="check small">
        <input type="checkbox" name="confirm" />
        <span>Yes, cancel this table{paid ? ' and refund me' : ''}</span>
      </label>
      <SubmitButton className="btn btn-sm btn-ghost btn-danger" pendingText="Cancelling…">
        Cancel table{paid ? ' and refund' : ''}
      </SubmitButton>
    </ActionForm>
  );
}
