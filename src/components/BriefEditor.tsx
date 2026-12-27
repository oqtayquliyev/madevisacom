'use client';
// The project brief (description and main question). The client can edit it at any time; the last edit time shows.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { editBriefAction } from '@/app/actions/workspaceTable.ts';

export function BriefEditor({ productId, description, question, editedAt, canEdit }: { productId: string; description: string; question: string; editedAt: string | null; canEdit: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [d, setD] = useState(description);
  const [q, setQ] = useState(question);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const edited = editedAt ? new Date(editedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : null;
  if (editing)
    return (
      <div className="br-edit">
        <label className="field">
          <span className="label">Description</span>
          <textarea className="textarea" value={d} maxLength={1500} onChange={(e) => setD(e.target.value)} style={{ minHeight: 160 }} />
          <span className="hint">{d.trim().length} / 1500</span>
        </label>
        <label className="field">
          <span className="label">The client’s main question</span>
          <input className="input" value={q} maxLength={240} onChange={(e) => setQ(e.target.value)} />
          <span className="hint">{q.trim().length} / 240</span>
        </label>
        {err ? <p className="notice notice-bad small">{err}</p> : null}
        <div className="row" style={{ ['--gap' as string]: '8px' }}>
          <button
            type="button"
            className="btn btn-ink btn-sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setErr('');
              const r = await editBriefAction(productId, { description: d, question: q });
              setBusy(false);
              if (!r.ok) return setErr(r.error);
              setEditing(false);
              router.refresh();
            }}
          >
            {busy ? 'Saving…' : 'Save brief'}
          </button>
          <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setD(description); setQ(question); setEditing(false); }}>
            Cancel
          </button>
        </div>
        <p className="hint">Everyone at the table is told in the table chat that the brief changed.</p>
      </div>
    );
  return (
    <div className="br">
      <p className="pre" style={{ color: 'var(--ink-2)', margin: 0 }}>{description}</p>
      {question ? (
        <div className="card card-mist">
          <p className="small strong" style={{ marginBottom: 4 }}>The client’s main question</p>
          <p className="pre" style={{ color: 'var(--ink-2)', margin: 0 }}>{question}</p>
        </div>
      ) : null}
      <div className="br-foot">
        {edited ? <span className="br-edited">Edited by the client · {edited}</span> : <span />}
        {canEdit ? (
          <button type="button" className="btn btn-sm" onClick={() => setEditing(true)}>
            Edit brief
          </button>
        ) : null}
      </div>
    </div>
  );
}
