import Link from 'next/link';
import { getDb } from '@/lib/db.ts';
import { getTraceAdminAnalytics, listFrameworks, listQuestionBank } from '@/lib/trace/store.ts';
import { QIS_TIER_LABELS, type QisTier } from '@/lib/trace/scoring.ts';
import {
  addCompetencyAction,
  addQuestionAction,
  createFrameworkAction,
  overrideAnswerEvalAction,
  submitTraceReviewAction,
  toggleQuestionAction,
  updateFrameworkWeightsAction,
} from '@/app/actions/trace.ts';

export const dynamic = 'force-dynamic';

type Tab = 'analytics' | 'frameworks' | 'questions' | 'reviews';

export default async function AdminTracePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; cat?: string }>;
}) {
  const sp = await searchParams;
  const tab: Tab =
    sp.tab === 'frameworks' || sp.tab === 'questions' || sp.tab === 'reviews' ? sp.tab : 'analytics';
  const db = await getDb();
  const [analytics, frameworks, questions] = await Promise.all([
    getTraceAdminAnalytics(db),
    listFrameworks(db),
    listQuestionBank(db, { category: sp.cat || undefined, limit: 120 }),
  ]);

  const tabLink = (t: Tab, label: string) => (
    <Link key={t} href={`/admin/trace?tab=${t}`} className={`btn btn-sm${tab === t ? ' btn-ink' : ''}`}>
      {label}
    </Link>
  );

  return (
    <div className="stack" style={{ ['--gap' as string]: '20px' }}>
      <header className="row spread row-wrap" style={{ ['--gap' as string]: '12px' }}>
        <div>
          <h1 className="h2">TRACE &amp; Human Insight Questions</h1>
          <p className="muted small">
            Manage profession assessment frameworks, scoring weights, question banks, human reviewer calibration, and audit logs.
          </p>
        </div>
        <div className="tr-tabs" style={{ margin: 0 }}>
          {tabLink('analytics', 'Analytics')}
          {tabLink('frameworks', `Frameworks (${frameworks.length})`)}
          {tabLink('questions', `Question bank (${questions.length})`)}
          {tabLink('reviews', 'Assessments & Review')}
        </div>
      </header>

      {tab === 'analytics' ? (
        <div className="stack" style={{ ['--gap' as string]: '20px' }}>
          <div className="tr-metrics">
            <div className="tr-metric">
              <span>Average Proposal AHIS</span>
              <b>{analytics.ahisStats.avgAhis != null ? `${analytics.ahisStats.avgAhis}/100` : '—'}</b>
              <small>
                {analytics.ahisStats.totalAnswers} answers evaluated · {analytics.ahisStats.genericCount} flagged generic
              </small>
            </div>
            <div className="tr-metric">
              <span>Assessment Completion</span>
              <b>{analytics.completion.ratePct}%</b>
              <small>
                {analytics.completion.completed} of {analytics.completion.total} scored · {analytics.completion.flagged} flagged
              </small>
            </div>
            <div className="tr-metric">
              <span>AI vs Human Agreement</span>
              <b>
                {analytics.reviewerAgreement.agreementRatePct != null
                  ? `${analytics.reviewerAgreement.agreementRatePct}%`
                  : '—'}
              </b>
              <small>
                {analytics.reviewerAgreement.reviews} human reviews · avg delta{' '}
                {analytics.reviewerAgreement.avgAbsDelta != null ? `±${analytics.reviewerAgreement.avgAbsDelta} pts` : 'n/a'}
              </small>
            </div>
          </div>

          <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
            <div className="row spread row-wrap">
              <h2 className="h3">Average HCI by Profession</h2>
              <span className="tiny muted">
                Client satisfaction correlation: avg HCI {analytics.clientSatisfaction.avg_hci || '—'} · avg client rating{' '}
                {analytics.clientSatisfaction.avg_rating || '—'}/5 ({analytics.clientSatisfaction.paired} paired seats)
              </span>
            </div>
            <div className="dt-wrap">
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Profession</th>
                    <th>Avg HCI</th>
                    <th>Verified</th>
                    <th>Total assessments</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.avgHciByProfession.map((row) => (
                    <tr key={row.profession}>
                      <td><b>{row.profession}</b></td>
                      <td>
                        {Number(row.total_count) > 0 ? `${row.avg_hci}/100` : '—'}
                        {Number(row.total_count) > 0 ? (
                          <div className="tr-bar">
                            <i style={{ width: `${Math.min(100, Number(row.avg_hci))}%` }} />
                          </div>
                        ) : null}
                      </td>
                      <td>{row.verified_count}</td>
                      <td>{row.total_count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="hiq-grid-2">
            <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <h2 className="h3">Question Intelligence (QIS) Distribution</h2>
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Tier</th>
                    <th>Questions</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.qisDistribution.map((d) => (
                    <tr key={d.qis_tier}>
                      <td>{QIS_TIER_LABELS[d.qis_tier as QisTier] ?? d.qis_tier}</td>
                      <td><b>{d.n}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <h2 className="h3">Anomalies &amp; Flagged Assessments</h2>
              {analytics.anomalies.length === 0 ? (
                <p className="small muted">No flagged assessments or confidence anomalies right now.</p>
              ) : (
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Assessment</th>
                      <th>Score</th>
                      <th>Status / Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.anomalies.map((a) => (
                      <tr key={a.id}>
                        <td><code>{a.id.slice(0, 8)}</code></td>
                        <td>{a.score}/100</td>
                        <td>
                          <b>{a.status}</b> {a.reason ? `· ${a.reason}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
            <h2 className="h3">Top Effective Human Insight Questions</h2>
            <div className="dt-wrap">
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Question</th>
                    <th>QIS</th>
                    <th>Asked</th>
                    <th>Avg AHIS</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.effectiveQuestions.map((q) => (
                    <tr key={q.id}>
                      <td>{q.category}</td>
                      <td>{q.question_text}</td>
                      <td><b>{q.qis_score}</b></td>
                      <td>{q.times_asked}</td>
                      <td>{q.effectiveness_score != null ? `${q.effectiveness_score}/100` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {tab === 'frameworks' ? (
        <div className="stack" style={{ ['--gap' as string]: '20px' }}>
          <section className="card stack" style={{ ['--gap' as string]: '12px' }}>
            <h2 className="h3">Add New Profession Framework</h2>
            <p className="tiny muted">
              Add a new profession without code changes. Initializes all 5 weighted TRACE dimensions (25/25/20/15/15).
            </p>
            <form action={createFrameworkAction} className="stack" style={{ ['--gap' as string]: '10px' }}>
              <div className="hiq-grid-2">
                <label className="ap-field">
                  <span className="label small">Profession name</span>
                  <input className="input" name="profession" required maxLength={80} placeholder="e.g. Data Engineering" />
                </label>
                <label className="ap-field">
                  <span className="label small">Assessment focus</span>
                  <input className="input" name="description" maxLength={300} placeholder="What human judgment matters most in this field?" />
                </label>
              </div>
              <div>
                <button type="submit" className="btn btn-ink btn-sm">
                  Create profession framework
                </button>
              </div>
            </form>
          </section>

          {frameworks.map((fw) => (
            <details key={fw.id} className="card" open={fw.origin === 'admin'}>
              <summary className="row spread" style={{ cursor: 'pointer', listStyle: 'none' }}>
                <div>
                  <b>{fw.profession}</b>{' '}
                  <span className="tiny muted">
                    · {fw.rubric_version} · {fw.competencies.length} competencies
                  </span>
                </div>
                <span className="hiq-tag">
                  {fw.dimensions.map((d) => `${d.weight}%`).join(' / ')}
                </span>
              </summary>

              <div className="stack" style={{ ['--gap' as string]: '14px', marginTop: 14 }}>
                <p className="small muted">{fw.description}</p>

                <form action={updateFrameworkWeightsAction} className="stack" style={{ ['--gap' as string]: '10px', borderTop: '1px solid var(--line)', paddingTop: 12 }}>
                  <input type="hidden" name="frameworkId" value={fw.id} />
                  <p className="small strong">
                    Scoring weights (must total 100% — historical assessment scores remain immutable)
                  </p>
                  <div className="hiq-grid-2">
                    {fw.dimensions.map((d) => (
                      <label key={d.id} className="ap-field">
                        <span className="tiny muted">{d.name} (%)</span>
                        <input
                          className="input"
                          type="number"
                          min={0}
                          max={100}
                          name={d.code}
                          defaultValue={d.weight}
                          required
                        />
                      </label>
                    ))}
                    <label className="ap-field">
                      <span className="tiny muted">Audit reason</span>
                      <input className="input" name="reason" placeholder="Why are these weights changing?" />
                    </label>
                  </div>
                  <div>
                    <button type="submit" className="btn btn-sm">
                      Save weights
                    </button>
                  </div>
                </form>

                <div className="stack" style={{ ['--gap' as string]: '8px', borderTop: '1px solid var(--line)', paddingTop: 12 }}>
                  <p className="small strong">Profession competencies ({fw.competencies.length})</p>
                  {fw.competencies.map((c) => (
                    <div key={c.id} className="hiq-review-item">
                      <b>{c.name}</b>
                      <p className="tiny muted" style={{ margin: 0 }}>{c.description}</p>
                      {c.behavioral_indicators.length ? (
                        <span className="tiny">Indicators: {c.behavioral_indicators.join(' · ')}</span>
                      ) : null}
                    </div>
                  ))}
                  <form action={addCompetencyAction} className="stack" style={{ ['--gap' as string]: '8px', marginTop: 6 }}>
                    <input type="hidden" name="frameworkId" value={fw.id} />
                    <div className="hiq-grid-2">
                      <input className="input" name="name" required placeholder="New competency name" />
                      <input className="input" name="description" placeholder="Short competency description" />
                    </div>
                    <div className="hiq-grid-2">
                      <textarea className="textarea" rows={2} name="assessmentQuestions" placeholder="Assessment questions (one per line)" />
                      <textarea className="textarea" rows={2} name="behavioralIndicators" placeholder="Behavioral indicators (one per line)" />
                    </div>
                    <div>
                      <button type="submit" className="btn btn-sm">
                        Add competency
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </details>
          ))}
        </div>
      ) : null}

      {tab === 'questions' ? (
        <div className="stack" style={{ ['--gap' as string]: '20px' }}>
          <section className="card stack" style={{ ['--gap' as string]: '12px' }}>
            <h2 className="h3">Add Human Insight Question (Auto-scored with QIS)</h2>
            <form action={addQuestionAction} className="stack" style={{ ['--gap' as string]: '10px' }}>
              <div className="hiq-grid-2">
                <label className="ap-field">
                  <span className="label small">Profession / Category</span>
                  <select className="input" name="category" defaultValue={frameworks[0]?.profession ?? 'UI/UX Design'}>
                    {frameworks.map((f) => (
                      <option key={f.id} value={f.profession}>
                        {f.profession}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ap-field">
                  <span className="label small">Skill focus</span>
                  <input className="input" name="skill" required placeholder="e.g. UX Discovery, Systems Trade-offs" />
                </label>
              </div>
              <label className="ap-field">
                <span className="label small">Question text</span>
                <textarea
                  className="textarea"
                  name="questionText"
                  rows={2}
                  required
                  placeholder="Ask a contextual question that probes assumptions, trade-offs, empathy, or practical judgment…"
                />
              </label>
              <div className="hiq-grid-2">
                <label className="ap-field">
                  <span className="label small">Strong answer example</span>
                  <textarea className="textarea" name="strongExample" rows={2} placeholder="What does genuine human reasoning look like?" />
                </label>
                <label className="ap-field">
                  <span className="label small">Weak answer example</span>
                  <textarea className="textarea" name="weakExample" rows={2} placeholder="What does generic cover-letter fluff look like?" />
                </label>
              </div>
              <div className="hiq-grid-2">
                <label className="ap-field">
                  <span className="label small">Difficulty</span>
                  <select className="input" name="difficulty" defaultValue="medium">
                    <option value="foundational">Foundational</option>
                    <option value="medium">Medium</option>
                    <option value="advanced">Advanced</option>
                  </select>
                </label>
                <label className="ap-field">
                  <span className="label small">Contextual relevance</span>
                  <input className="input" name="contextualRelevance" placeholder="Why this question separates real expertise" />
                </label>
              </div>
              <div>
                <button type="submit" className="btn btn-ink btn-sm">
                  Add &amp; score question
                </button>
              </div>
            </form>
          </section>

          <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
            <div className="row spread row-wrap">
              <h2 className="h3">Reusable Question Bank</h2>
              <div className="row row-wrap" style={{ ['--gap' as string]: '6px' }}>
                <Link href="/admin/trace?tab=questions" className={`btn btn-sm${!sp.cat ? ' btn-ink' : ''}`}>
                  All
                </Link>
                {frameworks.slice(0, 9).map((f) => (
                  <Link
                    key={f.id}
                    href={`/admin/trace?tab=questions&cat=${encodeURIComponent(f.profession)}`}
                    className={`btn btn-sm${sp.cat === f.profession ? ' btn-ink' : ''}`}
                  >
                    {f.profession}
                  </Link>
                ))}
              </div>
            </div>
            <div className="dt-wrap">
              <table className="tr-table">
                <thead>
                  <tr>
                    <th>Category / Skill</th>
                    <th>Question</th>
                    <th>QIS</th>
                    <th>Usage</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q) => (
                    <tr key={q.id}>
                      <td>
                        <b>{q.category}</b>
                        <div className="tiny muted">{q.skill} · {q.difficulty}</div>
                      </td>
                      <td>
                        <div>{q.question_text}</div>
                        {q.strong_example ? (
                          <div className="tiny muted" style={{ marginTop: 4 }}>
                            Strong: {q.strong_example.slice(0, 120)}
                          </div>
                        ) : null}
                      </td>
                      <td>
                        <b>{q.qis_score}</b>
                        <div className="tiny muted">{QIS_TIER_LABELS[q.qis_tier] ?? q.qis_tier}</div>
                      </td>
                      <td>
                        {q.times_asked}×
                        {q.effectiveness_score != null ? <div className="tiny muted">Avg {q.effectiveness_score}</div> : null}
                      </td>
                      <td>
                        <form action={toggleQuestionAction}>
                          <input type="hidden" name="questionId" value={q.id} />
                          <input type="hidden" name="active" value={q.active ? '0' : '1'} />
                          <button type="submit" className="btn btn-sm">
                            {q.active ? 'Active' : 'Inactive'}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : null}

      {tab === 'reviews' ? (
        <div className="stack" style={{ ['--gap' as string]: '20px' }}>
          <section className="card stack" style={{ ['--gap' as string]: '12px' }}>
            <h2 className="h3">TRACE Project Assessments &amp; Human Reviewer Calibration</h2>
            {analytics.recentAssessments.length === 0 ? (
              <p className="small muted">No TRACE project assessments recorded yet.</p>
            ) : (
              analytics.recentAssessments.map((a) => (
                <details key={a.id} className="hiq-review-item">
                  <summary className="row spread row-wrap" style={{ cursor: 'pointer', listStyle: 'none' }}>
                    <span>
                      <b>{a.product_title}</b> · {a.seat_role} · @{a.user_handle} ({a.profession})
                    </span>
                    <span className="row" style={{ ['--gap' as string]: '8px' }}>
                      <span className="hiq-tag">Prelim HCI: {a.original_hci ?? '—'}</span>
                      <span className="hiq-tag">Final HCI: {a.final_hci ?? '—'}</span>
                      <span className="hiq-tag">Conf: {a.evidence_confidence}% ({a.evidence_count} items)</span>
                      <span className="hiq-tag">{a.status}</span>
                    </span>
                  </summary>
                  <form action={submitTraceReviewAction} className="stack" style={{ ['--gap' as string]: '10px', marginTop: 12 }}>
                    <input type="hidden" name="assessmentId" value={a.id} />
                    <div className="hiq-grid-2">
                      <label className="ap-field">
                        <span className="tiny muted">Independent thinking (0–4)</span>
                        <input className="input" type="number" min={0} max={4} name="independent_thinking" defaultValue={3} required />
                      </label>
                      <label className="ap-field">
                        <span className="tiny muted">Problem solving (0–4)</span>
                        <input className="input" type="number" min={0} max={4} name="problem_solving" defaultValue={3} required />
                      </label>
                      <label className="ap-field">
                        <span className="tiny muted">Professional craftsmanship (0–4)</span>
                        <input className="input" type="number" min={0} max={4} name="professional_craftsmanship" defaultValue={3} required />
                      </label>
                      <label className="ap-field">
                        <span className="tiny muted">Creative contribution (0–4)</span>
                        <input className="input" type="number" min={0} max={4} name="creative_contribution" defaultValue={3} required />
                      </label>
                      <label className="ap-field">
                        <span className="tiny muted">Accountability (0–4)</span>
                        <input className="input" type="number" min={0} max={4} name="accountability" defaultValue={3} required />
                      </label>
                      <label className="ap-field">
                        <span className="tiny muted">Human Skill Score (0–100, optional)</span>
                        <input className="input" type="number" min={0} max={100} name="humanSkillScore" defaultValue={a.human_skill_score ?? ''} />
                      </label>
                    </div>
                    <div className="hiq-grid-2">
                      <label className="ap-field">
                        <span className="tiny muted">Decision</span>
                        <select className="input" name="decision" defaultValue="confirmed">
                          <option value="confirmed">Confirm &amp; verify</option>
                          <option value="adjusted">Adjust &amp; verify</option>
                          <option value="reassessed">Reassess (dispute)</option>
                          <option value="flagged">Flag suspicious</option>
                        </select>
                      </label>
                      <label className="ap-field">
                        <span className="tiny muted">Reviewer notes (logged in audit trail)</span>
                        <input className="input" name="notes" required placeholder="Evidence-backed justification for decision…" />
                      </label>
                    </div>
                    <div>
                      <button type="submit" className="btn btn-ink btn-sm">
                        Submit human review
                      </button>
                    </div>
                  </form>
                </details>
              ))
            )}
          </section>

          <section className="card stack" style={{ ['--gap' as string]: '12px' }}>
            <h2 className="h3">Proposal AHIS Evaluations &amp; Overrides</h2>
            {analytics.recentAnswerEvals.length === 0 ? (
              <p className="small muted">No HIQ proposal answers evaluated yet.</p>
            ) : (
              analytics.recentAnswerEvals.map((ae) => (
                <div key={ae.id} className="hiq-review-item">
                  <div className="row spread row-wrap">
                    <span>
                      <b>@{ae.user_handle}</b> · {ae.question_text.slice(0, 90)}
                    </span>
                    <span className="tiny muted">
                      Orig AHIS {ae.original_ahis} · Final {ae.final_ahis} · {ae.status} ({ae.model_version})
                    </span>
                  </div>
                  <p className="hiq-review-a">{ae.answer_text}</p>
                  <form action={overrideAnswerEvalAction} className="row row-wrap" style={{ ['--gap' as string]: '8px' }}>
                    <input type="hidden" name="evaluationId" value={ae.id} />
                    <input className="input" style={{ width: 96 }} type="number" min={0} max={100} name="finalAhis" defaultValue={ae.final_ahis} />
                    <select className="input" style={{ width: 140 }} name="decision" defaultValue="confirmed">
                      <option value="confirmed">Confirm</option>
                      <option value="adjusted">Override</option>
                      <option value="flagged">Flag</option>
                      <option value="reassessed">Reassess</option>
                    </select>
                    <input className="input grow" name="notes" placeholder="Calibration note…" />
                    <button type="submit" className="btn btn-sm">
                      Save
                    </button>
                  </form>
                </div>
              ))
            )}
          </section>

          <section className="card stack" style={{ ['--gap' as string]: '10px' }}>
            <h2 className="h3">Immutable Assessment Audit Log</h2>
            {analytics.auditLogs.length === 0 ? (
              <p className="small muted">No audit entries recorded yet.</p>
            ) : (
              <div className="dt-wrap">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Action</th>
                      <th>Entity</th>
                      <th>Actor</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.auditLogs.map((l) => (
                      <tr key={l.id}>
                        <td className="tiny muted">{l.created_at.slice(0, 16).replace('T', ' ')}</td>
                        <td><b>{l.action}</b></td>
                        <td className="tiny">{l.entity_kind} <code>{l.entity_id.slice(0, 8)}</code></td>
                        <td className="tiny">{l.actor_handle ? `@${l.actor_handle}` : 'system'}</td>
                        <td className="tiny muted">{l.reason || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
