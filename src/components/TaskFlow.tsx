'use client';
// Task flow under the table: the client decides who starts. Pick people (several can work at the same time), or
// spin the bottle when unsure: it lands on one seated person and puts them to work. When nobody is seated yet, the
// bottle picks an open role and promotes it as a vacancy. Open roles can also be promoted by hand.
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { startManyAction, spinStartAction, setWorkingAction, promoteSeatAction } from '@/app/actions/workspaceTable.ts';

export type FlowSeat = { id: string; name: string; person: string | null; status: string; working: boolean; promoted: boolean };

const LIVE = ['taken', 'revision', 'submitted'];

export function TaskFlow({ productId, isOwner, seats, order }: { productId: string; isOwner: boolean; seats: FlowSeat[]; order: 'parallel' | 'sequential' }) {
  const router = useRouter();
  const [mode, setMode] = useState<'choose' | 'spin'>('choose');
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [lit, setLit] = useState<string | null>(null);
  const working = seats.filter((s) => s.working && LIVE.includes(s.status));
  const ready = seats.filter((s) => !s.working && s.person && LIVE.includes(s.status));
  const open = seats.filter((s) => s.status === 'open');

  const act = async (fn: () => Promise<{ ok: boolean; error?: string }>, ok?: string) => {
    setBusy(true);
    setMsg('');
    const r = await fn();
    setBusy(false);
    setMsg(r.ok ? (ok ?? '') : (r.error ?? 'Something went wrong.'));
    if (r.ok) router.refresh();
  };

  const spin = async () => {
    const pool = ready.length ? ready : open;
    if (!pool.length) return setMsg('Everyone seated is already working, and no role is open.');
    setBusy(true);
    setMsg('');
    // A short visual spin over the candidates; the server makes the real (random) pick.
    for (let k = 0; k < 14; k++) {
      setLit(pool[k % pool.length].id);
      await new Promise((r) => setTimeout(r, 60 + k * 14));
    }
    const r = await spinStartAction(productId);
    setBusy(false);
    if (!r.ok) {
      setLit(null);
      return setMsg(r.error);
    }
    setLit(r.seatId);
    const hit = seats.find((x) => x.id === r.seatId);
    setMsg(r.kind === 'started' ? `The bottle chose ${hit?.person ?? 'someone'} (${hit?.name}). They are working now.` : `Nobody is seated yet, so the bottle chose the ${hit?.name} role to fill first. It is now listed on Promoted vacancies.`);
    router.refresh();
  };

  return (
    <section className="flow" aria-labelledby="flow-title">
      <div className="flow-head">
        <h2 id="flow-title" className="h3">
          Task flow
        </h2>
        <span className="flow-note">{order === 'sequential' ? 'Ordered: roles normally start one after another.' : 'Parallel: several roles can work at the same time.'}</span>
      </div>
      <div className="flow-working">
        <span className="flow-dot" aria-hidden />
        {working.length ? (
          <span>
            <b>Working now:</b> {working.map((w) => `${w.person} (${w.name})`).join(', ')}
          </span>
        ) : (
          <span>Nobody has been put to work yet.</span>
        )}
      </div>

      {isOwner ? (
        <>
          <div className="flow-modes" role="tablist" aria-label="How to start">
            <button type="button" role="tab" aria-selected={mode === 'choose'} className={mode === 'choose' ? 'on' : ''} onClick={() => setMode('choose')}>
              I choose who starts
            </button>
            <button type="button" role="tab" aria-selected={mode === 'spin'} className={mode === 'spin' ? 'on' : ''} onClick={() => setMode('spin')}>
              Spin the bottle
            </button>
          </div>
          {mode === 'choose' ? (
            <div className="flow-body">
              {ready.length === 0 && working.length === 0 ? <p className="small muted">Nobody is seated yet. Promote open roles below, or wait for people to take a seat.</p> : null}
              <ul className="flow-list">
                {seats
                  .filter((x) => x.person && LIVE.includes(x.status))
                  .map((x) => (
                    <li key={x.id} className={x.working ? 'is-working' : ''}>
                      {x.working ? (
                        <>
                          <span className="flow-check on" aria-hidden>
                            ✓
                          </span>
                          <span className="flow-t">
                            <b>{x.person}</b> · {x.name}
                          </span>
                          <button type="button" className="btn btn-sm btn-ghost" disabled={busy} onClick={() => act(() => setWorkingAction(x.id, false), 'Paused.')}>
                            Pause
                          </button>
                        </>
                      ) : (
                        <label className="flow-pick">
                          <input type="checkbox" checked={picked.includes(x.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, x.id] : p.filter((y) => y !== x.id)))} />
                          <span className="flow-t">
                            <b>{x.person}</b> · {x.name}
                          </span>
                        </label>
                      )}
                    </li>
                  ))}
              </ul>
              {ready.length ? (
                <button type="button" className="btn btn-ember btn-sm" disabled={busy || !picked.length} onClick={() => act(() => startManyAction(productId, picked).then((r) => (setPicked([]), r)), 'Started. They are notified and shown in green.')}>
                  Start {picked.length > 1 ? `these ${picked.length}` : 'selected'}
                </button>
              ) : null}
            </div>
          ) : (
            <div className="flow-body">
              <p className="small muted">Not sure who should go first? The bottle picks one seated person at random and puts them to work. If nobody is seated yet, it picks an open role to fill first.</p>
              <ul className="flow-spin">
                {(ready.length ? ready : open).map((x) => (
                  <li key={x.id} className={lit === x.id ? 'lit' : ''}>
                    {x.person ? <b>{x.person}</b> : <b>Open role</b>} <span>{x.name}</span>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn btn-ink btn-sm" disabled={busy || (!ready.length && !open.length)} onClick={spin}>
                {busy ? 'Spinning…' : 'Spin the bottle'}
              </button>
            </div>
          )}

          {open.length ? (
            <div className="flow-body">
              <span className="label small">Open roles</span>
              <ul className="flow-list">
                {open.map((x) => (
                  <li key={x.id}>
                    <span className="flow-t">
                      <b>{x.name}</b> · {x.promoted ? 'listed on Promoted vacancies' : 'not promoted'}
                    </span>
                    <button type="button" className="btn btn-sm" disabled={busy} onClick={() => act(() => promoteSeatAction(x.id, !x.promoted), x.promoted ? 'No longer promoted.' : 'Promoted: the role is listed on the Promoted vacancies page.')}>
                      {x.promoted ? 'Stop promoting' : 'Promote vacancy'}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </>
      ) : null}
      {msg ? (
        <p className="small" role="status" style={{ marginTop: 8 }}>
          {msg}
        </p>
      ) : null}
    </section>
  );
}
