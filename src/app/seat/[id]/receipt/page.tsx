import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { requireUser, isAdmin } from '@/lib/session.ts';
import { receiptFor, checkSummary, EVENT_LABELS, type CheckState } from '@/lib/protocol.ts';
import { AI_USE, EVIDENCE, MODES, ROLES, money } from '@/lib/roles.ts';
import { RoleBadge, SeatStatusPill, shortDate } from '@/components/ui.tsx';
import { getDb } from '@/lib/db.ts';
import { getSeatTraceAssessment } from '@/lib/trace/store.ts';
import { BEHAVIORAL_LABELS, EVIDENCE_KIND_META, type BehavioralScore } from '@/lib/trace/scoring.ts';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Contribution Receipt', robots: { index: false } };

const STATE: Record<CheckState, { text: string; cls: string }> = {
  met: { text: 'Done', cls: 'pill pill-ok' },
  unmet: { text: 'Not met', cls: 'pill pill-bad' },
  pending: { text: 'Not yet', cls: 'pill pill-warn' },
  'n/a': { text: 'Not required', cls: 'pill' },
};

function when(iso: string): string {
  return `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
}

export default async function ReceiptPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireUser(`/seat/${id}/receipt`);
  const r = await receiptFor(id);
  if (!r) notFound();
  const { seat, product: p } = r;
  // Only the reviewer, the table's creator and administrators can read a receipt.
  if (seat.judge_id !== user.id && p.owner_id !== user.id && !(await isAdmin(user))) notFound();
  const role = ROLES[seat.role];
  const sum = checkSummary(r.checks);
  const automated = r.events.filter((e) => e.kind.startsWith('check:'));
  const timeline = r.events.filter((e) => !e.kind.startsWith('check:'));
  const quality = r.take && r.take.q_relevance !== null ? r.take : null;
  const trace = await getSeatTraceAssessment(await getDb(), id);

  return (
    <div className="wrap section" >
      <Link href={`/p/${p.slug}`} className="small muted">
        {p.name}
      </Link>
      <header className="row row-wrap" style={{ ['--gap' as string]: '14px', margin: '10px 0 24px' }}>
        <RoleBadge role={seat.role} size={46} />
        <div className="grow">
          <h1 className="h2">Contribution Receipt</h1>
          <p className="muted">
            {role.name} seat · {r.judge ? r.judge.name : 'no reviewer'} · {p.name}
          </p>
        </div>
        <SeatStatusPill status={seat.status} />
      </header>

      <div className="stack" style={{ ['--gap' as string]: '22px' }}>
        <section className="card stack" style={{ ['--gap' as string]: '8px' }}>
          <h2 className="h3">Terms the reviewer accepted</h2>
          {r.terms ? (
            <>
              <p className="small">
                <b>{MODES[r.terms.mode].name}.</b> {MODES[r.terms.mode].rule}
              </p>
              <p className="small">
                <b>Evidence required:</b> {EVIDENCE[r.terms.evidence].name}
              </p>
              <p className="small">
                <b>Approved when:</b> {r.terms.criteria || `the reviewer delivers this: ${role.deliverable}`}
              </p>
              <p className="small">
                <b>Reward:</b> {r.terms.rewardCents ? `${money(r.terms.rewardCents)} USD` : 'free practice seat'} · <b>Deadline:</b> {shortDate(r.terms.deadline)}
              </p>
              <p className="tiny muted">Accepted {seat.terms_accepted_at ? when(seat.terms_accepted_at) : ''}. Fixed for this assignment.</p>
            </>
          ) : (
            <p className="small muted">No reviewer has accepted this seat yet.</p>
          )}
        </section>

        <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
          <div className="row spread row-wrap">
            <h2 className="h3">Human contribution</h2>
            <span className="small muted">
              {sum.met} of {sum.total} checks done
            </span>
          </div>
          <p className="tiny muted">These record what the reviewer actually did. They are separate from how good the review is, and none of them is an AI-text detector.</p>
          <div className="dt-wrap">
            <table className="dt">
              <tbody>
                {r.checks.map((c) => (
                  <tr key={c.key}>
                    <td>
                      <p className="strong small">{c.label}</p>
                      <p className="tiny muted">{c.detail}</p>
                    </td>
                    <td className="r">
                      <span className={STATE[c.state].cls}>{STATE[c.state].text}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {trace ? (
          <section className="card stack" style={{ ['--gap' as string]: '12px' }}>
            <div className="row spread row-wrap">
              <div>
                <h2 className="h3">TRACE Assessment ({trace.profession})</h2>
                <p className="tiny muted">
                  Task ownership, Reasoning, Authorship, Contribution &amp; Evidence · Rubric {trace.rubric_version} · {trace.complexity_tier} tier
                </p>
              </div>
              <span className={trace.status === 'verified' ? 'pill pill-ok' : trace.status === 'flagged' ? 'pill pill-bad' : 'pill'}>
                {trace.status === 'verified' ? 'Verified by human review' : trace.status === 'flagged' ? 'Flagged for review' : 'Preliminary automated assessment'}
              </span>
            </div>
            <div className="tr-metrics">
              <div className="tr-metric">
                <span>Human Skill Score</span>
                <b>{trace.human_skill_score != null ? `${trace.human_skill_score}/100` : '—'}</b>
                <small>Demonstrated professional capability</small>
              </div>
              <div className="tr-metric">
                <span>Human Contribution (HCI)</span>
                <b>{trace.final_hci != null ? `${trace.final_hci}/100` : '—'}</b>
                <small>Project-specific weighted contribution</small>
              </div>
              <div className="tr-metric">
                <span>Evidence Confidence</span>
                <b>{trace.evidence_confidence}%</b>
                <small>Completeness &amp; reliability of artifacts</small>
              </div>
            </div>
            <p className="tiny muted">
              TRACE evaluates demonstrable human judgment and evidence — never AI-text detection and never claiming 100% human authorship certainty. AI-assisted work can earn strong HCI scores when human decisions, craft, and accountability are evidenced.
            </p>
            {trace.scores.length ? (
              <div className="dt-wrap">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Dimension</th>
                      <th>Weight</th>
                      <th>Score (0–4)</th>
                      <th>Weighted</th>
                      <th>Evidence rationale</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trace.scores.map((s) => (
                      <tr key={s.dimension_code}>
                        <td><b>{s.dimension_name}</b></td>
                        <td>{s.weight_snapshot}%</td>
                        <td>{s.behavioral_score}/4 · {BEHAVIORAL_LABELS[s.behavioral_score as BehavioralScore] ?? ''}</td>
                        <td>{s.weighted_points}</td>
                        <td className="muted">{s.rationale}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
            {trace.evidence.length ? (
              <div className="stack" style={{ ['--gap' as string]: '6px' }}>
                <p className="small strong">Structured evidence trail ({trace.evidence.length})</p>
                {trace.evidence.map((ev) => (
                  <div key={ev.id} className="hiq-review-item">
                    <div className="row spread">
                      <b>{EVIDENCE_KIND_META[ev.kind]?.label ?? ev.kind}</b>
                      <span className="tiny muted">{ev.created_at.slice(0, 10)}</span>
                    </div>
                    <p className="hiq-review-a">{ev.content}</p>
                    {ev.artifact_url ? (
                      <a className="link tiny" href={ev.artifact_url} target="_blank" rel="noopener noreferrer nofollow ugc">
                        {ev.artifact_url}
                      </a>
                    ) : null}
                  </div>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {automated.length ? (
          <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
            <h2 className="h3">Automated checks on submission</h2>
            <p className="tiny muted">A flag opens a signal for a moderator. A signal is a reason to look, not proof of anything.</p>
            <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
              {automated.map((e) => {
                const flagged = e.detail.startsWith('signal');
                return (
                  <li key={e.id}>
                    <span className={flagged ? 'pill pill-warn' : 'pill pill-ok'}>{flagged ? 'Signal' : 'Pass'}</span> {e.detail.replace(/^(signal|pass): /, '')}
                  </li>
                );
              })}
            </ul>
            {r.signals.length ? (
              <div className="small stack" style={{ ['--gap' as string]: '4px' }}>
                {r.signals.map((g) => (
                  <p key={g.id}>
                    <b>{g.kind.replace(/_/g, ' ')}:</b> {g.status === 'open' ? 'waiting for a moderator' : g.status === 'dismissed' ? 'dismissed' : 'confirmed'}
                    {g.review_note ? ` (${g.review_note})` : ''}
                  </p>
                ))}
              </div>
            ) : null}
          </section>
        ) : null}

        {r.take ? (
          <section className="card stack" style={{ ['--gap' as string]: '8px' }}>
            <h2 className="h3">What was submitted</h2>
            <p className="small">
              <b>AI use declared:</b> {AI_USE[r.take.ai_use]}
            </p>
            {r.take.ai_use === 'collab' && r.take.ai_note ? <p className="small pre">{r.take.ai_note}</p> : null}
            <p className="small">
              <b>Evidence:</b>{' '}
              {r.take.evidence_url ? (
                <a className="link" href={r.take.evidence_url} target="_blank" rel="noopener noreferrer nofollow ugc">
                  {r.take.evidence_url}
                </a>
              ) : (
                'No link supplied'
              )}
            </p>
            <p className="small">
              <b>Revisions requested:</b> {r.revisions}
            </p>
            {r.followup ? (
              <div className="small stack" style={{ ['--gap' as string]: '4px' }}>
                <p>
                  <b>Follow-up ({r.followup.source === 'creator' ? 'from the client' : 'automatic'}):</b> {r.followup.question}
                </p>
                <p className="pre">{r.followup.answer ? `“${r.followup.answer}”` : 'Not answered yet.'}</p>
              </div>
            ) : null}
          </section>
        ) : null}

        <section className="card stack" style={{ ['--gap' as string]: '8px' }}>
          <h2 className="h3">Decision and review quality</h2>
          {seat.decided_at ? (
            <p className="small">
              <b>{seat.status === 'approved' ? 'Approved' : seat.status === 'rejected' ? 'Rejected' : seat.status === 'revision' ? 'Revision requested' : 'Decision'}</b> on {shortDate(seat.decided_at)}
              {seat.decision_reason ? `: ${seat.decision_reason}` : ''}
            </p>
          ) : (
            <p className="small muted">No decision yet.</p>
          )}
          {r.dispute ? <p className="small">Appeal: {r.dispute.status === 'open' ? 'with an administrator' : r.dispute.status}{r.dispute.resolution_note ? `. ${r.dispute.resolution_note}` : ''}</p> : null}
          {quality ? (
            <p className="small">
              <b>Client’s rubric:</b> relevance {quality.q_relevance ?? '–'}/5 · specific {quality.q_specific ?? '–'}/5 · actionable {quality.q_actionable ?? '–'}/5 · evidence {quality.q_evidence ?? '–'}/5
            </p>
          ) : (
            <p className="tiny muted">No quality rubric recorded. Quality is rated separately from contribution, and never on whether the client agreed.</p>
          )}
        </section>

        <section className="card stack" style={{ ['--gap' as string]: '6px' }}>
          <h2 className="h3">Payment</h2>
          <p className="small">
            <span className="pill">{r.payment.label}</span> {r.payment.detail}
          </p>
        </section>

        <section className="card">
          <h2 className="h3" style={{ marginBottom: 10 }}>
            Timeline
          </h2>
          {timeline.length ? (
            <ol className="small" style={{ margin: 0, paddingLeft: 18 }}>
              {timeline.map((e) => (
                <li key={e.id} style={{ marginBottom: 6 }}>
                  <b>{EVENT_LABELS[e.kind] ?? e.kind}</b> <span className="muted">{when(e.created_at)}</span>
                  {e.detail ? <span className="muted"> · {e.detail}</span> : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="small muted">Nothing has happened on this seat yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
