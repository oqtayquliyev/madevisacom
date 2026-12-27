'use client';
import { startTransition, useActionState, type FormEvent } from 'react';
import { ActionForm, SubmitButton } from './FormKit.tsx';
import { saveTakeAction, appealAction, answerFollowupAction } from '@/app/actions/tables.ts';
import { ImagePicker } from './ImagePicker.tsx';
import { checklistItems } from '@/lib/checklist.ts';
import { AI_USE, EVIDENCE, type AiUse, type EvidenceKey, type ModeKey, type Role } from '@/lib/roles.ts';

export interface TakeDraft {
  headline: string;
  works: string;
  fixes: string;
  suggestion: string;
  score: number | null;
  basis: string;
  evidence_url: string;
  coi_declared: number;
  observations: string;
  ai_use: AiUse;
  ai_note: string;
  evidence_image_id?: string | null;
  checklist?: string;
}

export function TakeForm({ seatId, role, draft, mode, evidence, criteria = '' }: { seatId: string; role: Role; draft: TakeDraft | null; mode: ModeKey; evidence: EvidenceKey; criteria?: string }) {
  const aiChoices: AiUse[] = mode === 'human_only' ? ['none'] : mode === 'human_led' ? ['none', 'editing'] : ['collab'];
  const needsLink = evidence === 'link' || evidence === 'both';
  const items = checklistItems(criteria);
  const ticked = new Set((draft?.checklist ?? '').split(',').filter(Boolean).map(Number));
  const needsSteps = evidence === 'steps' || evidence === 'both';
  // React 19 resets a form after every form action, which would wipe the take whenever a validation error comes back.
  // So this form submits manually: the fields stay exactly as the reviewer left them.
  const [state, formAction, pending] = useActionState(saveTakeAction, {});
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => formAction(fd));
  };
  return (
    <form onSubmit={submit} className="stack" noValidate>
      <input type="hidden" name="seatId" value={seatId} />
      <details className="take-prompts">
        <summary>Before you submit: a professional check</summary>
        <ul>
          <li>What could be improved from your professional perspective?</li>
          <li>Have you found assumptions that need verification?</li>
          <li>Does this contribution meet the requirements of your role?</li>
          <li>Are there risks another team member should consider? Say so in the table chat.</li>
          <li>Is the work ready for client review? The client approves each part.</li>
        </ul>
      </details>
      {mode !== 'collab' ? (
        <label className="field">
          <span className="label">{needsSteps ? 'What you did, step by step, and what happened' : 'Your first observations'}</span>
          <textarea
            className="textarea"
            name="observations"
            maxLength={3000}
            defaultValue={draft?.observations ?? ''}
            style={{ minHeight: 130 }}
            placeholder={'What did you click first? What did you expect? What actually happened? What confused you?'}
          />
          <span className="hint">Write this before your assessment, from what you saw, in your own words. Save a draft once this is done.</span>
        </label>
      ) : (
        <input type="hidden" name="observations" value="" />
      )}
      <label className="field">
        <span className="label">Your verdict in one line</span>
        <input className="input" name="headline" maxLength={140} defaultValue={draft?.headline ?? ''} placeholder="Clear idea, but onboarding hides the best feature" />
      </label>
      <label className="field">
        <span className="label">{role.form.works}</span>
        <textarea className="textarea" name="works" maxLength={2000} defaultValue={draft?.works ?? ''} />
      </label>
      <label className="field">
        <span className="label">{role.form.fixes}</span>
        <textarea className="textarea" name="fixes" maxLength={4000} defaultValue={draft?.fixes ?? ''} style={{ minHeight: 170 }} placeholder={'1. …\n2. …\n3. …'} />
        <span className="hint">One per line. Be specific: where it happens, what you saw, why it matters.</span>
      </label>
      <label className="field">
        <span className="label">{role.form.suggestion}</span>
        <textarea className="textarea" name="suggestion" maxLength={2000} defaultValue={draft?.suggestion ?? ''} />
        <span className="hint">{role.form.suggestionHint}</span>
      </label>
      <div className="row row-wrap" style={{ ['--gap' as string]: '14px', alignItems: 'flex-start' }}>
        <label className="field" style={{ width: 150, marginTop: 0 }}>
          <span className="label">Overall score</span>
          <select className="select" name="score" defaultValue={draft?.score ?? ''}>
            <option value="">–</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n} / 10
              </option>
            ))}
          </select>
        </label>
        <label className="field grow" style={{ minWidth: 200, marginTop: 0 }}>
          <span className="label">How did you form this take?</span>
          <select className="select" name="basis" defaultValue={draft?.basis ?? 'opinion'}>
            <option value="tested">I tested it hands-on</option>
            <option value="mixed">Partly tested, partly opinion</option>
            <option value="opinion">Opinion from looking at it</option>
          </select>
        </label>
      </div>
      <label className="field">
        <span className="label">{needsLink ? 'Evidence link (required)' : 'Evidence link (optional)'}</span>
        <input className="input" name="evidenceUrl" maxLength={300} defaultValue={draft?.evidence_url ?? ''} placeholder="Loom, screenshot folder, Figma…" />
        <span className="hint">{EVIDENCE[evidence].detail} Only share what you are comfortable sharing, and nothing private.</span>
      </label>
      <ImagePicker name="evidenceImageId" purpose="evidence" label="Evidence screenshot (optional, only the client sees it)" initialId={draft?.evidence_image_id ?? null} />
      {items.length ? (
        <fieldset className="card card-mist card-tight stack" style={{ ['--gap' as string]: '8px', border: '1px solid var(--line)' }}>
          <legend className="label" style={{ padding: '0 6px' }}>Definition of done: tick each one you delivered</legend>
          {items.map((it, i) => (
            <label className="check" key={i}>
              <input type="checkbox" name="checklist" value={i} defaultChecked={ticked.has(i)} />
              <span>{it}</span>
            </label>
          ))}
          <span className="hint">You cannot submit until every box is honestly ticked. The client sees this list next to your take.</span>
        </fieldset>
      ) : null}
      <div className="card card-mist card-tight stack" style={{ ['--gap' as string]: '10px' }}>
        <label className="field" style={{ marginTop: 0 }}>
          <span className="label">How did you use AI on this take?</span>
          <select className="select" name="aiUse" defaultValue={aiChoices.includes(draft?.ai_use ?? 'none') ? (draft?.ai_use ?? aiChoices[0]) : aiChoices[0]}>
            {aiChoices.map((k) => (
              <option key={k} value={k}>
                {AI_USE[k]}
              </option>
            ))}
          </select>
          <span className="hint">Your honest answer is never held against you when it is allowed on this seat. Undisclosed AI use is.</span>
        </label>
        {mode === 'collab' ? (
          <label className="field">
            <span className="label">What did the AI do, what did you do, and how did you check the result?</span>
            <textarea className="textarea" name="aiNote" maxLength={800} defaultValue={draft?.ai_note ?? ''} style={{ minHeight: 90 }} />
          </label>
        ) : (
          <input type="hidden" name="aiNote" value="" />
        )}
      </div>
      <label className="check">
        <input type="checkbox" name="coi" defaultChecked={Boolean(draft?.coi_declared)} />
        <span>I have no undisclosed connection to this product or its competitors, and I only tested what the client authorized.</span>
      </label>
      <div className="row row-wrap" style={{ ['--gap' as string]: '10px', marginTop: 22 }}>
        <button type="submit" name="intent" value="submit" className="btn btn-ember" disabled={pending} aria-busy={pending}>
          {pending ? 'Working…' : 'Submit take'}
        </button>
        <button type="submit" name="intent" value="draft" className="btn" disabled={pending}>
          Save draft
        </button>
      </div>
      {state.error ? (
        <p className="notice notice-bad" role="alert" style={{ marginTop: 14 }}>
          {state.error}
        </p>
      ) : null}
      {state.ok ? (
        <p className="notice notice-ok" role="status" style={{ marginTop: 14 }}>
          {state.ok}
        </p>
      ) : null}
    </form>
  );
}

