'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { reviewAction } from '@/app/actions/profile.ts';

export function ReviewButtons({ kind, id }: { kind: 'table' | 'pro'; id: string }) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const go = async (approve: boolean) => {
    setBusy(true);
    const r = await reviewAction(kind, id, approve, note);
    setBusy(false);
    setMsg(r.ok ? (approve ? 'Approved.' : 'Rejected.') : r.error);
    if (r.ok) router.refresh();
  };
  return (
    <div className="stack" style={{ ['--gap' as string]: '6px' }}>
      <input className="input" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} placeholder="Note to the person (required when rejecting)" />
      <div className="row" style={{ ['--gap' as string]: '8px' }}>
        <button type="button" className="btn btn-sm btn-ember" disabled={busy} onClick={() => go(true)}>
          Approve
        </button>
        <button type="button" className="btn btn-sm" disabled={busy} onClick={() => go(false)}>
          Reject
        </button>
        {msg ? <span className="tiny" role="status">{msg}</span> : null}
      </div>
    </div>
  );
}
