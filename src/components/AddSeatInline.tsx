'use client';
// "+ Add a role" anywhere on a running project: a small popover with the role, fixed or hourly pay.
// On a paid project the new role's price (plus the service fee) is added to the balance due.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { addSeatAction } from '@/app/actions/workspaceTable.ts';

export function AddSeatInline({ productId, specs, paid, label = 'Add a role' }: { productId: string; specs: string[]; paid: boolean; label?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState('');
  const [pricing, setPricing] = useState<'fixed' | 'hourly'>('fixed');
  const [price, setPrice] = useState('100');
  const [rate, setRate] = useState('40');
  const [hours, setHours] = useState('10');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const id = `asi-${productId.slice(0, 6)}-${label.length}`;
  if (!open)
    return (
      <button type="button" className="btn btn-sm asi-open" onClick={() => setOpen(true)}>
        + {label}
      </button>
    );
  return (
    <div className="asi" role="dialog" aria-label="Add a role">
      <div className="asi-row">
        <label className="field asi-grow">
          <span className="label">Role</span>
          <input className="input" list={id} value={role} maxLength={70} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Copywriter, QA Engineer" autoFocus />
          <datalist id={id}>
            {specs.slice(0, 400).map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </label>
        <label className="field">
          <span className="label">Pay</span>
          <select className="select" value={pricing} onChange={(e) => setPricing(e.target.value as 'fixed' | 'hourly')}>
            <option value="fixed">Fixed price</option>
            <option value="hourly">Hourly</option>
          </select>
        </label>
        {pricing === 'fixed' ? (
          <label className="field asi-num">
            <span className="label">Price ($)</span>
            <input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
        ) : (
          <>
            <label className="field asi-num">
              <span className="label">$/hour</span>
              <input className="input" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            </label>
            <label className="field asi-num">
              <span className="label">Max hours</span>
              <input className="input" inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} />
            </label>
          </>
        )}
      </div>
      <p className="hint">{paid ? 'Adding a role is paid: its price plus the service fee is added to your balance. The professional’s pay is held once you pay it.' : 'The new role is included when you fund the project.'}</p>
      {err ? <p className="notice notice-bad small">{err}</p> : null}
      <div className="row" style={{ ['--gap' as string]: '8px' }}>
        <button
          type="button"
          className="btn btn-ink btn-sm"
          disabled={busy || role.trim().length < 2}
          onClick={async () => {
            setBusy(true);
            setErr('');
            const r = await addSeatAction(productId, pricing === 'fixed' ? { label: role, rewardCents: Math.round(Number(price) * 100) } : { label: role, pricing: 'hourly', hourlyRateCents: Math.round(Number(rate) * 100), maxHours: Number(hours) });
            setBusy(false);
            if (!r.ok) return setErr(r.error);
            setRole('');
            setOpen(false);
            router.refresh();
          }}
        >
          {busy ? 'Adding…' : 'Add role'}
        </button>
        <button type="button" className="btn btn-sm btn-ghost" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
