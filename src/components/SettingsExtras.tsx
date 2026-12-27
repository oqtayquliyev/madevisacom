'use client';
// Settings: profile photo (or the illustrated portrait), switching between professional and client, and the tax
// form needed before payouts (W-9 for US persons, W-8BEN for everyone else).
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { setAvatarAction, saveTaxAction, chooseSideAction } from '@/app/actions/profile.ts';
import { Portrait } from './Portrait.tsx';

const IMG = ['image/png', 'image/jpeg', 'image/webp'];

export function AvatarForm({ name, avatarId }: { name: string; avatarId: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const upload = async (f: File | undefined) => {
    if (!f) return;
    setMsg('');
    if (!IMG.includes(f.type)) return setMsg('Use a PNG, JPG or WebP photo.');
    if (f.size > 5 * 1024 * 1024) return setMsg('Photos can be 5 MB at most.');
    setBusy(true);
    try {
      const fd = new FormData();
      fd.append('file', f);
      const r = await fetch('/api/uploads?purpose=avatar', { method: 'POST', body: fd });
      const j = (await r.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!r.ok || !j.id) throw new Error(j.error ?? 'Upload failed.');
      const s = await setAvatarAction(j.id);
      if (!s.ok) throw new Error(s.error);
      setMsg('Photo saved.');
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="row row-wrap" style={{ ['--gap' as string]: '14px', alignItems: 'center' }}>
      <Portrait name={name} size={72} src={avatarId ? `/api/uploads/${avatarId}` : null} />
      <div className="stack" style={{ ['--gap' as string]: '6px' }}>
        <label className="btn btn-sm" style={{ cursor: 'pointer' }}>
          {busy ? 'Uploading…' : avatarId ? 'Change photo' : 'Upload a photo'}
          <input type="file" accept={IMG.join(',')} hidden onChange={(e) => upload(e.target.files?.[0])} />
        </label>
        {avatarId ? (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            disabled={busy}
            onClick={async () => {
              await setAvatarAction(null);
              router.refresh();
            }}
          >
            Use the illustration instead
          </button>
        ) : (
          <span className="tiny muted">Without a photo we show your illustrated portrait.</span>
        )}
        {msg ? <span className="tiny" role="status">{msg}</span> : null}
      </div>
    </div>
  );
}

/** Professional or client: a two-way switch with icons; choosing Client asks only for an optional company name. */
export function SideSwitch({ current }: { current: string }) {
  const router = useRouter();
  const isPro = current === 'pro';
  const [pick, setPick] = useState<'pro' | 'client'>(isPro ? 'pro' : 'client');
  const [company, setCompany] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const changed = (pick === 'pro') !== isPro;
  const Opt = ({ v, title, sub, icon }: { v: 'pro' | 'client'; title: string; sub: string; icon: React.ReactNode }) => (
    <button type="button" role="radio" aria-checked={pick === v} className={`sw-opt${pick === v ? ' on' : ''}`} onClick={() => (setPick(v), setMsg(''))}>
      <span className="sw-ico" aria-hidden="true">
        {icon}
      </span>
      <span className="sw-txt">
        <b>{title}</b>
        <i>{sub}</i>
      </span>
      {(v === 'pro') === isPro ? <em className="sw-now">Current</em> : null}
    </button>
  );
  return (
    <div className="stack" style={{ ['--gap' as string]: '12px' }}>
      <div className="sw" role="radiogroup" aria-label="Use MadeVisa as">
        <Opt
          v="pro"
          title="Professional"
          sub="I take roles on projects"
          icon={
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="7" width="18" height="13" rx="2.5" />
              <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 12.5h18" />
            </svg>
          }
        />
        <Opt
          v="client"
          title="Client"
          sub="I hire people for my projects"
          icon={
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 20V9l8-5 8 5v11" />
              <path d="M9 20v-6h6v6M4 20h16" />
            </svg>
          }
        />
      </div>
      {changed && pick === 'client' ? (
        <div className="sw-more">
          <label className="field">
            <span className="label">
              Company name <span className="muted">(optional)</span>
            </span>
            <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} maxLength={80} placeholder="e.g. Northwind Studio" />
            <span className="hint">Used on receipts. Professionals do not see it. Your professional profile stays as it is.</span>
          </label>
          <button
            type="button"
            className="btn btn-ink btn-sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const r = await chooseSideAction({ side: 'client', kind: company.trim() ? 'Company or enterprise' : 'Individual', company });
              setBusy(false);
              setMsg(r.ok ? 'Switched to client. You can switch back at any time.' : r.error);
              if (r.ok) router.refresh();
            }}
          >
            {busy ? 'Switching…' : 'Switch to client'}
          </button>
        </div>
      ) : null}
      {changed && pick === 'pro' ? (
        <div className="sw-more">
          <p className="small muted">Pick the roles you work as, then your professional profile goes for a quick review.</p>
          <a className="btn btn-ink btn-sm" href="/tables?start=1&as=pro">
            Switch to professional
          </a>
        </div>
      ) : null}
      {msg ? (
        <span className="tiny" role="status">
          {msg}
        </span>
      ) : null}
    </div>
  );
}

