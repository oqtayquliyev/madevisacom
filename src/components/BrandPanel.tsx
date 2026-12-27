'use client';
// The client's brand on a table: a logo (shown on the table page, its workspace and the company page), a colour, and whether people must
// ask before they sit.
import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setBrandAction, decideRequestAction } from '@/app/actions/workspace.ts';
import { shrinkImage } from './ImagePicker.tsx';

export function BrandPanel({ productId, back, logoUrl, color, approveSeats }: { productId: string; back: string; logoUrl: string | null; color: string; approveSeats: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [c, setC] = useState(color || '#ff5a1f');
  const [useColor, setUseColor] = useState(Boolean(color));
  const [approve, setApprove] = useState(approveSeats);
  const [logo, setLogo] = useState<string | null>(logoUrl);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const save = (extra: { logoId?: string | null } = {}) =>
    start(async () => {
      setMsg(null);
      const r = await setBrandAction(productId, { color: useColor ? c : '', approveSeats: approve, ...extra }, back);
      setMsg(r.ok ? { ok: true, text: 'Saved.' } : { ok: false, text: r.error });
      if (r.ok) router.refresh();
    });
  const upload = async (f: File | undefined) => {
    if (!f) return;
    setMsg(null);
    if (!/^image\/(png|jpe?g|webp|gif)$/.test(f.type)) return setMsg({ ok: false, text: 'Choose a PNG, JPG, WebP or GIF image.' });
    if (f.size > 5 * 1024 * 1024) return setMsg({ ok: false, text: 'That file is over 5 MB.' });
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', await shrinkImage(f), f.name);
      const res = await fetch('/api/uploads?purpose=logo', { method: 'POST', body: fd });
      const j = (await res.json().catch(() => ({}))) as { id?: string; url?: string; error?: string };
      if (!res.ok || !j.id) setMsg({ ok: false, text: j.error ?? 'Upload failed. Try again.' });
      else {
        setLogo(j.url ?? null);
        save({ logoId: j.id });
      }
    } catch {
      setMsg({ ok: false, text: 'Upload failed. Check your connection and try again.' });
    } finally {
      setBusy(false);
      if (file.current) file.current.value = '';
    }
  };
  return (
    <div className="stack" style={{ ['--gap' as string]: '10px' }}>
      <span className="label small">Your brand</span>
      <div className="row" style={{ ['--gap' as string]: '12px' }}>
        <div className="brand-prev" style={{ background: useColor ? c : '#f1ece3' }}>
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="Your logo" />
          ) : (
            <span aria-hidden="true">Logo</span>
          )}
        </div>
        <div className="stack" style={{ ['--gap' as string]: '6px' }}>
          <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => upload(e.target.files?.[0])} />
          <button type="button" className="btn btn-sm" disabled={busy || pending} onClick={() => file.current?.click()}>
            {busy ? 'Uploading…' : logo ? 'Change logo' : 'Upload logo'}
          </button>
          {logo ? (
            <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => (setLogo(null), save({ logoId: null }))}>
              Remove logo
            </button>
          ) : null}
        </div>
      </div>
      <label className="row" style={{ ['--gap' as string]: '8px' }}>
        <input type="checkbox" checked={useColor} onChange={(e) => setUseColor(e.target.checked)} />
        <span className="small">Use a brand colour</span>
        <input type="color" value={c} onChange={(e) => setC(e.target.value)} disabled={!useColor} aria-label="Brand colour" />
      </label>
      <label className="row" style={{ ['--gap' as string]: '8px', alignItems: 'flex-start' }}>
        <input type="checkbox" checked={approve} onChange={(e) => setApprove(e.target.checked)} />
        <span className="small">Approve who sits at my table. People ask first, you say yes. The spin-the-bottle draw is not affected.</span>
      </label>
      <button type="button" className="btn btn-sm btn-ember" disabled={pending || busy} onClick={() => save()}>
        {pending ? 'Saving…' : 'Save'}
      </button>
      {msg ? (
        <p className={`notice ${msg.ok ? 'notice-ok' : 'notice-bad'} small`} role="status">
          {msg.text}
        </p>
      ) : null}
    </div>
  );
}

export type RequestRowHiq = {
  avgAhis: number | null;
  meta: {
    intro: string;
    proposedApproach: string;
    estimatedBudgetCents: number | null;
    deliveryDays: number | null;
    additionalComments: string;
  } | null;
  items: Array<{
    responseId: string;
    questionText: string;
    questionQis: number;
    answerText: string;
    ahisScore: number | null;
    status: string;
    explanation: {
      summary?: string;
      preliminary_notice?: string;
    };
    followups: Array<{
      attemptNumber: number;
      followupQuestion: string;
      answerText: string;
    }>;
  }>;
};

export type RequestRowTrace = {
  hciScore: number | null;
  verifiedProjects: number;
  profession: string;
};

