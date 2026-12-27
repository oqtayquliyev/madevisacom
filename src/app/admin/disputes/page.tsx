import Link from 'next/link';
import { adminDisputes, adminFlagged } from '@/lib/admin.ts';
import { resolveDisputeAction, proposeMediationAction } from '@/app/actions/admin.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { shortDate, ago } from '@/components/ui.tsx';

export default async function AdminDisputes() {
  const [disputes, flagged] = await Promise.all([adminDisputes(), adminFlagged()]);
  return (
    <div className="stack" style={{ ['--gap' as string]: '36px' }}>
      <section className="stack">
        <h1 className="h2">Disputes</h1>
        <p className="small muted">Judge the creator’s rejection against the published reasons. Negative feedback alone is never grounds for rejection.</p>
        {disputes.length ? (
          disputes.map((d) => (
            <div key={d.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <div className="row spread row-wrap">
                <p className="strong">
                  @{d.judge_handle} at{' '}
                  <Link className="link" href={`/p/${d.product_slug}`}>
                    {d.product_name}
                  </Link>
                </p>
                <div className="row" style={{ ['--gap' as string]: '6px' }}>
                  {d.status === 'open' ? <span className="pill">{d.stage === 'settle' ? 'Settling' : d.stage === 'mediation' ? 'Mediation' : 'Final decision'}</span> : null}
                  <span className={`pill ${d.status === 'open' ? 'pill-warn' : d.status === 'overturned' ? 'pill-ok' : ''}`}>{d.status}</span>
                </div>
              </div>
              <p className="small">
                <b>Rejection:</b> {d.decision_reason}
              </p>
              <p className="small">
                <b>Appeal ({shortDate(d.created_at)}):</b> {d.reason}
              </p>
              {d.creator_reply ? (
                <p className="small">
                  <b>Creator replied:</b> {d.creator_reply}
                </p>
              ) : null}
              {d.status === 'open' && d.stage === 'settle' && d.settle_until ? <p className="small muted">The two sides are settling it themselves until {shortDate(d.settle_until)}. You can still decide early.</p> : null}
              {d.status === 'open' && d.proposal ? (
                <p className="small">
                  <b>Proposal:</b> {d.proposal} · reviewer {d.judge_accepts === 1 ? 'accepted' : d.judge_accepts === 0 ? 'declined' : 'has not answered'} · creator {d.owner_accepts === 1 ? 'accepted' : d.owner_accepts === 0 ? 'declined' : 'has not answered'}
                  {d.proposal_until ? ` · closes ${ago(d.proposal_until)}` : ''}
                </p>
              ) : null}
              <Link className="link small" href={`/p/${d.product_slug}`}>
                Read the take on the table page
              </Link>
              {d.status === 'open' && d.stage !== 'final' ? (
                <ActionForm action={proposeMediationAction} className="row row-wrap">
                  <input type="hidden" name="disputeId" value={d.id} />
                  <select className="select" name="kind" aria-label="Proposal" style={{ height: 38, width: 190 }} defaultValue="partial">
                    <option value="approve">Approve in full</option>
                    <option value="partial">Pay a share</option>
                    <option value="uphold">Keep the rejection</option>
                  </select>
                  <input className="input" name="percent" defaultValue="50" inputMode="numeric" aria-label="Percent for a share" style={{ width: 70, height: 38 }} />
                  <input className="input" name="note" placeholder="Why this is fair (both sides read it)" aria-label="Reason" style={{ width: 280, height: 38 }} />
                  <SubmitButton className="btn btn-sm">Send mediation proposal</SubmitButton>
                </ActionForm>
              ) : null}
              {d.status === 'open' ? (
                <ActionForm action={resolveDisputeAction} className="stack">
                  <input type="hidden" name="disputeId" value={d.id} />
                  <textarea className="textarea" name="note" placeholder="Resolution note (shown to the reviewer if upheld)" style={{ minHeight: 60 }} />
                  <div className="row" style={{ ['--gap' as string]: '8px' }}>
                    <SubmitButton name="outcome" value="overturn" className="btn btn-ember btn-sm">
                      Overturn and approve
                    </SubmitButton>
                    <SubmitButton name="outcome" value="uphold" className="btn btn-sm">
                      Uphold rejection
                    </SubmitButton>
                  </div>
                </ActionForm>
              ) : d.resolution_note ? (
                <p className="small muted">Note: {d.resolution_note}</p>
              ) : null}
            </div>
          ))
        ) : (
          <p className="empty small">No disputes.</p>
        )}
      </section>
      <section className="stack">
        <h2 className="h2">Flagged takes</h2>
        {flagged.length ? (
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr>
                  <th>Take</th>
                  <th>Flags</th>
                  <th>Seat status</th>
                </tr>
              </thead>
              <tbody>
                {flagged.map((f) => (
                  <tr key={f.seat_id}>
                    <td>
                      “{f.headline}” <span className="tiny muted">by @{f.judge_handle} at </span>
                      <Link className="link small" href={`/p/${f.product_slug}`}>
                        {f.product_name}
                      </Link>
                    </td>
                    <td>
                      {f.flags.split(',').map((x) => (
                        <span key={x} className={`pill ${x === 'duplicate' ? 'pill-bad' : 'pill-warn'}`} style={{ marginRight: 4 }}>
                          {x.replace('_', ' ')}
                        </span>
                      ))}
                    </td>
                    <td>{f.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty small">Nothing flagged.</p>
        )}
      </section>
    </div>
  );
}