export function TaxForm({ info, countries }: { info: { form: string; name: string; address: string; country: string; last4: string; signedAt: string | null }; countries: [string, string][] }) {
  const router = useRouter();
  const [country, setCountry] = useState(info.country);
  const [name, setName] = useState(info.name);
  const [address, setAddress] = useState(info.address);
  const [taxId, setTaxId] = useState('');
  const [certify, setCertify] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const form = country === 'US' ? 'W-9' : country ? 'W-8BEN' : '';
  return (
    <div className="stack" style={{ ['--gap' as string]: '10px' }}>
      {info.signedAt ? (
        <p className="notice notice-ok small">
          {info.form} on file for {info.name}, tax id ending {info.last4}, certified {info.signedAt.slice(0, 10)}. Payouts are not held for tax information.
        </p>
      ) : (
        <p className="notice notice-warn small">Payouts are on hold until you complete your tax information. It takes two minutes.</p>
      )}
      <p className="small muted">
        Like other large freelance marketplaces, MadeVisa collects a tax form before paying professionals. US citizens and residents certify a <b>W-9</b> (SSN, ITIN or EIN). Everyone else certifies a <b>W-8BEN</b> with the tax
        number from their country of residence. Your full number is stored encrypted and only the last 4 characters are shown. This is not tax advice: ask a tax adviser about your own situation.
      </p>
      <label className="field">
        <span className="label">Country of tax residence</span>
        <select className="select" value={country} onChange={(e) => setCountry(e.target.value)}>
          <option value="">Choose…</option>
          {countries.map(([c, n]) => (
            <option key={c} value={c}>
              {n}
            </option>
          ))}
        </select>
      </label>
      {form ? (
        <>
          <p className="small">
            Form: <b>{form}</b>
          </p>
          <label className="field">
            <span className="label">Legal name (as on your tax records, or your business name)</span>
            <input className="input" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">Permanent residence address</span>
            <input className="input" value={address} maxLength={300} onChange={(e) => setAddress(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">{form === 'W-9' ? 'SSN, ITIN or EIN (9 digits)' : 'Tax identification number in your country'}</span>
            <input className="input" value={taxId} maxLength={40} autoComplete="off" onChange={(e) => setTaxId(e.target.value)} placeholder={info.last4 ? `On file: ••••${info.last4} (enter again to change)` : ''} />
          </label>
          <label className="check">
            <input type="checkbox" checked={certify} onChange={(e) => setCertify(e.target.checked)} />
            <span>
              {form === 'W-9'
                ? 'Under penalties of perjury, I certify that the number shown is my correct taxpayer identification number and that I am a U.S. citizen or other U.S. person.'
                : 'I certify that I am the beneficial owner of the income, that I am not a U.S. person, and that the information above is correct.'}
            </span>
          </label>
          <button
            type="button"
            className="btn btn-ember"
            disabled={busy || !certify || !taxId.trim()}
            onClick={async () => {
              setBusy(true);
              const r = await saveTaxAction({ name, address, country, taxId, certify });
              setBusy(false);
              setMsg(r.ok ? `${r.form} saved.` : r.error);
              if (r.ok) {
                setTaxId('');
                setCertify(false);
                router.refresh();
              }
            }}
            style={{ alignSelf: 'flex-start' }}
          >
            Sign and save {form}
          </button>
        </>
      ) : null}
      {msg ? <span className="small" role="status">{msg}</span> : null}
    </div>
  );
}
