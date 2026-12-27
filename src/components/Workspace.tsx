'use client';
import { PayTrust, CheckoutPopup } from './PayTrust.tsx';
// The table workspace in the browser: the board (who works now, who worked before, who replaced whom, start order),
// the private table channel, meetings with a built-in voice room, milestones from either side, and time logs.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Board, Milestone, Meeting, TimeEntry } from '@/lib/workspace.ts';
import {
  setWorkingAction, spinStartAction, reorderSeatsAction, removeFromSeatAction, addSeatAction, removeOpenSeatAction, logTimeAction, decideTimeAction,
  deleteTimeAction, addMilestoneAction, moveMilestoneAction, scheduleMeetingAction, cancelMeetingAction, payMilestoneAction,
} from '@/app/actions/workspaceTable.ts';
import { startVoice, voiceSupported, type Voice, type VoiceState } from '@/components/voiceClient.ts';
import { TableChat } from './TableChat.tsx';
import s from './Workspace.module.css';

export type WorkspaceProps = {
  productId: string;
  productName: string;
  me: { id: string; name: string; handle: string };
  isOwner: boolean;
  canEditRoles: boolean;
  canAddRoles?: boolean;
  paidProject?: boolean;
  member: boolean;
  board: Board;
  mySeat: { id: string; name: string; pricing: 'fixed' | 'hourly'; rateCents: number | null; capCents: number; status: string } | null;
  time: TimeEntry[];
  milestones: Milestone[];
  meetings: Meeting[];
  specs: string[];
  /** Link back to the project page, shown as the first tab. */
  tableHref?: string;
  pay?: { feePct: number; ready: boolean; admin: boolean; open: boolean };
};

type Tab = 'board' | 'chat' | 'meetings' | 'milestones' | 'time';
const usd = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const hm = (m: number) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
const when = (iso: string) => iso.slice(0, 16).replace('T', ' ');
const OUTCOME: Record<string, string> = { active: 'working now', approved: 'finished · approved', rejected: 'finished · rejected', left: 'left', lapsed: 'hold ran out', removed: 'replaced by the client' };

function useAct() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const run = useCallback(
    async (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) => {
      setBusy(true);
      setErr('');
      try {
        const r = await fn();
        if (!r.ok) setErr(r.error ?? 'Something went wrong.');
        else {
          after?.();
          router.refresh();
        }
      } catch {
        setErr('Something went wrong. Try again.');
      } finally {
        setBusy(false);
      }
    },
    [router],
  );
  return { busy, err, run, setErr };
}

// ---------- board ----------

