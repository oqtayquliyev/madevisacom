'use client';
// The task list of a table. Everyone who can see the table sees the tasks; the client adds, assigns, pays and removes
// them; the person on a task can move it between to do, doing and review. Planned payments are only shown to the
// client and to the person the task belongs to.
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { addTaskAction, updateTaskAction, deleteTaskAction } from '@/app/actions/workspace.ts';
import { ROLES, money, type RoleKey } from '@/lib/roles.ts';

export interface BoardTask {
  id: string;
  title: string;
  details: string;
  due: string | null;
  cents: number;
  status: 'todo' | 'doing' | 'review' | 'done';
  seatId: string | null;
}
export interface BoardSeat {
  id: string;
  role: RoleKey;
  who: string | null;
  /** Specialised seat title, when the seat has one. */
  name?: string;
}

const LABEL: Record<BoardTask['status'], string> = { todo: 'To do', doing: 'Doing', review: 'In review', done: 'Done' };

function dollarsToCents(v: string): number | null {
  const s = v.trim().replace(/^\$/, '');
  if (!s) return 0;
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export function TaskBoard({ productId, back, canManage, seats, tasks, mySeatId }: { productId: string; back: string; canManage: boolean; seats: BoardSeat[]; tasks: BoardTask[]; mySeatId: string | null }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', details: '', due: '', seatId: '', pay: '' });
  const seatName = (id: string | null) => {
    if (!id) return 'Nobody yet';
    const s = seats.find((x) => x.id === id);
    return s ? `${s.name || ROLES[s.role]?.name || s.role}${s.who ? ` · ${s.who}` : ''}` : 'Nobody yet';
  };
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    start(async () => {
      setError(null);
      const r = await fn();
      if (!r.ok) setError(r.error ?? 'That did not work.');
      else {
        after?.();
        router.refresh();
      }
    });
  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const cents = dollarsToCents(form.pay);
    if (cents === null) return setError('Write the payment as dollars, like 25 or 25.50. You can leave it empty and set it later.');
    run(
      () => addTaskAction(productId, { title: form.title, details: form.details, dueAt: form.due, seatId: form.seatId || null, rewardCents: cents }, back),
      () => setForm({ title: '', details: '', due: '', seatId: '', pay: '' }),
    );
  };
  return (
    <div className="stack" style={{ ['--gap' as string]: '12px' }}>
      {tasks.length === 0 ? <p className="small muted">{canManage ? 'No extra tasks yet. Add the first one below: a task can be handed to a seat and paid later.' : 'The client has not added extra tasks yet.'}</p> : null}
      <ul className="tk-list">
        {tasks.map((t) => {
          const mine = Boolean(mySeatId && t.seatId === mySeatId);
          const canMove = canManage || mine;
          return (
            <li key={t.id} className={`tk tk-${t.status}`}>
              <div className="tk-main">
                <b>{t.title}</b>
                {t.details ? <span className="small muted">{t.details}</span> : null}
                <span className="tiny muted">
                  {seatName(t.seatId)}
                  {t.due ? ` · due ${t.due}` : ''}
                  {(canManage || mine) && t.cents > 0 ? ` · planned ${money(t.cents)}` : ''}
                </span>
              </div>
              {canMove ? (
                <div className="tk-chips" role="radiogroup" aria-label={`Status of ${t.title}`}>
                  {(['todo', 'doing', 'review', 'done'] as const)
                    .filter((st) => canManage || st !== 'done' || t.status === 'done')
                    .map((st) => (
                      <button
                        key={st}
                        type="button"
                        role="radio"
                        aria-checked={t.status === st}
                        className={`tk-chip tk-chip-${st}${t.status === st ? ' on' : ''}`}
                        disabled={pending || t.status === st}
                        onClick={() => run(() => updateTaskAction(t.id, { status: st }, back))}
                      >
                        {LABEL[st]}
                      </button>
                    ))}
                </div>
              ) : (
                <span className={`tk-chip tk-chip-${t.status} on`}>{LABEL[t.status]}</span>
              )}
              {canManage ? (
                <details className="tk-edit">
                  <summary className="small strong">Edit</summary>
                  <div className="tk-edit-body">
                    <label className="field">
                      <span className="label">Seat</span>
                      <select className="input" defaultValue={t.seatId ?? ''} disabled={pending} onChange={(e) => run(() => updateTaskAction(t.id, { seatId: e.target.value || null }, back))}>
                        <option value="">Nobody yet</option>
                        {seats.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name || ROLES[s.role]?.name || s.role}
                            {s.who ? ` · ${s.who}` : ' · open'}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span className="label">Planned payment ($)</span>
                      <input
                        className="input"
                        inputMode="decimal"
                        defaultValue={t.cents ? String(t.cents / 100) : ''}
                        placeholder="Set it later"
                        onBlur={(e) => {
                          const c = dollarsToCents(e.target.value);
                          if (c === null) return setError('Write the payment as dollars, like 25 or 25.50.');
                          if (c !== t.cents) run(() => updateTaskAction(t.id, { rewardCents: c }, back));
                        }}
                      />
                    </label>
                    <label className="field">
                      <span className="label">Due date</span>
                      <input className="input" type="date" defaultValue={t.due ?? ''} onBlur={(e) => e.target.value !== (t.due ?? '') && run(() => updateTaskAction(t.id, { dueAt: e.target.value }, back))} />
                    </label>
                    <button type="button" className="btn btn-ghost btn-sm btn-danger" disabled={pending} onClick={() => run(() => deleteTaskAction(t.id, back))}>
                      Remove task
                    </button>
                  </div>
                </details>
              ) : null}
            </li>
          );
        })}
      </ul>
      {error ? (
        <p className="notice notice-bad small" role="alert">
          {error}
        </p>
      ) : null}
      {canManage ? (
        <form className="card card-tight stack" style={{ ['--gap' as string]: '10px' }} onSubmit={add}>
          <b className="small">Add a task</b>
          <input className="input" required minLength={2} maxLength={80} placeholder="What needs doing? e.g. Write the launch email" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Task title" />
          <textarea className="input" maxLength={400} rows={2} placeholder="Details (optional)" value={form.details} onChange={(e) => setForm({ ...form, details: e.target.value })} aria-label="Task details" />
          <div className="tk-row">
            <select className="input" value={form.seatId} onChange={(e) => setForm({ ...form, seatId: e.target.value })} aria-label="Give it to a seat">
              <option value="">Give it to… (later)</option>
              {seats.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name || ROLES[s.role]?.name || s.role}
                  {s.who ? ` · ${s.who}` : ' · open'}
                </option>
              ))}
            </select>
            <input className="input" type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} aria-label="Due date" />
            <input className="input" inputMode="decimal" placeholder="Pay $ (later is fine)" value={form.pay} onChange={(e) => setForm({ ...form, pay: e.target.value })} aria-label="Planned payment in dollars" />
          </div>
          <button className="btn btn-ember btn-sm" type="submit" disabled={pending}>
            {pending ? 'Saving…' : 'Add task'}
          </button>
          <p className="tiny muted">The planned payment is an agreement between you and the person on the task. It is not held by MadeVisa like the funded seats are.</p>
        </form>
      ) : null}
    </div>
  );
}
