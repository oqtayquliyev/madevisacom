'use client';
// Honest loading for pages that stream in parts. Each part ends with <Ready id="…" />; the card shows which part
// is being prepared and a percentage that only reaches 100 when every part has arrived, and the page is revealed
// at that same moment (no waiting after 100). While a part is still coming, the bar creeps forward slowly but
// never past that part's share, so the number stays truthful.
import { createContext, useContext, useEffect, useRef, useState } from 'react';

type Step = { id: string; label: string };
const Ctx = createContext<(id: string) => void>(() => undefined);

export function Ready({ id }: { id: string }) {
  const mark = useContext(Ctx);
  useEffect(() => mark(id), [id, mark]);
  return null;
}

export function LoadCard({ title, steps, done: doneList, pct }: { title: string; steps: Step[]; done: string[]; pct: number }) {
  const done = new Set(doneList);
  const current = steps.find((s) => !done.has(s.id));
  return (
    <div className="lg-card" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)} aria-label={`${title}: ${Math.round(pct)}%`}>
      <div className="lg-top">
        <span className="lg-dot" aria-hidden="true" />
        <span className="lg-t">
          {current ? current.label : 'Ready'}
          <i>…</i>
        </span>
        <b className="lg-pct">{Math.round(pct)}%</b>
      </div>
      <div className="lg-bar" aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <ol className="lg-steps">
        {steps.map((s) => (
          <li key={s.id} className={done.has(s.id) ? 'ok' : s.id === current?.id ? 'now' : ''}>
            <span aria-hidden="true">{done.has(s.id) ? '✓' : ''}</span>
            {s.label}
          </li>
        ))}
      </ol>
      <p className="lg-sub">{title}</p>
    </div>
  );
}

export function LoadGate({ title, steps, children, start = 6 }: { title: string; steps: Step[]; children: React.ReactNode; start?: number }) {
  const [done, setDone] = useState<Set<string>>(() => new Set());
  const [pct, setPct] = useState(start);
  const t0 = useRef(Date.now());
  const all = steps.every((s) => done.has(s.id));
  const [open, setOpen] = useState(false);
  const mark = useRef((id: string) => setDone((d) => (d.has(id) ? d : new Set(d).add(id)))).current;

  // Each finished part restarts the creep for the next one.
  useEffect(() => {
    t0.current = Date.now();
  }, [done.size]);

  // Smooth, truthful progress: completed parts count fully; the part in progress creeps up to 85% of its share.
  useEffect(() => {
    if (all) {
      setPct(100);
      setOpen(true);
      return;
    }
    const share = (100 - start) / steps.length;
    const tick = setInterval(() => {
      const n = steps.filter((s) => done.has(s.id)).length;
      const base = start + n * share;
      const elapsed = (Date.now() - t0.current) / 1000;
      const creep = share * 0.85 * (1 - Math.exp(-elapsed / 2.2));
      setPct((p) => Math.max(p, Math.min(base + creep, base + share * 0.85)));
    }, 120);
    return () => clearInterval(tick);
  }, [all, done, steps, start]);

  // Never keep anyone behind the card: after 20 s show whatever has arrived (each part shows its own retry).
  useEffect(() => {
    const t = setTimeout(() => setOpen(true), 20_000);
    return () => clearTimeout(t);
  }, []);

  return (
    <Ctx.Provider value={mark}>
      {open ? null : <LoadCard title={title} steps={steps} done={[...done]} pct={pct} />}
      <div className={open ? 'lg-in' : 'lg-hold'} aria-hidden={!open}>
        {children}
      </div>
    </Ctx.Provider>
  );
}
