'use client';
// Shown once after sign-up, on top of the tables page. Two options: looking for a project (professional) or needing
// human professionals (client). Professionals pick up to 3 roles from the role market (or type their own); clients
// say who they are and, optionally, their product or website. Everything is reviewed by MadeVisa before it is public.
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { chooseSideAction } from '@/app/actions/profile.ts';
import { CLIENT_KINDS, MAX_SIGNUP_ROLES } from '@/lib/signupOptions.ts';

export function IntentModal({ name, initialSide, specs }: { name: string; initialSide?: 'pro' | 'client'; specs: string[] }) {
  const [open, setOpen] = useState(true);
  const [side, setSide] = useState<'client' | 'pro' | null>(initialSide ?? null);
  const [roles, setRoles] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('');
  const [company, setCompany] = useState('');
  const [site, setSite] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();

  useEffect(() => {
    const d = dialog.current;
    if (open && d && !d.open) d.showModal();
    if (!open && d?.open) d.close();
  }, [open]);

  const add = (raw: string) => {
    const t = raw.replace(/\s+/g, ' ').trim().slice(0, 70);
    if (t.length < 2 || roles.length >= MAX_SIGNUP_ROLES || roles.some((r) => r.toLowerCase() === t.toLowerCase())) return;
    setRoles([...roles, t]);
    setQ('');
  };
  const matches = q.trim().length >= 2 ? specs.filter((x) => x.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];

  const save = async () => {
    setBusy(true);
    setErr('');
    const r = side === 'pro' ? await chooseSideAction({ side: 'pro', roles }) : await chooseSideAction({ side: 'client', kind, site, company });
    setBusy(false);
    if (!r.ok) return setErr(r.error);
    setOpen(false);
    router.push(side === 'pro' ? '/pro/setup?welcome=1&next=%2Ftables' : '/submit');
  };

  return (
    <dialog ref={dialog} className="intent" aria-labelledby="intent-title" onClose={() => setOpen(false)}>
      <button type="button" className="intent-x" onClick={() => setOpen(false)} aria-label="Decide later">
        ×
      </button>
      <h2 id="intent-title" className="h2">
        Welcome, {name.split(' ')[0]}. What brings you here?
      </h2>
      <p className="muted small" style={{ marginTop: 6 }}>
        Pick one. You can switch between the two later in Settings.
      </p>
      <div className="ic" role="radiogroup" aria-label="What brings you here?">
        <button type="button" role="radio" aria-checked={side === 'pro'} className={`ic-opt${side === 'pro' ? ' on' : ''}`} onClick={() => setSide('pro')}>
          <b>I’m looking for a project</b>
          <span>Offer your profession and get paid for approved work.</span>
        </button>
        <button type="button" role="radio" aria-checked={side === 'client'} className={`ic-opt${side === 'client' ? ' on' : ''}`} onClick={() => setSide('client')}>
          <b>I need human professionals</b>
          <span>Put a project on the table and build a team.</span>
        </button>
      </div>

      {side === 'pro' ? (
        <div className="stack" style={{ ['--gap' as string]: '10px', marginTop: 16 }}>
          <span className="label">Your profession: up to {MAX_SIGNUP_ROLES} roles</span>
          <div className="spec-add">
            <input
              className="input"
              value={q}
              maxLength={70}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add(matches[0] ?? q);
                }
              }}
              placeholder="Search the role market, e.g. Product Designer, Registered Nurse"
              aria-label="Search roles"
              disabled={roles.length >= MAX_SIGNUP_ROLES}
            />
            <button type="button" className="btn" onClick={() => add(q)} disabled={q.trim().length < 2 || roles.length >= MAX_SIGNUP_ROLES}>
              Add
            </button>
          </div>
          {matches.length ? (
            <div className="chips">
              {matches.map((m) => (
                <button key={m} type="button" className="chip" onClick={() => add(m)}>
                  + {m}
                </button>
              ))}
            </div>
          ) : null}
          {roles.length ? (
            <div className="chips">
              {roles.map((r) => (
                <button key={r} type="button" className="chip" aria-pressed="true" onClick={() => setRoles(roles.filter((x) => x !== r))} aria-label={`Remove ${r}`}>
                  {r} ×
                </button>
              ))}
            </div>
          ) : null}
          <p className="tiny muted">Not in the list? Type your own role and press Add. MadeVisa reviews every professional profile before it is listed.</p>
        </div>
      ) : null}

      {side === 'client' ? (
        <div className="stack" style={{ ['--gap' as string]: '10px', marginTop: 16 }}>
          <span className="label">Which describes you best?</span>
          <div className="chips">
            {CLIENT_KINDS.map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>
                {k}
              </button>
            ))}
          </div>
          <label className="field">
            <span className="label">Company or product name (optional)</span>
            <input className="input" value={company} maxLength={80} onChange={(e) => setCompany(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">Your product or website (optional)</span>
            <input className="input" value={site} maxLength={200} inputMode="url" onChange={(e) => setSite(e.target.value)} placeholder="https://" />
          </label>
          <p className="tiny muted">Every project is reviewed by MadeVisa before it is public. Your payment is held safely until you approve the work.</p>
        </div>
      ) : null}

      {err ? (
        <p className="notice notice-bad small" role="alert" style={{ marginTop: 12 }}>
          {err}
        </p>
      ) : null}
      {side ? (
        <button type="button" className="btn btn-ember btn-lg btn-block" style={{ marginTop: 16 }} disabled={busy || (side === 'pro' ? !roles.length : !kind)} onClick={save}>
          {busy ? 'Saving…' : side === 'pro' ? 'Continue to my profile' : 'Continue to my first project'}
        </button>
      ) : null}
    </dialog>
  );
}
