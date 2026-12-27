'use client';
// Structured Human Insight Questions (HIQ) proposal flow:
// 1. Role selection
// 2. Short personal introduction
// 3. Project-specific Human Insight Questions (with contextual adaptive follow-ups, max 2 per question)
// 4. Proposed approach
// 5. Estimated budget & delivery time
// 6. Portfolio link, optional attachment & additional comments

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { applyAction } from '@/app/actions/apply.ts';
import { ATTACHMENT_LABEL, ATTACHMENT_MAX_BYTES, ATTACHMENT_TYPES } from '@/lib/requestLimits.ts';
import { IBolt } from './Icons.tsx';

export type HiqQuestionClient = {
  id: string;
  questionText: string;
  skill: string;
  qisScore: number;
  qisTierLabel: string;
  contextualRelevance: string;
};

export type SeatHiqPack = {
  profession: string;
  complexityTier: string;
  questions: HiqQuestionClient[];
};

type Seat = { id: string; name: string; pay: string; defaultBudgetDollars?: number };

type FollowupState = {
  attemptNumber: 1 | 2;
  triggerReason: string;
  followupQuestion: string;
  answerText: string;
};

const mb = (b: number) => `${(b / 1024 / 1024).toFixed(b < 1024 * 1024 ? 2 : 1)} MB`;

