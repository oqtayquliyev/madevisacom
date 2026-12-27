'use client';
// A proposal to the client for a seat at a table that approves who sits.
import { useState } from 'react';
import { requestSeatAction } from '@/app/actions/workspace.ts';
import { PROPOSAL_MAX, PROPOSAL_MIN } from '@/lib/requestLimits.ts';

const ALLOWED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** A proposal to the client: a short message, an optional link and an optional image. One per person per table. */
export function ProposalForm({ seatId, onSent }: { seatId: string; onSent: () => void }) {
  const [text, setText] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [sent, setSent] = useState(false);
  const pick = (f: File | null) => {
    setErr('');
    if (f && (!ALLOWED.includes(f.type) || f.size > 5 * 1024 * 1024)) {
      setErr('Attach a PNG, JPG, WebP or GIF image up to 5 MB. Other file types are not accepted.');
      return;
    }
    setFile(f);
  };
  const short = text.trim().length < PROPOSAL_MIN;
  const send = async () => {
    if (busy || sent) return;
    setBusy(true);
    setErr('');
    try {
      let uploadId: string | null = null;
      if (file) {
        const fd = new FormData();
        fd.append('file', file);
        const u = await fetch('/api/uploads?purpose=proposal', { method: 'POST', body: fd });
        const j = (await u.json().catch(() => ({}))) as { id?: string; error?: string };
        if (!u.ok || !j.id) throw new Error(j.error ?? 'The image could not be uploaded.');
        uploadId = j.id;
      }
      const r = await requestSeatAction(seatId, { text, link: link.trim() || undefined, uploadId });
      if (!r.ok) throw new Error(r.error);
      setSent(true);
      onSent();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not send.');
    } finally {
      setBusy(false);
    }
  };
  if (sent) return <p role="status"><b>Applied.</b> The client will review your proposal.</p>;
  return (
    <div style={{ display: 'grid', gap: 8 }}>
      <p className="muted" style={{ margin: 0 }}>What you will do, and why you.</p>
      <textarea value={text} maxLength={PROPOSAL_MAX} rows={4} onChange={(e) => setText(e.target.value)} placeholder="Your proposal (20–600 characters, no contact details)" aria-label="Proposal" style={{ width: '100%' }} />
      <div className="muted" style={{ fontSize: 12, textAlign: 'right' }}>{text.trim().length}/{PROPOSAL_MAX}</div>
      <input value={link} maxLength={200} onChange={(e) => setLink(e.target.value)} placeholder="Optional link to your work (https://…)" aria-label="Link" inputMode="url" />
      <label className="muted" style={{ fontSize: 13 }}>
        Optional image (PNG, JPG, WebP, GIF · 5 MB){' '}
        <input type="file" accept={ALLOWED.join(',')} onChange={(e) => pick(e.target.files?.[0] ?? null)} />
      </label>
      {err ? <p role="alert" style={{ color: '#b3261e', margin: 0 }}>{err}</p> : null}
      <button type="button" className="btn btn-ember" disabled={busy || short} onClick={send}>
        {busy ? 'Sending…' : 'Apply · 1 Connect'}
      </button>
    </div>
  );
}