export function AppealForm({ seatId }: { seatId: string }) {
  return (
    <ActionForm action={appealAction} className="stack">
      <input type="hidden" name="seatId" value={seatId} />
      <label className="field">
        <span className="label small">Why does the rejection not match the published reasons?</span>
        <textarea className="textarea" name="reason" maxLength={1500} style={{ minHeight: 80 }} />
      </label>
      <SubmitButton className="btn btn-sm" pendingText="Sending…">
        Appeal to an admin
      </SubmitButton>
    </ActionForm>
  );
}

export function FollowupForm({ seatId, question }: { seatId: string; question: string }) {
  return (
    <ActionForm action={answerFollowupAction} className="card stack" id="followup">
      <input type="hidden" name="seatId" value={seatId} />
      <p className="strong">A short question about your take</p>
      <p className="small pre" style={{ color: 'var(--ink-2)' }}>
        {question}
      </p>
      <label className="field">
        <span className="label small">Your answer, in your own words</span>
        <textarea className="textarea" name="answer" maxLength={1500} style={{ minHeight: 90 }} />
        <span className="hint">This does not block your approval. It adds to your Contribution Receipt.</span>
      </label>
      <SubmitButton className="btn btn-sm" pendingText="Sending…">
        Send answer
      </SubmitButton>
    </ActionForm>
  );
}