export function RequestRow({
  id,
  who,
  role,
  ago,
  note,
  link,
  imageUrl,
  hiq,
  verifiedTrace,
}: {
  id: string;
  who: string;
  role: string;
  ago: string;
  note?: string;
  link?: string;
  imageUrl?: string | null;
  hiq?: RequestRowHiq | null;
  verifiedTrace?: RequestRowTrace | null;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const decide = (yes: boolean) =>
    start(async () => {
      const r = await decideRequestAction(id, yes);
      if (!r.ok) setErr(r.error);
      else router.refresh();
    });
  return (
    <li className="rq" style={{ display: 'grid', gap: 8 }}>
      <div className="small">
        <div className="row spread" style={{ flexWrap: 'wrap', gap: 6 }}>
          <span>
            <b>{who}</b> proposes for <b>{role}</b> <span className="muted">· {ago}</span>
          </span>
          <span className="row" style={{ ['--gap' as string]: '6px', flexWrap: 'wrap' }}>
            {verifiedTrace?.hciScore != null ? (
              <span className="hiq-tag">
                Verified TRACE HCI {verifiedTrace.hciScore}/100 · {verifiedTrace.verifiedProjects} project{verifiedTrace.verifiedProjects === 1 ? '' : 's'}
              </span>
            ) : null}
            {hiq?.avgAhis != null ? (
              <span className="hiq-tag">Preliminary AHIS {hiq.avgAhis}/100</span>
            ) : null}
          </span>
        </div>

        {hiq ? (
          <div className="hiq-review">
            {hiq.meta?.intro ? (
              <div>
                <span className="tiny muted">Introduction</span>
                <p className="hiq-review-a">{hiq.meta.intro}</p>
              </div>
            ) : null}
            {hiq.meta?.proposedApproach ? (
              <div>
                <span className="tiny muted">Proposed approach</span>
                <p className="hiq-review-a">{hiq.meta.proposedApproach}</p>
              </div>
            ) : null}
            {(hiq.meta?.estimatedBudgetCents != null || hiq.meta?.deliveryDays != null) ? (
              <div className="hiq-review-head">
                {hiq.meta.estimatedBudgetCents != null ? <span>Est. budget: <b>${Math.round(hiq.meta.estimatedBudgetCents / 100)}</b></span> : null}
                {hiq.meta.deliveryDays != null ? <span>Est. delivery: <b>{hiq.meta.deliveryDays} days</b></span> : null}
              </div>
            ) : null}
            {hiq.items.map((item, idx) => (
              <div key={item.responseId} className="hiq-review-item">
                <div className="hiq-review-q">
                  Q{idx + 1}: {item.questionText}
                </div>
                <p className="hiq-review-a">{item.answerText}</p>
                {item.followups.map((fu) => (
                  <div key={fu.attemptNumber} className="hiq-followup">
                    <p className="hiq-followup-q">Follow-up {fu.attemptNumber}: {fu.followupQuestion}</p>
                    <p className="hiq-review-a">{fu.answerText || 'No follow-up answer provided.'}</p>
                  </div>
                ))}
                <div className="hiq-review-score">
                  <span>
                    <b>Preliminary AHIS: {item.ahisScore ?? '—'}/100</b>
                    {item.explanation?.summary ? ` · ${item.explanation.summary}` : ''}
                  </span>
                  <span className="hiq-prelim">
                    {item.status === 'reviewed' || item.status === 'overridden' ? 'Human reviewed' : 'Preliminary automated assessment'}
                  </span>
                </div>
              </div>
            ))}
            {hiq.meta?.additionalComments ? (
              <div>
                <span className="tiny muted">Additional comments</span>
                <p className="hiq-review-a">{hiq.meta.additionalComments}</p>
              </div>
            ) : null}
          </div>
        ) : note ? (
          <span style={{ display: 'block', whiteSpace: 'pre-wrap', marginTop: 4 }}>{note}</span>
        ) : null}

        {link ? (
          <a className="link" href={link} target="_blank" rel="noopener noreferrer nofollow ugc" style={{ display: 'block', marginTop: 6 }}>
            Portfolio / work link: {link}
          </a>
        ) : null}
        {imageUrl ? (
          <a className="link" href={imageUrl} target="_blank" rel="noopener" style={{ display: 'block', marginTop: 4 }}>
            Open attachment ↗
          </a>
        ) : null}
      </div>
      <span className="row" style={{ ['--gap' as string]: '6px' }}>
        <button type="button" className="btn btn-sm btn-ember" disabled={pending} onClick={() => decide(true)}>
          Approve
        </button>
        <button type="button" className="btn btn-sm btn-ghost" disabled={pending} onClick={() => decide(false)}>
          Decline
        </button>
      </span>
      {err ? <span className="tiny" style={{ color: 'var(--bad, #b3261e)' }}>{err}</span> : null}
    </li>
  );
}

export function AskSeats({ seats, signedIn, loginHref, applyBase }: { seats: { id: string; name: string; cents: number; status: 'none' | 'pending' | 'approved' }[]; signedIn: boolean; loginHref: string; applyBase: string }) {
  const [state] = useState<Record<string, string>>({});
  const [err] = useState<string | null>(null);
  return (
    <div className="stack" style={{ ['--gap' as string]: '8px' }}>
      {seats.map((s) => {
        const st = state[s.id] ?? s.status;
        return (
          <div key={s.id} className="row spread" style={{ flexWrap: 'wrap' }}>
            <span className="small">
              <b>{s.name}</b> · ${s.cents / 100}
            </span>
            {!signedIn ? (
              <a className="btn btn-sm" href={loginHref}>
                Sign in to ask
              </a>
            ) : st === 'pending' ? (
              <span className="pill">Waiting for the client</span>
            ) : st === 'approved' ? (
              <span className="pill pill-ok">Approved · take the seat above</span>
            ) : (
              <a className="btn btn-sm btn-ink" href={`${applyBase}?seat=${s.id}`} target="_blank" rel="noopener">
                Apply
              </a>
            )}
          </div>
        );
      })}
      {err ? <p className="notice notice-bad small">{err}</p> : null}
    </div>
  );
}