function BoardView({ p }: { p: WorkspaceProps }) {
  const { busy, err, run } = useAct();
  const [replacing, setReplacing] = useState<string | null>(null);
  const [why, setWhy] = useState('');
  const seats = p.board.seats;
  const move = (i: number, d: number) => {
    const ids = seats.map((x) => x.id);
    const j = i + d;
    if (j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j], ids[i]];
    run(() => reorderSeatsAction(p.productId, ids));
  };
  return (
    <div>
      <div className={s.mothBar}>
        <span className={s.mothDot} aria-hidden />
        <div>
          <b>Who is working now?</b>{' '}
          {p.board.mothName ? (
            <>
              <span className={s.mothName}>{p.board.mothName}</span> {p.board.workingIds.length > 1 ? 'are' : 'is'} working (shown in green).
            </>
          ) : p.board.workOrder === 'parallel' ? (
            'Everyone seated works at the same time. The client can put one person to work first.'
          ) : (
            'Nobody is working right now: the next seat in the order is open or waiting.'
          )}
          <span className={s.hint}>
            {p.board.workOrder === 'sequential' ? 'Ordered table: seats start one after another, in the order below.' : 'Parallel table: the order below is the suggested start order.'}
            {p.isOwner ? ' Use the arrows to rearrange, "Start working" to put people to work (several at once is fine), or spin the bottle when you are not sure who should start.' : ''}
          </span>
          {p.isOwner ? (
            <button type="button" className={s.spin} disabled={busy} onClick={() => run(() => spinStartAction(p.productId))}>
              Spin the bottle
            </button>
          ) : null}
        </div>
      </div>
      {err && <p className={s.err} role="alert">{err}</p>}
      <ol className={s.board}>
        {seats.map((x, i) => (
          <li key={x.id} className={`${s.seat} ${x.isMoth ? s.seatMoth : ''}`}>
            <div className={s.seatHead}>
              <span className={s.order}>{i + 1}</span>
              <div className={s.seatTitle}>
                <b>{x.name}</b>
                <span className={s.meta}>
                  {x.pricing === 'hourly' && x.hourlyRateCents ? `${usd(x.hourlyRateCents)}/h · cap ${usd(x.rewardCents)}` : `${usd(x.rewardCents)} fixed`} · {x.status}
                  {x.milestonesDone ? ` · ${x.milestonesDone} milestone${x.milestonesDone > 1 ? 's' : ''} approved` : ''}
                </span>
              </div>
              {x.isMoth && <span className={s.mothTag}>working now</span>}
              {p.isOwner && (
                <div className={s.seatCtl}>
                  <button type="button" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`Move ${x.name} earlier`}>↑</button>
                  <button type="button" disabled={busy || i === seats.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${x.name} later`}>↓</button>
                </div>
              )}
            </div>
            <div className={s.people}>
              {x.current ? (
                <div className={s.person}>
                  <span className={x.current.outcome === 'active' ? s.now : s.done}>{x.current.outcome === 'active' ? (x.status === 'submitted' ? 'Submitted' : 'On the task') : x.current.outcome === 'approved' ? 'Finished' : 'Ended'}</span> <b>{x.current.name}</b>
                  {x.current.handle && <span className={s.meta}> @{x.current.handle}</span>}
                  <span className={s.meta}> · {x.current.endedAt ? `${when(x.current.startedAt)} → ${when(x.current.endedAt)}` : `since ${when(x.current.startedAt)}`} · {hm(x.current.minutes)} logged</span>
                  {p.isOwner && (
                    <span className={s.inlineCtl}>
                      {!x.isMoth && ['taken', 'revision', 'submitted'].includes(x.status) && (
                        <button type="button" className={s.small} disabled={busy} onClick={() => run(() => setWorkingAction(x.id, true))}>Start working</button>
                      )}
                      {x.isMoth && <button type="button" className={s.small} disabled={busy} onClick={() => run(() => setWorkingAction(x.id, false))}>Pause</button>}
                      {['taken', 'revision'].includes(x.status) && <button type="button" className={`${s.small} ${s.danger}`} disabled={busy} onClick={() => { setReplacing(x.id); setWhy(''); }}>Replace…</button>}
                    </span>
                  )}
                </div>
              ) : (
                <div className={s.person}>
                  <span className={s.open}>Open seat</span>
                  {p.isOwner && p.canEditRoles && x.status === 'open' && (
                    <button type="button" className={`${s.small} ${s.danger}`} disabled={busy} onClick={() => run(() => removeOpenSeatAction(x.id))}>Remove role</button>
                  )}
                </div>
              )}
              {replacing === x.id && (
                <div className={s.replace}>
                  <label>
                    Why are you replacing them? They will see this.
                    <input value={why} onChange={(e) => setWhy(e.target.value)} placeholder="e.g. No progress for three days, need someone who can start today" />
                  </label>
                  <button type="button" disabled={busy || why.trim().length < 10} onClick={() => run(() => removeFromSeatAction(x.id, why), () => setReplacing(null))}>Open the seat for someone else</button>
                  <button type="button" className={s.linkBtn} onClick={() => setReplacing(null)}>Cancel</button>
                </div>
              )}
              {x.previous.length > 0 && (
                <details className={s.prev}>
                  <summary>Previous contributors ({x.previous.length})</summary>
                  <ul>
                    {x.previous.map((h, k) => (
                      <li key={k}>
                        <b>{h.name}</b> · {OUTCOME[h.outcome] ?? h.outcome} · {when(h.startedAt)}
                        {h.endedAt ? ` → ${when(h.endedAt)}` : ''}
                        {h.minutes ? ` · ${hm(h.minutes)} logged` : ''}
                        {h.replacedBy ? ` · then ${h.replacedBy} took over` : ''}
                      </li>
                    ))}
                  </ul>
                </details>
              )}
            </div>
          </li>
        ))}
      </ol>
      {p.isOwner && (p.canAddRoles ?? p.canEditRoles) && <AddRole p={p} />}
      {p.isOwner && !(p.canAddRoles ?? p.canEditRoles) && <p className={s.hint}>This project is closed, so its roles are fixed. Duplicate it to start a follow-up.</p>}
    </div>
  );
}

export function RolePickerInput({ value, onChange, specs, id, placeholder }: { value: string; onChange: (v: string) => void; specs: string[]; id: string; placeholder?: string }) {
  return (
    <>
      <input list={`${id}-specs`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder ?? 'Search the role market or type your own, e.g. Registered Nurse, Brand Strategist'} maxLength={70} />
      <datalist id={`${id}-specs`}>
        {specs.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
    </>
  );
}

function AddRole({ p }: { p: WorkspaceProps }) {
  const { busy, err, run } = useAct();
  const [label, setLabel] = useState('');
  const [pricing, setPricing] = useState<'fixed' | 'hourly'>('fixed');
  const [price, setPrice] = useState('50');
  const [rate, setRate] = useState('40');
  const [hours, setHours] = useState('5');
  const cap = Math.round(Number(rate || 0) * 100 * Number(hours || 0));
  return (
    <div className={s.addRole}>
      <h4>Add a role</h4>
      <p className={s.hint}>
        {p.paidProject
          ? 'A new role is not free: its price (plus the service fee) is added to your balance. Pay it from the project page so the professional’s pay is held.'
          : 'Any number of roles. Pick one from the role market, or type a role unique to your project.'}
      </p>
      <div className={s.formRow}>
        <label className={s.grow}>
          Role
          <RolePickerInput id="addrole" value={label} onChange={setLabel} specs={p.specs} />
        </label>
        <label>
          Pricing
          <select value={pricing} onChange={(e) => setPricing(e.target.value as 'fixed' | 'hourly')}>
            <option value="fixed">Fixed price</option>
            <option value="hourly">Hourly</option>
          </select>
        </label>
        {pricing === 'fixed' ? (
          <label>
            Price ($)
            <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </label>
        ) : (
          <>
            <label>
              Rate ($/h)
              <input inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} />
            </label>
            <label>
              Max hours
              <input inputMode="decimal" value={hours} onChange={(e) => setHours(e.target.value)} />
            </label>
          </>
        )}
        <button
          type="button"
          disabled={busy || label.trim().length < 2}
          onClick={() =>
            run(
              () => addSeatAction(p.productId, pricing === 'fixed' ? { label, rewardCents: Math.round(Number(price) * 100) } : { label, pricing: 'hourly', hourlyRateCents: Math.round(Number(rate) * 100), maxHours: Number(hours) }),
              () => setLabel(''),
            )
          }
        >
          Add role
        </button>
      </div>
      {pricing === 'hourly' && <p className={s.hint}>Budget cap: {usd(cap)}. The professional is paid for the time they log, up to the cap. Unused budget comes back to you as credit.</p>}
      {err && <p className={s.err} role="alert">{err}</p>}
    </div>
  );
}

// ---------- chat ----------

function ChatView({ p }: { p: WorkspaceProps }) {
  const contrib = useMemo(() => {
    const m: Record<string, string> = {};
    for (const seat of p.board.seats) {
      if (seat.current) m[seat.current.userId] = `${seat.isMoth ? 'working now' : seat.status}${seat.current.minutes ? ` · ${hm(seat.current.minutes)}` : ''}${seat.milestonesDone ? ` · ${seat.milestonesDone} milestones` : ''}`;
      for (const h of seat.previous) if (!m[h.userId]) m[h.userId] = OUTCOME[h.outcome] ?? h.outcome;
    }
    return m;
  }, [p.board]);
  return <TableChat productId={p.productId} contributions={contrib} />;
}

// ---------- meetings ----------

function VoiceRoom({ room, me }: { room: string; me: string }) {
  const [state, setState] = useState<VoiceState | null>(null);
  const v = useRef<Voice | null>(null);
  useEffect(() => () => v.current?.stop(), []);
  if (!voiceSupported()) return <p className={s.hint}>Your browser does not support the built-in voice room. Use a meeting link instead.</p>;
  if (!state || state.status === 'closed')
    return (
      <button type="button" className={s.join} onClick={() => { v.current = startVoice(room, me, setState); }}>
        Join the voice room
      </button>
    );
  return (
    <div className={s.voice}>
      <p>
        <b>{state.status === 'live' ? 'You are in the voice room' : state.status === 'error' ? 'Microphone problem' : state.status === 'listen' ? 'Listening only (no microphone)' : 'Connecting…'}</b>
        {state.error ? ` · ${state.error}` : ''}
      </p>
      <ul>
        <li className={state.meSpeaking ? s.speaking : ''}>You{state.micMuted ? ' (muted)' : ''}</li>
        {state.peers.map((x) => (
          <li key={x.handle} className={x.speaking ? s.speaking : ''}>
            {x.name}
            {x.muted ? ' (muted)' : ''}
            {x.connected ? '' : ' · connecting'}
          </li>
        ))}
      </ul>
      <div className={s.formRow}>
        <button type="button" onClick={() => v.current?.setMuted(!state.micMuted)}>{state.micMuted ? 'Unmute' : 'Mute'}</button>
        <button type="button" onClick={() => v.current?.setDeafened(!state.deafened)}>{state.deafened ? 'Hear others' : 'Silence others'}</button>
        <button type="button" className={s.danger} onClick={() => { v.current?.stop(); setState(null); }}>Leave</button>
      </div>
    </div>
  );
}

function MeetingsView({ p }: { p: WorkspaceProps }) {
  const { busy, err, run } = useAct();
  const [title, setTitle] = useState('Weekly check-in');
  const [start, setStart] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [link, setLink] = useState('');
  const [agenda, setAgenda] = useState('');
  const now = new Date().toISOString();
  const upcoming = p.meetings.filter((m) => !m.cancelled && new Date(new Date(m.startsAt).getTime() + m.minutes * 60_000).toISOString() >= now);
  const past = p.meetings.filter((m) => !upcoming.includes(m));
  return (
    <div className={s.cols}>
      <div>
        <h4>Live voice room</h4>
        <p className={s.hint}>Audio goes directly between the browsers of the client and the people seated at this table.</p>
        <VoiceRoom room={p.productId} me={p.me.handle} />
        <h4 style={{ marginTop: 20 }}>Upcoming</h4>
        {upcoming.length === 0 && <p className={s.hint}>No meetings scheduled.</p>}
        <ul className={s.list}>
          {upcoming.map((m) => (
            <li key={m.id}>
              <b>{m.title}</b> · {when(m.startsAt)} UTC · {m.minutes} min · by {m.by}
              {m.agenda && <p className={s.small2}>{m.agenda}</p>}
              <div className={s.formRow}>
                {m.link ? <a className={s.join} href={m.link} target="_blank" rel="noopener noreferrer nofollow">Open meeting link</a> : <span className={s.hint}>Meets in the voice room above.</span>}
                <button type="button" className={s.linkBtn} disabled={busy} onClick={() => run(() => cancelMeetingAction(m.id))}>Cancel</button>
              </div>
            </li>
          ))}
        </ul>
        {past.length > 0 && (
          <details className={s.prev}>
            <summary>Past and cancelled ({past.length})</summary>
            <ul>{past.map((m) => <li key={m.id}>{m.title} · {when(m.startsAt)} UTC{m.cancelled ? ' · cancelled' : ''}</li>)}</ul>
          </details>
        )}
      </div>
      <div className={s.card}>
        <h4>Schedule a meeting</h4>
        <label>Title<input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} /></label>
        <label>Starts (your local time)<input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></label>
        <label>Length (minutes)<input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} /></label>
        <label>Meeting link (optional, https://)<input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Leave empty to use the voice room" /></label>
        <label>Agenda<textarea rows={3} value={agenda} maxLength={800} onChange={(e) => setAgenda(e.target.value)} /></label>
        <button type="button" disabled={busy || !start} onClick={() => run(() => scheduleMeetingAction(p.productId, { title, startsAt: new Date(start).toISOString(), minutes, link, agenda }), () => setAgenda(''))}>Schedule and notify the table</button>
        {err && <p className={s.err} role="alert">{err}</p>}
      </div>
    </div>
  );
}

// ---------- milestones ----------

const MS_LABEL: Record<string, string> = { unpaid: 'Awaiting payment', proposed: 'Proposed', active: 'In progress', submitted: 'In review', approved: 'Approved', declined: 'Cancelled' };
const PRESETS = [25, 50, 100, 250, 500];

function MilestonesView({ p }: { p: WorkspaceProps }) {
  const { busy, err, run } = useAct();
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [due, setDue] = useState('');
  const [amount, setAmount] = useState('50');
  const [custom, setCustom] = useState(false);
  const liveSeats = p.board.seats.filter((x) => x.status !== 'approved' && x.status !== 'rejected');
  const [seat, setSeat] = useState(liveSeats[0]?.id ?? '');
  const [payErr, setPayErr] = useState('');
  const [paying, setPaying] = useState<string | null>(null);
  const canPropose = p.isOwner || Boolean(p.mySeat);
  const pay = p.pay ?? { feePct: 10, ready: false, admin: false, open: false };
  const cents = Math.round(Number(amount || 0) * 100);
  const fee = Math.round((cents * pay.feePct) / 100);
  const actions = (m: Milestone): [string, string][] => {
    const out: [string, string][] = [];
    if (p.isOwner && m.status === 'proposed' && !m.amountCents) out.push(['accept', 'Accept']);
    if (p.isOwner && (m.status === 'proposed' || m.status === 'unpaid')) out.push(['decline', m.status === 'unpaid' ? 'Remove' : 'Decline']);
    if (p.isOwner && m.status === 'submitted') out.push(['approve', 'Approve'], ['reopen', 'Send back']);
    if (p.isOwner && m.status === 'active') out.push(['decline', 'Cancel']);
    if (p.isOwner && m.status === 'declined' && !m.amountCents) out.push(['reopen', 'Reopen']);
    if (!p.isOwner && m.status === 'active' && (m.seatId === p.mySeat?.id || !m.seatId)) out.push(['submit', 'Mark as done']);
    return out;
  };
  const startPay = async (id: string, simulate: boolean) => {
    setPaying(id);
    setPayErr('');
    try {
      const r = await payMilestoneAction(id, simulate);
      if (!r.ok) setPayErr(r.error);
      else if (r.url) window.location.href = r.url;
      else window.location.reload();
    } catch {
      setPayErr('Could not start the payment.');
    } finally {
      setPaying(null);
    }
  };
  const payButtons = (id: string, total: number) => (
    <>
      {pay.ready ? (
        <button type="button" className={s.payBtn} disabled={paying === id} onClick={() => startPay(id, false)}>
          {paying === id ? 'Opening checkout…' : `Pay ${usd(total)}`}
        </button>
      ) : null}
      {pay.admin ? (
        <button type="button" className={s.small} disabled={paying === id} onClick={() => startPay(id, true)}>
          Test payment (admin)
        </button>
      ) : null}
      {!pay.ready && !pay.admin ? <span className={s.hint}>Payments are not set up yet.</span> : null}
    </>
  );
  return (
    <div className={s.cols}>
      <div>
        {p.milestones.length === 0 && <p className={s.hint}>No milestones yet. {p.isOwner ? 'Add a paid milestone for a role: the professional sees it once it is paid.' : 'The client adds paid milestones, or you propose one and the client pays for it.'}</p>}
        <ol className={s.list}>
          {p.milestones.map((m) => (
            <li key={m.id} className={s[`ms_${m.status}`]}>
              <div className={s.msHead}>
                <b>{m.title}</b>
                <span className={`${s.chip} ${s[`chip_${m.status}`] ?? ''}`}>{MS_LABEL[m.status] ?? m.status}</span>
              </div>
              <span className={s.meta}>
                {m.seatName ? `${m.seatName} · ` : 'Whole team · '}
                {m.side === 'client' ? 'set by the client' : `proposed by ${m.by}`}
                {m.dueAt ? ` · due ${m.dueAt.slice(0, 10)}` : ''}
                {m.amountCents ? ` · ${usd(m.amountCents)}${m.status === 'unpaid' || m.status === 'proposed' ? '' : ' paid'}` : ''}
              </span>
              {m.details && <p className={s.small2}>{m.details}</p>}
              {p.isOwner && (m.status === 'unpaid' || (m.status === 'proposed' && m.amountCents > 0)) ? (
                <p className={s.hint}>{m.status === 'unpaid' ? 'Hidden from the professional until it is paid.' : 'Pay it to accept. The amount is added to the seat’s pay.'}</p>
              ) : null}
              <div className={s.formRow}>
                {p.isOwner && (m.status === 'unpaid' || (m.status === 'proposed' && m.amountCents > 0)) ? payButtons(m.id, m.amountCents + Math.round((m.amountCents * pay.feePct) / 100)) : null}
                {actions(m).map(([a, t]) => (
                  <button key={a} type="button" className={s.small} disabled={busy} onClick={() => run(() => moveMilestoneAction(m.id, a))}>{t}</button>
                ))}
              </div>
            </li>
          ))}
        </ol>
        {err && <p className={s.err} role="alert">{err}</p>}
        {payErr && <p className={s.err} role="alert">{payErr}</p>}
      </div>
      {canPropose && (
        <div className={s.card}>
          <h4>{p.isOwner ? 'Add a paid milestone' : 'Propose a milestone'}</h4>
          {p.isOwner && !pay.open ? <p className={s.hint}>Fund the project first. Milestones are paid on running projects.</p> : null}
          <label>Title<input value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. First draft of the onboarding flow" /></label>
          <label>Details<textarea rows={3} value={details} maxLength={800} onChange={(e) => setDetails(e.target.value)} /></label>
          {p.isOwner && (
            <label>
              For
              <select value={seat} onChange={(e) => setSeat(e.target.value)}>
                {liveSeats.map((x) => <option key={x.id} value={x.id}>{x.name}{x.current ? ` · ${x.current.name}` : ' · open'}</option>)}
              </select>
            </label>
          )}
          <div>
            <span className={s.fieldLabel}>Amount{p.isOwner ? '' : ' (optional)'}</span>
            <div className={s.presets} role="radiogroup" aria-label="Amount">
              {PRESETS.map((v) => (
                <button key={v} type="button" role="radio" aria-checked={!custom && Number(amount) === v} className={!custom && Number(amount) === v ? s.presetOn : s.preset} onClick={() => { setCustom(false); setAmount(String(v)); }}>
                  ${v}
                </button>
              ))}
              <input
                className={custom ? s.presetInputOn : s.presetInput}
                inputMode="decimal"
                placeholder="Other $"
                value={custom ? amount : ''}
                onFocus={() => { setCustom(true); setAmount(''); }}
                onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                aria-label="Other amount in dollars"
              />
            </div>
            {p.isOwner && cents > 0 ? <p className={s.hint}>You pay {usd(cents + fee)} ({usd(cents)} + {pay.feePct}% service fee). The professional sees the milestone after payment.</p> : null}
          </div>
          <label>Due<input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <button
            type="button"
            disabled={busy || title.trim().length < 3 || (p.isOwner && (!seat || cents < 2500 || !pay.open))}
            onClick={() =>
              run(
                async () => {
                  const r = await addMilestoneAction(p.productId, { title, details, dueAt: due, amountCents: cents, seatId: p.isOwner ? seat : '' });
                  if (r.ok && r.needsPayment && (pay.ready || pay.admin)) {
                    if (pay.ready) await startPay(r.id, false);
                  }
                  return r;
                },
                () => { setTitle(''); setDetails(''); },
              )
            }
          >
            {p.isOwner ? (pay.ready ? `Continue to payment · ${usd(cents + fee)}` : 'Add milestone') : 'Send proposal to the client'}
          </button>
          {p.isOwner ? <PayTrust compact /> : null}
          {paying && pay.ready ? <CheckoutPopup amount={usd(cents + fee)} /> : null}
          <p className={s.hint}>{p.isOwner ? 'Paid milestones start at $25. Once paid, the amount is added to the seat’s pay and held until you approve the work.' : 'If you set an amount, the client pays it to accept your milestone.'}</p>
        </div>
      )}
    </div>
  );
}

// ---------- time ----------

function TimeView({ p }: { p: WorkspaceProps }) {
  const { busy, err, run } = useAct();
  const today = new Date().toISOString().slice(0, 10);
  const [h, setH] = useState('1');
  const [m, setM] = useState('0');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const mins = Math.round(Number(h || 0) * 60 + Number(m || 0));
  const mine = p.mySeat;
  const preview = mine?.rateCents ? Math.round((mins * mine.rateCents) / 60) : 0;
  const totals = useMemo(() => {
    const by = new Map<string, { name: string; minutes: number; cents: number }>();
    for (const e of p.time) {
      if (e.status === 'rejected') continue;
      const t = by.get(e.userId) ?? { name: e.name, minutes: 0, cents: 0 };
      t.minutes += e.minutes;
      t.cents += e.cents;
      by.set(e.userId, t);
    }
    return [...by.values()];
  }, [p.time]);
  const myTotal = mine ? p.time.filter((e) => e.status !== 'rejected' && e.userId === p.me.id).reduce((a, e) => a + e.minutes, 0) : 0;
  return (
    <div className={s.cols}>
      <div>
        <div className={s.totals}>
          {totals.length === 0 && <p className={s.hint}>No time logged yet.</p>}
          {totals.map((t) => (
            <div key={t.name}>
              <b>{t.name}</b>
              <span>{hm(t.minutes)}</span>
              <span>{t.cents ? usd(t.cents) : 'fixed-price seat'}</span>
            </div>
          ))}
        </div>
        <table className={s.table}>
          <thead>
            <tr><th>Date</th><th>Who</th><th>Time</th><th>Amount</th><th>Note</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {p.time.map((e) => (
              <tr key={e.id}>
                <td>{e.date}</td>
                <td>{e.name}</td>
                <td>{hm(e.minutes)}</td>
                <td>{e.cents ? usd(e.cents) : '—'}</td>
                <td>{e.note}</td>
                <td>{e.status}</td>
                <td>
                  {p.isOwner && e.status === 'logged' && (
                    <>
                      <button type="button" className={s.small} disabled={busy} onClick={() => run(() => decideTimeAction(e.id, true))}>Approve</button>{' '}
                      <button type="button" className={`${s.small} ${s.danger}`} disabled={busy} onClick={() => run(() => decideTimeAction(e.id, false))}>Reject</button>
                    </>
                  )}
                  {e.userId === p.me.id && e.status === 'logged' && <button type="button" className={s.linkBtn} disabled={busy} onClick={() => run(() => deleteTimeAction(e.id))}>Delete</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className={s.hint}>Hourly seats are paid for logged time at the seat rate, capped at the seat budget, when the client approves the work. Entries the client rejects do not count.</p>
        {err && <p className={s.err} role="alert">{err}</p>}
      </div>
      {mine && ['taken', 'revision', 'submitted'].includes(mine.status) && (
        <div className={s.card}>
          <h4>Log your time · {mine.name}</h4>
          <p className={s.hint}>
            {mine.pricing === 'hourly' && mine.rateCents ? `${usd(mine.rateCents)} per hour, cap ${usd(mine.capCents)}. Logged so far: ${hm(myTotal)} = ${usd(Math.min(mine.capCents, Math.round((myTotal * mine.rateCents) / 60)))}.` : 'Fixed-price seat: logging time is optional and helps the client see progress.'}
          </p>
          <div className={s.formRow}>
            <label>Hours<input inputMode="decimal" value={h} onChange={(e) => setH(e.target.value)} /></label>
            <label>Minutes<input inputMode="numeric" value={m} onChange={(e) => setM(e.target.value)} /></label>
            <label>Date<input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
          </div>
          <label>What did you do?<input value={note} maxLength={300} onChange={(e) => setNote(e.target.value)} /></label>
          <p className={s.calc}>
            {hm(Math.max(0, mins))}
            {mine.rateCents ? ` × ${usd(mine.rateCents)}/h = ${usd(preview)}` : ''}
          </p>
          <button type="button" disabled={busy || mins <= 0} onClick={() => run(() => logTimeAction(mine.id, { hours: h, minutes: m, date, note }), () => setNote(''))}>Log time</button>
        </div>
      )}
    </div>
  );
}

export function Workspace(p: WorkspaceProps) {
  const [tab, setTab] = useState<Tab>('board');
  useEffect(() => {
    const h = window.location.hash.replace('#', '') as Tab;
    if (['board', 'chat', 'meetings', 'milestones', 'time'].includes(h)) setTab(h);
  }, []);
  const tabs: [Tab, string][] = [
    ['board', 'Board'],
    ['chat', 'Table chat'],
    ['meetings', 'Meetings'],
    ['milestones', `Milestones${p.milestones.filter((m) => m.status === 'proposed' || m.status === 'submitted').length ? ' •' : ''}`],
    ['time', 'Time'],
  ];
  if (!p.member) return <div className={s.ws}><BoardView p={p} /></div>;
  return (
    <div className={s.ws}>
      <nav className={s.tabs} role="tablist" aria-label="Workspace">
        {p.tableHref ? (
          <a href={p.tableHref} className={`${s.tab} ${s.tabTable}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="5" /><circle cx="12" cy="3" r="1.6" /><circle cx="12" cy="21" r="1.6" /><circle cx="3" cy="12" r="1.6" /><circle cx="21" cy="12" r="1.6" /></svg>
            Table
          </a>
        ) : null}
        {tabs.map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`${s.tab} ${tab === k ? s.tabOn : ''}`} onClick={() => { setTab(k); history.replaceState(null, '', `#${k}`); }}>
            {t}
          </button>
        ))}
      </nav>
      {tab === 'board' && <BoardView p={p} />}
      {tab === 'chat' && <ChatView p={p} />}
      {tab === 'meetings' && <MeetingsView p={p} />}
      {tab === 'milestones' && <MilestonesView p={p} />}
      {tab === 'time' && <TimeView p={p} />}
    </div>
  );
}
