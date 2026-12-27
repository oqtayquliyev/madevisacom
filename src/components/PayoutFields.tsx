'use client';
// Payout method with the details each method needs. The fields are joined into one encrypted "payout details" value
// that admins read on the Payouts page. Saved details stay hidden (••••1234); leave the boxes empty to keep them.
import { useState } from 'react';

type Field = { k: string; label: string; ph: string; type?: string; half?: boolean };
const FIELDS: Record<string, Field[]> = {
  paypal: [{ k: 'PayPal email', label: 'PayPal email', ph: 'you@example.com', type: 'email' }],
  wise: [
    { k: 'Wise email', label: 'Wise email', ph: 'you@example.com', type: 'email', half: true },
    { k: 'Currency', label: 'Currency', ph: 'e.g. EUR, USD', half: true },
  ],
  bank: [
    { k: 'Account holder', label: 'Account holder name', ph: 'As shown at your bank' },
    { k: 'IBAN / account number', label: 'IBAN or account number', ph: 'e.g. DE89 3704 0044 0532 0130 00' },
    { k: 'SWIFT / BIC', label: 'SWIFT / BIC', ph: 'e.g. COBADEFFXXX', half: true },
    { k: 'Routing / sort code', label: 'Routing or sort code (US/UK)', ph: 'Optional', half: true },
    { k: 'Bank name', label: 'Bank name', ph: 'e.g. Kapital Bank', half: true },
    { k: 'Bank country', label: 'Bank country', ph: 'e.g. Azerbaijan', half: true },
    { k: 'Currency', label: 'Account currency', ph: 'e.g. USD', half: true },
  ],
  other: [{ k: 'Details', label: 'How should we pay you?', ph: 'e.g. Payoneer email, crypto is not supported' }],
};

// Logos for the methods (simple marks drawn here, so nothing is loaded from other sites).
function MethodLogo({ m, size = 28 }: { m: string; size?: number }) {
  const box = { width: size, height: size };
  if (m === 'paypal')
    return (
      <svg viewBox="0 0 32 32" style={box} aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#ffffff" stroke="#e3e8ef" />
        <path d="M12.4 24.5h-3a.6.6 0 0 1-.6-.7L11.6 7.6a.9.9 0 0 1 .9-.7h6.1c3.3 0 5.3 1.7 4.8 4.8-.6 3.6-3 5.4-6.4 5.4h-2.1a.9.9 0 0 0-.9.7Z" fill="#003087" />
        <path d="M23.9 12.2c-.6 3.6-3 5.5-6.4 5.5h-1.6a.8.8 0 0 0-.8.7l-1 6.2-.3 1.7a.5.5 0 0 0 .5.6h2.7a.8.8 0 0 0 .8-.7l.6-3.6a.8.8 0 0 1 .8-.7h.8c3 0 5.1-1.5 5.6-4.7.3-1.9-.3-3.4-1.7-4.2Z" fill="#009cde" />
      </svg>
    );
  if (m === 'wise')
    return (
      <svg viewBox="0 0 32 32" style={box} aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#9fe870" />
        <path d="M8 10h9.5l-2.7 3.1h4.6L12.6 22l1.7-5.2H9.6Z" fill="#163300" />
        <path d="M18.6 10H24l-5.4 12h-3.2Z" fill="#163300" opacity="0.9" />
      </svg>
    );
  if (m === 'bank')
    return (
      <svg viewBox="0 0 32 32" style={box} aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#eef2ff" />
        <path d="M16 7.5 7.5 12v1.6h17V12Z" fill="#3b4cca" />
        <path d="M9.5 15h2.2v6.5H9.5Zm5.4 0h2.2v6.5h-2.2Zm5.4 0h2.2v6.5h-2.2ZM7.5 22.5h17v2h-17Z" fill="#3b4cca" />
      </svg>
    );
  if (m === 'other')
    return (
      <svg viewBox="0 0 32 32" style={box} aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#f3f4f6" />
        <rect x="7.5" y="10" width="17" height="12.5" rx="2.5" fill="none" stroke="#4b5563" strokeWidth="1.8" />
        <path d="M18.5 14.5h6v3.5h-6a1.75 1.75 0 0 1 0-3.5Z" fill="#4b5563" />
      </svg>
    );
  return (
    <svg viewBox="0 0 32 32" style={box} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#f3f4f6" stroke="#e5e7eb" strokeDasharray="3 3" />
    </svg>
  );
}

