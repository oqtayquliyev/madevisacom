'use client';
import { useState } from 'react';
import { ActionForm, SubmitButton } from './FormKit.tsx';
import { ImagePicker } from './ImagePicker.tsx';
import { postMessageAction, requestInfoAction, rateCreatorAction, reportAction, resumeAction, skipSeatAction, saveReviewerAction, tipAction, inviteSavedAction, verifyProofAction, startProofAction } from '@/app/actions/workflow.ts';
import { creatorRespondAction, respondProposalAction, extendReviewAction, fundWithCreditAction } from '@/app/actions/tables.ts';
import { REPORT_REASONS } from '@/lib/report-reasons.ts';

export interface ThreadMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  body: string;
  attachment_id: string | null;
  masked: number;
  created_at: string;
}

/** The private thread on one seat: the client and the reviewer only. Contact details are hidden by the server. */
export function MessageThread({ seatId, back, me, messages, canPost = true }: { seatId: string; back: string; me: string; messages: ThreadMessage[]; canPost?: boolean }) {
  return (
    <section className="card stack" style={{ ['--gap' as string]: '12px' }} id="messages" aria-label="Messages on this seat">
      <h2 className="h3">Messages</h2>
      {messages.length ? (
        <ul className="stack" style={{ listStyle: 'none', margin: 0, padding: 0, ['--gap' as string]: '10px' }}>
          {messages.map((m) => (
            <li key={m.id} className={m.sender_id === me ? 'msg msg-me' : 'msg'}>
              <p className="tiny muted">
                {m.sender_id === me ? 'You' : m.sender_name} · {m.created_at.slice(0, 16).replace('T', ' ')} UTC
              </p>
              <p className="pre">{m.body}</p>
              {m.masked ? <p className="tiny muted">Contact details were hidden. Keep the conversation here so both sides stay protected.</p> : null}
              {m.attachment_id ? (
                <a href={`/api/uploads/${m.attachment_id}`} target="_blank" rel="noopener noreferrer">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/uploads/${m.attachment_id}`} alt="Attached screenshot" style={{ maxWidth: 260, borderRadius: 8, border: '1px solid var(--line)' }} />
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p className="small muted">No messages yet. Ask short, specific questions. Both of you are notified.</p>
      )}
      {canPost ? (
        <ActionForm action={postMessageAction} className="stack">
          <input type="hidden" name="seatId" value={seatId} />
          <input type="hidden" name="back" value={back} />
          <label className="field">
            <span className="label small">Write a message</span>
            <textarea className="textarea" name="body" maxLength={1500} style={{ minHeight: 70 }} />
            <span className="hint">Emails, phone numbers and chat handles are hidden automatically.</span>
          </label>
          <ImagePicker name="attachmentId" purpose="message" label="Attach a screenshot (optional)" />
          <SubmitButton className="btn btn-sm" pendingText="Sending…">
            Send
          </SubmitButton>
        </ActionForm>
      ) : null}
    </section>
  );
}

export function RequestInfoForm({ seatId }: { seatId: string }) {
  return (
    <ActionForm action={requestInfoAction} className="stack">
      <input type="hidden" name="seatId" value={seatId} />
      <label className="field">
        <span className="label small">Something blocks you? Ask the client</span>
        <textarea className="textarea" name="question" maxLength={600} style={{ minHeight: 64 }} placeholder="I need a test account / the link is down / what does “done” mean for point 2?" />
        <span className="hint">Your hold clock pauses until they answer, for 5 days at most.</span>
      </label>
      <SubmitButton className="btn btn-sm" pendingText="Sending…">
        Pause and ask
      </SubmitButton>
    </ActionForm>
  );
}

export function ResumeButton({ seatId, back }: { seatId: string; back: string }) {
  return (
    <form action={resumeAction}>
      <input type="hidden" name="seatId" value={seatId} />
      <input type="hidden" name="back" value={back} />
      <button className="btn btn-sm" type="submit">
        Resume my hold clock
      </button>
    </form>
  );
}

export function SkipButton({ seatId, back, skipped }: { seatId: string; back: string; skipped: boolean }) {
  return (
    <form action={skipSeatAction}>
      <input type="hidden" name="seatId" value={seatId} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="skip" value={skipped ? '0' : '1'} />
      <button className="btn btn-ghost btn-sm" type="submit">
        {skipped ? 'Un-skip this step' : 'Skip this step'}
      </button>
    </form>
  );
}

const stars = [1, 2, 3, 4, 5];
export function RateCreatorForm({ seatId }: { seatId: string }) {
  return (
    <ActionForm action={rateCreatorAction} className="card stack">
      <input type="hidden" name="seatId" value={seatId} />
      <p className="strong">How was working with this client?</p>
      {[
        ['briefClear', 'Was the brief clear?'],
        ['fair', 'Were they fair?'],
      ].map(([name, label]) => (
        <label className="field" key={name} style={{ marginTop: 0 }}>
          <span className="label small">{label}</span>
          <select className="select" name={name} defaultValue="5">
            {stars.map((n) => (
              <option key={n} value={n}>
                {n} / 5
              </option>
            ))}
          </select>
        </label>
      ))}
      <label className="field">
        <span className="label small">A line for other reviewers (optional)</span>
        <input className="input" name="comment" maxLength={300} />
      </label>
      <SubmitButton className="btn btn-sm" pendingText="Sending…">
        Send rating
      </SubmitButton>
    </ActionForm>
  );
}

export function ReportForm({ kind, targetId, back, label = 'Report a problem', only }: { kind: 'table' | 'take' | 'user' | 'message'; targetId: string; back: string; label?: string; only?: (keyof typeof REPORT_REASONS)[] }) {
  const [open, setOpen] = useState(false);
  if (!open)
    return (
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
        {label}
      </button>
    );
  return (
    <ActionForm action={reportAction} className="card card-mist stack">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="targetId" value={targetId} />
      <input type="hidden" name="back" value={back} />
      <label className="field" style={{ marginTop: 0 }}>
        <span className="label small">What is wrong?</span>
        <select className="select" name="reason" defaultValue={only?.[0] ?? 'other'}>
          {Object.entries(REPORT_REASONS).filter(([k]) => !only || (only as string[]).includes(k)).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="field">
        <span className="label small">Details</span>
        <textarea className="textarea" name="detail" maxLength={800} style={{ minHeight: 70 }} />
      </label>
      <div className="row" style={{ ['--gap' as string]: '8px' }}>
        <SubmitButton className="btn btn-sm" pendingText="Sending…">
          Send report
        </SubmitButton>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </ActionForm>
  );
}

// ---------- disputes ----------

export function CreatorDisputeForm({ seatId, disputeId, untilLabel }: { seatId: string; disputeId: string; untilLabel: string }) {
  return (
    <ActionForm action={creatorRespondAction} className="card stack">
      <input type="hidden" name="seatId" value={seatId} />
      <input type="hidden" name="disputeId" value={disputeId} />
      <p className="strong">The reviewer appealed your rejection</p>
      <p className="small muted">You can settle it yourself until {untilLabel}. Reversing it approves the take at once. Otherwise reply, and an admin may propose a middle way.</p>
      <label className="field">
        <span className="label small">Your reply (optional if you reverse)</span>
        <textarea className="textarea" name="text" maxLength={1000} style={{ minHeight: 70 }} />
      </label>
      <div className="row row-wrap" style={{ ['--gap' as string]: '8px' }}>
        <SubmitButton className="btn btn-sm" name="kind" value="accept" pendingText="Working…">
          Reverse the rejection
        </SubmitButton>
        <SubmitButton className="btn btn-sm btn-ghost" name="kind" value="reply" pendingText="Working…">
          Send my reply
        </SubmitButton>
      </div>
    </ActionForm>
  );
}

export function ProposalForm({ seatId, disputeId, text, percent, untilLabel, mine }: { seatId: string; disputeId: string; text: string; percent: number; untilLabel: string; mine: boolean | null }) {
  return (
    <ActionForm action={respondProposalAction} className="card stack">
      <input type="hidden" name="seatId" value={seatId} />
      <input type="hidden" name="disputeId" value={disputeId} />
      <p className="strong">An admin proposes a middle way</p>
      <p className="small pre">{text}</p>
      <p className="small muted">
        Pays the reviewer {percent}% of the reward. Both sides must accept by {untilLabel}; otherwise an admin decides.
      </p>
      {mine === null ? (
        <div className="row" style={{ ['--gap' as string]: '8px' }}>
          <SubmitButton className="btn btn-sm" name="kind" value="accept" pendingText="Working…">
            Accept
          </SubmitButton>
          <SubmitButton className="btn btn-sm btn-ghost" name="kind" value="decline" pendingText="Working…">
            Decline
          </SubmitButton>
        </div>
      ) : (
        <p className="small">{mine ? 'You accepted. Waiting for the other side.' : 'You declined.'}</p>
      )}
    </ActionForm>
  );
}

// ---------- creator tools ----------

export function ExtendReviewForm({ seatId, until }: { seatId: string; until: string }) {
  return (
    <ActionForm action={extendReviewAction} className="row row-wrap" >
      <input type="hidden" name="seatId" value={seatId} />
      <span className="tiny muted">Approves itself {until}.</span>
      <SubmitButton className="btn btn-ghost btn-sm" pendingText="Working…">
        Give me 3 more days (once)
      </SubmitButton>
    </ActionForm>
  );
}

export function TipForm({ seatId, back }: { seatId: string; back: string }) {
  return (
    <ActionForm action={tipAction} className="row row-wrap" >
      <input type="hidden" name="seatId" value={seatId} />
      <input type="hidden" name="back" value={back} />
      <label className="field" style={{ margin: 0 }}>
        <span className="label tiny">Tip from your credit ($)</span>
        <input className="input" name="amount" inputMode="decimal" style={{ width: 90 }} placeholder="5" />
      </label>
      <SubmitButton className="btn btn-ghost btn-sm" pendingText="Sending…">
        Say thanks
      </SubmitButton>
    </ActionForm>
  );
}

export function SaveReviewerButton({ reviewerId, back, saved }: { reviewerId: string; back: string; saved: boolean }) {
  return (
    <form action={saveReviewerAction}>
      <input type="hidden" name="reviewerId" value={reviewerId} />
      <input type="hidden" name="back" value={back} />
      <input type="hidden" name="save" value={saved ? '0' : '1'} />
      <button className="btn btn-ghost btn-sm" type="submit">
        {saved ? 'Remove from saved reviewers' : 'Save this reviewer'}
      </button>
    </form>
  );
}

export function InviteSavedForm({ seatId, reviewers }: { seatId: string; reviewers: { id: string; name: string; handle: string }[] }) {
  if (!reviewers.length) return null;
  return (
    <ActionForm action={inviteSavedAction} className="row row-wrap" >
      <input type="hidden" name="seatId" value={seatId} />
      <label className="field" style={{ margin: 0 }}>
        <span className="label tiny">Invite a saved reviewer</span>
        <select className="select" name="reviewerId">
          {reviewers.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} (@{r.handle})
            </option>
          ))}
        </select>
      </label>
      <SubmitButton className="btn btn-sm" pendingText="Sending…">
        Invite
      </SubmitButton>
    </ActionForm>
  );
}

export function FundWithCreditForm({ productId, balanceLabel, needLabel }: { productId: string; balanceLabel: string; needLabel: string }) {
  return (
    <ActionForm action={fundWithCreditAction} className="row row-wrap" >
      <input type="hidden" name="productId" value={productId} />
      <span className="small">
        Credit {balanceLabel} covers this table ({needLabel}).
      </span>
      <SubmitButton className="btn btn-ember btn-sm" pendingText="Funding…">
        Fund from credit
      </SubmitButton>
    </ActionForm>
  );
}

export interface ProofInfo {
  token: string;
  host: string;
  dns: { name: string; value: string };
  file: { url: string; body: string };
  meta: string;
  verified: boolean;
}

/** Security testers get a real target: the client proves they own the domain before those seats open. */
export function OwnershipPanel({ productId, back, info }: { productId: string; back: string; info: ProofInfo | null }) {
  if (info?.verified) return <p className="notice notice-ok small">Ownership of {info.host} is verified. Security testers can take their seat.</p>;
  if (!info)
    return (
      <div className="card card-mist stack small">
        <p className="strong">Prove you own this domain</p>
        <p>Security tester seats open once you show the product is yours. It takes two minutes and happens once per domain.</p>
        <form action={startProofAction}>
          <input type="hidden" name="productId" value={productId} />
          <input type="hidden" name="back" value={back} />
          <button className="btn btn-sm" type="submit">
            Show me how
          </button>
        </form>
      </div>
    );
  return (
    <ActionForm action={verifyProofAction} className="card card-mist stack small">
      <input type="hidden" name="productId" value={productId} />
      <p className="strong">Prove you own {info.host}</p>
      <p>Do any one of these, then press Verify:</p>
      <ol style={{ margin: 0, paddingLeft: 18 }}>
        <li>
          Add a DNS TXT record. Name: <code>{info.dns.name}</code> Value: <code>{info.dns.value}</code>
        </li>
        <li>
          Or serve a text file at <code>{info.file.url}</code> containing <code>{info.file.body}</code>
        </li>
        <li>
          Or add this to your home page &lt;head&gt;: <code>{info.meta}</code>
        </li>
      </ol>
      <SubmitButton className="btn btn-sm" pendingText="Checking…">
        Verify
      </SubmitButton>
    </ActionForm>
  );
}
