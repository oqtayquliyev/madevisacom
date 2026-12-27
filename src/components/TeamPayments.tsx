// The team's payments page section: what the client paid, what is held for the team, waiting for review, approved and
// still due. Shown to the client and to everyone seated at the table. Professionals can raise a payment problem.
import { money } from '@/lib/roles.ts';
import { coveredRewards } from '@/lib/budget.ts';
import { ReportForm } from './WorkflowForms.tsx';

export interface TeamMoney {
  productId: string;
  back: string;
  budget: number;
  pool: number;
  paid: number;
  seats: { status: string; reward_cents: number; reward_pending?: number | null }[];
  isOwner: boolean;
  isPro: boolean;
}

export function TeamPayments({ m }: { m: TeamMoney }) {
  const covered = coveredRewards(m.paid, m.budget || m.pool, m.pool);
  const approved = m.seats.filter((s) => s.status === 'approved').reduce((a, s) => a + s.reward_cents, 0);
  const owed = m.seats.reduce((a, s) => a + Number(s.reward_pending ?? 0), 0);
  const released = Math.max(0, approved - owed);
  const review = m.seats.filter((s) => s.status === 'submitted').reduce((a, s) => a + s.reward_cents, 0);
  const escrow = Math.max(0, covered - released);
  const due = Math.max(0, (m.budget || m.pool) - m.paid);
  const pct = (n: number) => `${m.pool ? Math.min(100, Math.round((n / m.pool) * 100)) : 0}%`;
  return (
    <section className="tp2" aria-labelledby="tp2-t">
      <div className="tp2-head">
        <h2 id="tp2-t">Team payments</h2>
        <span>
          Team budget <b>{money(m.pool)}</b>
        </span>
      </div>
      <div className="tp2-bar" aria-hidden="true">
        <i className="tp2-released" style={{ width: pct(released) }} />
        <i className="tp2-escrow" style={{ width: pct(Math.max(0, escrow)) }} />
      </div>
      <dl className="tp2-grid">
        <div>
          <dt>Client paid</dt>
          <dd>{money(m.paid)}</dd>
        </div>
        <div>
          <dt>
            <i className="tp2-key tp2-escrow" /> Held for the team
          </dt>
          <dd className="hl">{money(escrow)}</dd>
        </div>
        <div>
          <dt>Waiting for review</dt>
          <dd>{money(review)}</dd>
        </div>
        <div>
          <dt>
            <i className="tp2-key tp2-released" /> Approved and released
          </dt>
          <dd className="good">{money(released)}</dd>
        </div>
        <div>
          <dt>Approved, waiting for payment</dt>
          <dd className={owed ? 'bad' : ''}>{money(owed)}</dd>
        </div>
        <div>
          <dt>Still due from the client</dt>
          <dd className={due ? 'bad' : 'good'}>{money(due)}</dd>
        </div>
      </dl>
      {m.isOwner && due ? (
        <p className="tp2-note">
          Pay the remaining <b>{money(due)}</b> to continue. <a href="#pay">Pay now</a>
        </p>
      ) : null}
      {m.isPro ? (
        <div className="tp2-report">
          <span>Something wrong with a payment?</span>
          <ReportForm kind="table" targetId={m.productId} back={m.back} label="Send a payment issue to MadeVisa" only={['payment_balance', 'payment_approved', 'payment_other']} />
        </div>
      ) : null}
    </section>
  );
}