export function ApplyForm({
  seats,
  initialSeat,
  hiqBySeat,
  connects,
  needsApproval,
}: {
  seats: Seat[];
  initialSeat: string;
  hiqBySeat: Record<string, SeatHiqPack>;
  connects: { left: number; total: number; resets: string };
  needsApproval: boolean;
}) {
  const router = useRouter();
  const [seatId, setSeatId] = useState(initialSeat);
  const currentSeat = seats.find((s) => s.id === seatId) ?? seats[0];
  const activePack = hiqBySeat[seatId] ?? { profession: 'Project', complexityTier: 'standard', questions: [] };

  const [intro, setIntro] = useState('');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [followups, setFollowups] = useState<Record<string, FollowupState[]>>({});
  const [guidance, setGuidance] = useState<Record<string, string>>({});
  const [checkingQ, setCheckingQ] = useState<string | null>(null);
  const [proposedApproach, setProposedApproach] = useState('');
  const [budgetDollars, setBudgetDollars] = useState(String(currentSeat?.defaultBudgetDollars ?? ''));
  const [deliveryDays, setDeliveryDays] = useState('5');
  const [additionalComments, setAdditionalComments] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [terms, setTerms] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [fix, setFix] = useState<string | null>(null);
  const [done, setDone] = useState<{ kind: string; href: string } | null>(null);

  const questions = activePack.questions;
  const allQuestionsAnswered =
    questions.length > 0 && questions.every((q) => (answers[q.id] ?? '').trim().length >= 15);
  const introOk = intro.trim().length >= 10;
  const approachOk = proposedApproach.trim().length >= 15;
  const noConnects = connects.left < 1;
  const ready = allQuestionsAnswered && introOk && approachOk && !noConnects && (needsApproval || terms);

  const switchSeat = (nextId: string) => {
    setSeatId(nextId);
    const s = seats.find((x) => x.id === nextId);
    if (s?.defaultBudgetDollars != null) setBudgetDollars(String(s.defaultBudgetDollars));
  };

  const pick = (f: File | null) => {
    setErr('');
    if (!f) return setFile(null);
    if (!(ATTACHMENT_TYPES as readonly string[]).includes(f.type)) {
      return setErr(`That file type is not accepted. Use ${ATTACHMENT_LABEL}.`);
    }
    if (f.size > ATTACHMENT_MAX_BYTES) {
      return setErr(`That file is ${mb(f.size)}. The limit is ${mb(ATTACHMENT_MAX_BYTES)}.`);
    }
    setFile(f);
  };

  const checkAnswerDepth = async (q: HiqQuestionClient) => {
    const ans = (answers[q.id] ?? '').trim();
    if (ans.length < 10) {
      setGuidance((g) => ({ ...g, [q.id]: 'Write a brief response first before checking depth.' }));
      return;
    }
    const existingFu = followups[q.id] ?? [];
    const nextAttempt = (existingFu.length + 1) as number;
    if (nextAttempt > 2) {
      setGuidance((g) => ({ ...g, [q.id]: 'Maximum of 2 follow-up checks reached for this question.' }));
      return;
    }
    setCheckingQ(q.id);
    setErr('');
    try {
      const res = await fetch('/api/trace/proposals/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seatId,
          questionId: q.id,
          answerText: ans,
          attemptNumber: nextAttempt,
          priorFollowupAnswers: existingFu.map((f) => f.answerText).filter(Boolean),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        shouldFollowup?: boolean;
        triggerReason?: string;
        followupQuestion?: string;
        guidance?: string;
        error?: string;
      };
      if (!res.ok) {
        setGuidance((g) => ({ ...g, [q.id]: data.error || 'Could not check answer right now.' }));
        return;
      }
      if (data.shouldFollowup && data.followupQuestion) {
        setFollowups((prev) => ({
          ...prev,
          [q.id]: [
            ...(prev[q.id] ?? []),
            {
              attemptNumber: nextAttempt as 1 | 2,
              triggerReason: data.triggerReason || 'Clarifying project-specific reasoning.',
              followupQuestion: data.followupQuestion!,
              answerText: '',
            },
          ],
        }));
      }
      if (data.guidance) {
        setGuidance((g) => ({ ...g, [q.id]: data.guidance! }));
      }
    } catch {
      setGuidance((g) => ({ ...g, [q.id]: 'Check unavailable right now — you can still submit.' }));
    } finally {
      setCheckingQ(null);
    }
  };

  const send = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setErr('');
    setFix(null);
    try {
      let uploadId: string | null = null;
      if (file) {
        const fd = new FormData();
        fd.append('file', file, file.name);
        const res = await fetch('/api/uploads?purpose=proposal', { method: 'POST', body: fd });
        const j = (await res.json().catch(() => ({}))) as { id?: string; error?: string };
        if (!res.ok || !j.id) throw new Error(j.error ?? 'The file could not be uploaded.');
        uploadId = j.id;
      }

      const parsedBudget = Number(budgetDollars);
      const parsedDays = Number(deliveryDays);

      const r = await applyAction({
        seatId,
        text: `${intro.trim()}\n\n${proposedApproach.trim()}`,
        link: link.trim() || undefined,
        uploadId,
        terms,
        hiq: {
          intro: intro.trim(),
          proposedApproach: proposedApproach.trim(),
          estimatedBudgetCents: Number.isFinite(parsedBudget) && parsedBudget > 0 ? Math.round(parsedBudget * 100) : null,
          deliveryDays: Number.isFinite(parsedDays) && parsedDays > 0 ? Math.round(parsedDays) : null,
          additionalComments: additionalComments.trim(),
          answers: questions.map((q) => ({
            questionId: q.id,
            answerText: (answers[q.id] ?? '').trim(),
            followups: (followups[q.id] ?? []).map((f) => ({
              attemptNumber: f.attemptNumber,
              triggerReason: f.triggerReason,
              followupQuestion: f.followupQuestion,
              answerText: f.answerText.trim(),
            })),
          })),
        },
      });
      if (!r.ok) {
        setErr(r.error);
        if (r.href) setFix(r.href);
        return;
      }
      setDone(r);
      if (r.kind === 'seated') router.push(r.href);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send.');
    } finally {
      setBusy(false);
    }
  };

  if (done?.kind === 'pending') {
    return (
      <div className="ap-done">
        <b>Proposal sent.</b>
        <p>Your answers to the project questions are now with the client. You will hear back in Messages.</p>
        <a className="btn btn-ink" href={done.href}>
          Back to the project
        </a>
      </div>
    );
  }

  return (
    <section className="ap-form" aria-label="Structured proposal">
      <div className="row spread" style={{ flexWrap: 'wrap', gap: 8 }}>
        <h2 className="ap-h" style={{ margin: 0 }}>
          Human Insight Proposal
        </h2>
        <span className="hiq-tag">
          {activePack.profession} · {activePack.complexityTier} assessment
        </span>
      </div>
      <p className="muted small" style={{ marginTop: 4 }}>
        Skip generic cover letters. Concise, direct thinking beats polished fluff — substance is what counts.
      </p>

      {/* 1. Role */}
      <div className="ap-field">
        <span className="hiq-step-title">1 · Role</span>
        <div className="ap-seats" role="radiogroup">
          {seats.map((s) => (
            <label key={s.id} className={`ap-seat${s.id === seatId ? ' on' : ''}`}>
              <input type="radio" name="seat" value={s.id} checked={s.id === seatId} onChange={() => switchSeat(s.id)} />
              <b>{s.name}</b>
              <span>{s.pay}</span>
            </label>
          ))}
        </div>
      </div>

      {/* 2. Short personal introduction */}
      <label className="ap-field">
        <span className="hiq-step-title">2 · Short personal introduction</span>
        <textarea
          className="textarea"
          rows={2}
          maxLength={500}
          value={intro}
          onChange={(e) => setIntro(e.target.value)}
          placeholder="Two or three plain sentences on your background relevant to this role. No emails or outside chat links."
        />
      </label>

      {/* 3. Project-specific Human Insight Questions */}
      <div className="hiq-section">
        <div>
          <span className="hiq-step-title">3 · Project-specific Human Insight Questions ({questions.length})</span>
          <p className="tiny muted" style={{ margin: 0 }}>
            Answer directly in your own words. If an answer is broad, click “Check depth” for an adaptive follow-up.
          </p>
        </div>

        {questions.map((q, idx) => {
          const val = answers[q.id] ?? '';
          const qFollowups = followups[q.id] ?? [];
          const qGuide = guidance[q.id];
          return (
            <div key={q.id} className="hiq-qcard">
              <div className="hiq-qhead">
                <p className="hiq-qtext">
                  {idx + 1}. {q.questionText}
                </p>
              </div>
              <div className="hiq-qmeta">
                <span className="hiq-tag">{q.skill}</span>
                <span>Question quality: {q.qisTierLabel} (QIS {q.qisScore})</span>
              </div>
              <textarea
                className="textarea"
                rows={4}
                maxLength={2200}
                value={val}
                onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Explain your reasoning, trade-offs, or first diagnostic step for this specific project…"
              />

              {qFollowups.map((fu) => (
                <div key={fu.attemptNumber} className="hiq-followup">
                  <p className="hiq-followup-why">
                    Follow-up {fu.attemptNumber}/2 · {fu.triggerReason}
                  </p>
                  <p className="hiq-followup-q">{fu.followupQuestion}</p>
                  <textarea
                    className="textarea"
                    rows={3}
                    maxLength={1400}
                    value={fu.answerText}
                    onChange={(e) =>
                      setFollowups((prev) => ({
                        ...prev,
                        [q.id]: (prev[q.id] ?? []).map((item) =>
                          item.attemptNumber === fu.attemptNumber ? { ...item, answerText: e.target.value } : item,
                        ),
                      }))
                    }
                    placeholder="Add concrete detail or a specific trade-off…"
                  />
                </div>
              ))}

              <div className="row spread" style={{ flexWrap: 'wrap', gap: 8 }}>
                <span className="tiny muted">
                  {val.trim().length < 15 ? 'At least 15 characters · ' : ''}
                  {val.trim().length} chars
                </span>
                {qFollowups.length < 2 ? (
                  <button
                    type="button"
                    className="btn btn-sm"
                    disabled={checkingQ === q.id || val.trim().length < 10}
                    onClick={() => checkAnswerDepth(q)}
                  >
                    {checkingQ === q.id ? 'Checking…' : qFollowups.length ? 'Check follow-up' : 'Check depth'}
                  </button>
                ) : (
                  <span className="tiny muted">Follow-up limit reached (2/2)</span>
                )}
              </div>

              {qGuide ? <div className="hiq-feedback">{qGuide}</div> : null}
            </div>
          );
        })}
      </div>

      {/* 4. Proposed approach */}
      <label className="ap-field">
        <span className="hiq-step-title">4 · Proposed approach</span>
        <textarea
          className="textarea"
          rows={4}
          maxLength={1400}
          value={proposedApproach}
          onChange={(e) => setProposedApproach(e.target.value)}
          placeholder="Outline your milestones, what you will validate first, and how you will communicate progress."
        />
      </label>

      {/* 5. Estimated budget and delivery time */}
      <div className="hiq-grid-2">
        <label className="ap-field">
          <span className="hiq-step-title">5 · Estimated budget (USD)</span>
          <input
            className="input"
            type="number"
            min={10}
            max={500000}
            value={budgetDollars}
            onChange={(e) => setBudgetDollars(e.target.value)}
            placeholder="e.g. 500"
          />
        </label>
        <label className="ap-field">
          <span className="hiq-step-title">Estimated delivery (days)</span>
          <input
            className="input"
            type="number"
            min={1}
            max={180}
            value={deliveryDays}
            onChange={(e) => setDeliveryDays(e.target.value)}
            placeholder="e.g. 5"
          />
        </label>
      </div>

      {/* 6. Portfolio link, optional attachment & comments */}
      <div className="ap-two">
        <label className="ap-field">
          <span className="hiq-step-title">6 · Portfolio or relevant work link</span>
          <input
            className="input"
            value={link}
            maxLength={200}
            onChange={(e) => setLink(e.target.value.replace(/\s/g, ''))}
            placeholder="https://…"
            inputMode="url"
          />
        </label>
        <div className="ap-field">
          <span className="hiq-step-title">Attachment (optional)</span>
          {file ? (
            <span className="ap-file">
              <b>{file.name}</b>
              <i>{mb(file.size)}</i>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setFile(null)} aria-label="Remove attachment">
                ×
              </button>
            </span>
          ) : (
            <label className="ap-drop">
              <input type="file" accept={ATTACHMENT_TYPES.join(',')} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
              <span>Choose a file</span>
              <i>{ATTACHMENT_LABEL}</i>
            </label>
          )}
        </div>
      </div>

      <label className="ap-field">
        <span className="label">Additional comments (optional)</span>
        <textarea
          className="textarea"
          rows={2}
          maxLength={600}
          value={additionalComments}
          onChange={(e) => setAdditionalComments(e.target.value)}
          placeholder="Any clarifying questions for the client or constraints they should know."
        />
      </label>

      {!needsApproval ? (
        <label className="check" style={{ marginTop: 4 }}>
          <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>
            This client seats people right away. I accept the seat terms and the{' '}
            <a className="link" href="/guidelines" target="_blank">
              rules
            </a>
            , and I am ready to start.
          </span>
        </label>
      ) : null}

      {err ? (
        <p className="notice notice-bad small" role="alert">
          {err} {fix ? <a className="link" href={fix}>Fix it</a> : null}
        </p>
      ) : null}

      <div className="ap-submit">
        <button type="button" className="btn btn-ink btn-lg" disabled={!ready || busy} onClick={send}>
          {busy ? 'Evaluating & sending…' : needsApproval ? 'Submit proposal' : 'Apply and start'}
        </button>
        <span className={`ap-connects${noConnects ? ' bad' : ''}`}>
          <IBolt size={16} />
          <span>
            <b>{connects.left}</b> of {connects.total} Connects left · this uses 1
            <i>Back to {connects.total} on {connects.resets}</i>
          </span>
        </span>
      </div>
    </section>
  );
}
