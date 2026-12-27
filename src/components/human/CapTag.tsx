'use client';
// An interactive capability tag: click to open its definition, how AI and people share the work, and other jobs
// where it matters. Loads on demand from /api/human/capabilities/:id.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { HxIcon } from './HxIcon.tsx';

interface Detail {
  id: string;
  name: string;
  definition: string;
  familyName: string;
  color: string;
  icon: string;
  basisLabel: string;
  basisText: { label: string; ai: string; human: string };
  family: { why: string };
  roles: { id: number; title: string; industry: string; importance: string }[];
  totalRoles: number;
}

export function CapTag({ id, name, importance, note }: { id: string; name: string; importance?: 'essential' | 'valuable' | 'complementary'; note?: string }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<Detail | null>(null);
  const [err, setErr] = useState('');
  const close = useRef<HTMLButtonElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    close.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    if (!d && !err)
      fetch(`/api/human/capabilities/${id}`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
        .then(setD)
        .catch(() => setErr('Could not load this capability. Try again.'));
    return () => window.removeEventListener('keydown', onKey);
  }, [open, id, d, err]);
  return (
    <>
      <button ref={back} type="button" className={`ha-tag ${importance ?? ''}`} onClick={() => setOpen(true)} title={note} aria-haspopup="dialog">
        {name}
        <HxIcon name="info" size={13} />
      </button>
      {open ? (
        <div
          className="ha-pop"
          role="dialog"
          aria-modal="true"
          aria-label={name}
          onClick={() => {
            setOpen(false);
            back.current?.focus();
          }}
        >
          <div className="ha-pop-box" onClick={(e) => e.stopPropagation()}>
            <div className="ha-pop-head">
              <span className="ha-fico" style={{ ['--fc' as string]: d?.color ?? '#495057' }}>
                <HxIcon name={d?.icon ?? 'compass'} size={16} />
              </span>
              <div style={{ flex: 1 }}>
                <h3>{name}</h3>
                {d ? <p className="ha-muted" style={{ margin: 0 }}>{d.familyName}</p> : null}
              </div>
              <button
                ref={close}
                type="button"
                className="ha-close"
                onClick={() => {
                  setOpen(false);
                  back.current?.focus();
                }}
                aria-label="Close"
              >
                <HxIcon name="x" size={16} />
              </button>
            </div>
            {err ? <p className="ha-error">{err}</p> : null}
            {!d && !err ? <div className="ha-skel" style={{ height: 120 }} /> : null}
            {d ? (
              <>
                <p style={{ margin: 0 }}>{d.definition}</p>
                {note ? <p className="ha-muted" style={{ margin: 0 }}>In this role: {note}</p> : null}
                <div className="ha-box" style={{ display: 'grid', gap: 6 }}>
                  <span className="ha-pill ember" style={{ justifySelf: 'start' }}>{d.basisText.label}</span>
                  <p className="ha-muted" style={{ margin: 0 }}>
                    <b>Where AI helps:</b> {d.basisText.ai}
                  </p>
                  <p className="ha-muted" style={{ margin: 0 }}>
                    <b>Why people stay involved:</b> {d.basisText.human}
                  </p>
                </div>
                {d.roles.length ? (
                  <div>
                    <p className="ha-h3" style={{ marginBottom: 8 }}>Other jobs where it matters</p>
                    <ul className="ha-mini-roles">
                      {d.roles.slice(0, 6).map((r) => (
                        <li key={r.id}>
                          <Link href={`/human-jobs?role=${r.id}`}>
                            <b>{r.title}</b>
                            <span>
                              {r.industry} · {r.importance}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <Link className="ha-link" href={`/human-jobs/capabilities/${d.id}`}>
                  Full profile{d.totalRoles ? ` and all ${d.totalRoles} roles` : ''} <HxIcon name="arrowRight" size={14} />
                </Link>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </>
  );
}
