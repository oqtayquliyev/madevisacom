'use client';
// The client sets the company shown on the table page, its workspace and its company page.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setCompanyAction } from '@/app/actions/workspaceTable.ts';

export function CompanyNameForm({ productId, current }: { productId: string; current: string }) {
  const [v, setV] = useState(current);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <div className="stack" style={{ ['--gap' as string]: '6px' }}>
      <label className="label small" htmlFor={`co-${productId}`}>Company name</label>
      <div className="row" style={{ ['--gap' as string]: '6px' }}>
        <input id={`co-${productId}`} className="input" value={v} maxLength={80} onChange={(e) => setV(e.target.value)} placeholder="Shown on the table page and your company page" />
        <button
          type="button"
          className="btn btn-sm"
          disabled={busy || v === current}
          onClick={async () => {
            setBusy(true);
            const r = await setCompanyAction(productId, v);
            setBusy(false);
            setMsg(r.ok ? 'Saved.' : r.error);
            if (r.ok) router.refresh();
          }}
        >
          Save
        </button>
      </div>
      {msg ? <span className="tiny muted" role="status">{msg}</span> : null}
    </div>
  );
}