const METHODS: { v: string; name: string; note: string }[] = [
  { v: 'paypal', name: 'PayPal', note: 'Paid to your PayPal email' },
  { v: 'wise', name: 'Wise', note: 'Paid to your Wise account, in your currency' },
  { v: 'bank', name: 'Bank transfer', note: 'Paid to your bank account (IBAN or account number)' },
  { v: 'other', name: 'Other', note: 'Tell us how you would like to be paid' },
];

export function PayoutFields({ method: initialMethod, saved }: { method: string; saved: string | null }) {
  const [method, setMethod] = useState(initialMethod);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [open, setOpen] = useState(false);
  const fields = FIELDS[method] ?? [];
  const filled = fields.filter((f) => vals[f.k]?.trim());
  const joined = filled.map((f) => `${f.k}: ${vals[f.k].trim()}`).join('\n');
  // Nothing typed: keep what is saved (the masked value tells the server not to change it).
  const value = joined || (saved && method === initialMethod ? saved : '');
  const cur = METHODS.find((x) => x.v === method);
  const choose = (v: string) => {
    setMethod(v);
    setVals({});
    setOpen(false);
  };
  return (
    <>
      <div className="field">
        <span className="label" id="po-label">
          Payout method
        </span>
        <div className="po-pick" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}>
          <button
            type="button"
            className="po-btn"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-labelledby="po-label"
            onClick={() => setOpen(!open)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setOpen(false);
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const order = ['', ...METHODS.map((x) => x.v)];
                const i = order.indexOf(method) + (e.key === 'ArrowDown' ? 1 : -1);
                if (i >= 0 && i < order.length) choose(order[i]);
              }
            }}
          >
            <MethodLogo m={method} />
            <span className="po-btn-t">
              <b>{cur ? cur.name : 'Not set'}</b>
              <i>{cur ? cur.note : 'Choose how you want to be paid'}</i>
            </span>
            <svg className="po-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          {open ? (
            <ul className="po-menu" role="listbox" aria-labelledby="po-label">
              {METHODS.map((x) => (
                <li key={x.v}>
                  <button type="button" role="option" aria-selected={x.v === method} onClick={() => choose(x.v)}>
                    <MethodLogo m={x.v} size={32} />
                    <span>
                      <b>{x.name}</b>
                      <i>{x.note}</i>
                    </span>
                    {x.v === method ? <span className="po-tick">✓</span> : null}
                  </button>
                </li>
              ))}
              {method ? (
                <li>
                  <button type="button" role="option" aria-selected={false} className="po-none" onClick={() => choose('')}>
                    Remove payout method
                  </button>
                </li>
              ) : null}
            </ul>
          ) : null}
        </div>
      </div>
      <input type="hidden" name="payoutMethod" value={method} />
      <input type="hidden" name="payoutDetails" value={value} />
      {fields.length && cur ? (
        <div className="po-box">
          <div className="po-box-h">
            <MethodLogo m={method} size={36} />
            <span>
              <b>{cur.name} details</b>
              <i>{cur.note}</i>
            </span>
          </div>
          <div className="po-grid">
            {saved && method === initialMethod ? <p className="po-saved">Saved details {saved}. Fill the boxes only to replace them.</p> : null}
            {fields.map((f) => (
              <label key={f.k} className={`field${f.half ? '' : ' po-full'}`}>
                <span className="label">{f.label}</span>
                <input className="input" type={f.type ?? 'text'} value={vals[f.k] ?? ''} maxLength={120} placeholder={f.ph} onChange={(e) => setVals({ ...vals, [f.k]: e.target.value })} autoComplete="off" />
              </label>
            ))}
          </div>
        </div>
      ) : null}
      <span className="hint">Only the MadeVisa team sees this, encrypted, and only to send your payouts.</span>
    </>
  );
}
