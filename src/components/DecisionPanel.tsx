'use client';
import { ActionForm, SubmitButton } from './FormKit.tsx';
import Link from 'next/link';
import { askFollowupAction, decideAction, passBottleAction } from '@/app/actions/tables.ts';

const REASONS: [string, string][] = [
  ['off_topic', 'Does not review this product or answer the seat’s question'],
  ['no_specifics', 'No specific, actionable findings'],
  ['copied', 'Copied or duplicated content'],
  ['not_tested', 'Claims testing that was not done'],
  ['abusive', 'Abusive or hateful content'],
];

const RUBRIC: [string, string][] = [
  ['q_relevance', 'Relevant to the brief'],
  ['q_specific', 'Specific'],
  ['q_actionable', 'Actionable'],
  ['q_evidence', 'Evidence quality'],
];

export function DecisionPanel({ seatId, canRevise }: { seatId: string; canRevise: boolean }) {
  return (
    <ActionForm action={decideAction} className="card card-mist card-tight stack" id={`decide-${seatId}`}>
      <input type="hidden" name="seatId" value={seatId} />
      <p className="small strong">Your decision</p>
      <p className="tiny muted">Judge the take against the seat’s brief, not whether you agree. A professional who questions your assumptions is doing the job; negative feedback is not a reason to reject. Undecided takes approve themselves after 5 days (you can extend once by 3).</p>
      <label className="field">
        <span className="label small">Note to the reviewer (needed for revision or rejection)</span>
        <textarea className="textarea" name="note" rows={2} maxLength={600} style={{ minHeight: 64 }} placeholder="What is missing, specifically?" />
      </label>
      <label className="field">
        <span className="label small">Rejection reason (only if rejecting)</span>
        <select className="select" name="reason" defaultValue="off_topic">
          {REASONS.map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <details>
        <summary className="small strong" style={{ cursor: 'pointer' }}>
          Rate the work (optional, only when approving)
        </summary>
        <p className="tiny muted" style={{ margin: '6px 0' }}>
          Rate against the brief. Never rate whether you agree with the opinion.
        </p>
        <div className="row row-wrap" style={{ ['--gap' as string]: '10px' }}>
          {RUBRIC.map(([name, label]) => (
            <label key={name} className="field" style={{ marginTop: 0, minWidth: 130 }}>
              <span className="label tiny">{label}</span>
              <select className="select" name={name} defaultValue="">
                <option value="">–</option>
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {n} / 5
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </details>
      <div className="row row-wrap" style={{ ['--gap' as string]: '8px' }}>
        <SubmitButton name="kind" value="approve" className="btn btn-ember btn-sm" pendingText="Saving…">
          Approve
        </SubmitButton>
        {canRevise ? (
          <SubmitButton name="kind" value="revision" className="btn btn-sm">
            Ask for revision
          </SubmitButton>
        ) : null}
        <SubmitButton name="kind" value="reject" className="btn btn-sm btn-danger">
          Reject
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function PassBottle({ seatId }: { seatId: string }) {
  return (
    <ActionForm action={passBottleAction}>
      <input type="hidden" name="seatId" value={seatId} />
      <SubmitButton className="btn btn-sm btn-ink" pendingText="Passing…">
        Pass the bottle to this take
      </SubmitButton>
    </ActionForm>
  );
}

export function AskFollowup({ seatId }: { seatId: string }) {
  return (
    <ActionForm action={askFollowupAction} className="stack">
      <input type="hidden" name="seatId" value={seatId} />
      <label className="field">
        <span className="label small">Ask the reviewer one question about a specific finding</span>
        <input className="input" name="question" maxLength={300} placeholder="Why did you expect the phone number field to appear on step 2?" />
      </label>
      <div className="row row-wrap" style={{ ['--gap' as string]: '10px' }}>
        <SubmitButton className="btn btn-sm" pendingText="Sending…">
          Send question
        </SubmitButton>
        <Link className="small link" href={`/seat/${seatId}/receipt`}>
          Contribution Receipt
        </Link>
      </div>
    </ActionForm>
  );
}
