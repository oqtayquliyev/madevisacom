import Link from 'next/link';
import { listSignals } from '@/lib/protocol.ts';
import { reviewSignalAction } from '@/app/actions/admin.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { ROLES, type RoleKey } from '@/lib/roles.ts';
import { shortDate } from '@/components/ui.tsx';

const KIND: Record<string, string> = {
  duplicate_content: 'Identical findings in another submission',
  low_effort: 'Very short or not specific',
  similar_in_table: 'Wording overlaps with another reviewer at the same table',
  fast_submission: 'Submitted within minutes of taking the seat',
  unrelated_to_product: 'Does not mention the product',
};

export default async function AdminSignals() {
  const [open, recent] = await Promise.all([listSignals('open'), listSignals('confirmed', 20)]);
  return (
    <div className="stack" style={{ ['--gap' as string]: '36px' }}>
      <section className="stack">
        <h1 className="h2">Integrity signals</h1>
        <p className="small muted">
          Automated checks only raise a signal. Open the Contribution Receipt, look at the evidence, then dismiss or confirm with a reason. Never confirm on a signal alone, and never use an AI-text detector as the basis.
        </p>
        {open.length ? (
          open.map((g) => (
            <div key={g.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <div className="row spread row-wrap">
                <p className="strong">
                  {g.judge_name ?? 'Reviewer'} · {ROLES[g.role as RoleKey]?.name ?? g.role} at{' '}
                  <Link className="link" href={`/p/${g.product_slug}`}>
                    {g.product_name}
                  </Link>
                </p>
                <span className="pill pill-warn">{KIND[g.kind] ?? g.kind}</span>
              </div>
              <p className="small">{g.detail}</p>
              <p className="tiny muted">Raised {shortDate(g.created_at)}</p>
              <Link className="link small" href={`/seat/${g.seat_id}/receipt`}>
                Open the Contribution Receipt
              </Link>
              <ActionForm action={reviewSignalAction} className="stack">
                <input type="hidden" name="signalId" value={g.id} />
                <textarea className="textarea" name="note" placeholder="Reason for your decision (recorded in the audit log)" style={{ minHeight: 60 }} />
                <div className="row" style={{ ['--gap' as string]: '8px' }}>
                  <SubmitButton name="outcome" value="dismiss" className="btn btn-sm" pendingText="Saving…">
                    Dismiss
                  </SubmitButton>
                  <SubmitButton name="outcome" value="confirm" className="btn btn-sm btn-danger">
                    Confirm violation
                  </SubmitButton>
                </div>
              </ActionForm>
            </div>
          ))
        ) : (
          <p className="empty small">No open signals.</p>
        )}
      </section>
      {recent.length ? (
        <section className="stack">
          <h2 className="h3">Recently confirmed</h2>
          <ul className="small" style={{ paddingLeft: 18 }}>
            {recent.map((g) => (
              <li key={g.id}>
                {g.judge_name ?? 'Reviewer'} · {KIND[g.kind] ?? g.kind} · {g.review_note}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
