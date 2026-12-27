'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { EVIDENCE, MODES, ROLES, money } from '@/lib/roles.ts';
import type { FormState } from '@/app/actions/types.ts';
import { RoundTableSvg, useBottle, type TableSeat } from './RoundTable.tsx';
import { IconBottle } from './ui.tsx';

type Claim = (prev: FormState, fd: FormData) => Promise<FormState>;

function ClaimButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn-ember" type="submit" disabled={pending}>
      {pending ? 'Pulling up a chair…' : label}
    </button>
  );
}

/** Everything the reviewer agrees to. Shown before the seat is taken and frozen once they accept. */
function SeatTerms({ seat, funded }: { seat: TableSeat; funded: boolean }) {
  const t = seat.terms;
  if (!t) return null;
  const r = ROLES[seat.role];
  return (
    <div className="terms small stack" style={{ ['--gap' as string]: '6px' }}>
      <p>
        <b>{MODES[t.mode].name}.</b> {MODES[t.mode].rule}
      </p>
      <p>
        <b>Evidence:</b> {EVIDENCE[t.evidence].name}. {EVIDENCE[t.evidence].detail}
      </p>
      <p style={{ whiteSpace: 'pre-line' }}>
        <b>Approved when:</b> {t.criteria ? `\n${t.criteria}` : `you deliver this: ${r.deliverable}`}
      </p>
      <p>
        <b>Reward:</b> {`${money(seat.rewardCents)} USD${funded ? '' : ' after funding'}`}
        {t.proFee ? ` (you receive ${money(seat.rewardCents - Math.round((seat.rewardCents * t.proFee) / 100))} after the ${t.proFee}% MadeVisa fee)` : ''} · <b>Deadline:</b> {t.deadline.slice(0, 10)}
      </p>
      <label className="check">
        <input type="checkbox" name="terms" required />
        <span>I have read these terms. They cannot change after I accept.</span>
      </label>
      <p className="muted">Taking this seat uses 1 Connect.</p>
    </div>
  );
}

function SeatBrief({ seat, funded }: { seat: TableSeat; funded: boolean }) {
  const r = ROLES[seat.role];
  return (
    <div className="row" style={{ ['--gap' as string]: '12px', alignItems: 'flex-start' }}>
      <span className="seat-badge" style={{ background: r.color }} aria-hidden="true">
        {(seat.name || r.name)[0]}
      </span>
      <div className="grow">
        <p className="strong">{(seat.name || r.name)} seat</p>
        <p className="small muted">
          {r.asks} · about {r.minutes} min · {`${money(seat.rewardCents)}${funded ? '' : ' (after funding)'}`}
        </p>
      </div>
    </div>
  );
}

/** Landing-page demo: spins locally, claims nothing. */
export function HeroTable({ seats }: { seats: TableSeat[] }) {
  const { rotation, spinning, spinTo } = useBottle(28);
  const [landed, setLanded] = useState<number | null>(null);
  const spin = () => {
    setLanded(null);
    const pick = Math.floor(Math.random() * seats.length);
    spinTo(pick, seats.length, () => setLanded(pick));
  };
  return (
    <div>
      <RoundTableSvg seats={seats} rotation={rotation} lit={landed} label={`Review table with ${seats.length} seats`} portraits idPrefix="hero" />
      <div className="rt-controls" style={{ gap: 10, flexWrap: 'wrap' }}>
        <button className="btn btn-ink" onClick={spin} disabled={spinning}>
          <IconBottle /> {spinning ? 'Spinning…' : landed === null ? 'Spin the bottle' : 'Spin again'}
        </button>
      </div>
      <p className="small muted" style={{ textAlign: 'center', marginTop: 10, minHeight: 24 }} aria-live="polite">
        {landed !== null ? (
          <>
            It points at <b style={{ color: ROLES[seats[landed].role].color }}>{seats[landed].person}</b>, your{' '}
            <b style={{ color: ROLES[seats[landed].role].color }}>{seats[landed].name || ROLES[seats[landed].role].name}</b>.{' '}
            <Link className="link" href="/tables">
              Find a real project
            </Link>
          </>
        ) : (
          'Spin to see which seat the bottle gives you.'
        )}
      </p>
    </div>
  );
}

/** Product page: pick a seat by clicking it, or let the bottle choose (spin bonus XP on approval). */
export function ProductTable({
  seats,
  claim,
  back,
  funded,
  blocked,
  productName,
  preselect,
  centerSub,
  bottle = true,
}: {
  /** Show the spin-the-bottle control (off on product pages: the client spins in the task flow instead). */
  bottle?: boolean;
  seats: TableSeat[];
  claim: Claim;
  back: string;
  funded: boolean;
  /** Why the viewer cannot claim, or null when they can. */
  blocked: { text: string; href?: string; cta?: string } | null;
  productName: string;
  /** Seat id from an invite link: opens with that seat already chosen. */
  preselect?: string;
  /** Price line printed in the middle of the table. */
  centerSub?: string;
}) {
  const { rotation, spinning, spinTo } = useBottle(18);
  const pre = preselect ? seats.findIndex((s) => s.id === preselect && s.open) : -1;
  const [picked, setPicked] = useState<{ i: number; spun: boolean } | null>(pre >= 0 ? { i: pre, spun: false } : null);
  const [state, action] = useActionState(claim, {});
  const open = seats.map((s, i) => (s.open ? i : -1)).filter((i) => i >= 0);
  const spin = () => {
    if (!open.length) return;
    setPicked(null);
    const pick = open[0]; // seats are in working order; the bottle points at the earliest step still open
    spinTo(pick, seats.length, () => setPicked({ i: pick, spun: true }));
  };
  const seat = picked ? seats[picked.i] : null;
  return (
    <div>
      <RoundTableSvg seats={seats} rotation={rotation} lit={picked?.i ?? null} onSeat={spinning ? undefined : (i) => setPicked({ i, spun: false })} label={`${productName} review table`} centerTitle={productName} centerSub={centerSub} bottle={bottle} />
      {bottle ? <div className="rt-controls" style={{ gap: 10 }}>
        <button className="btn btn-ink" onClick={spin} disabled={spinning || !open.length}>
          <IconBottle /> {open.length ? (spinning ? 'Spinning…' : 'Spin for a seat') : 'Table is full'}
        </button>
      </div> : null}
      <div className="rt-result" aria-live="polite">
        {seat ? (
          <div className="card card-tight stack" style={{ ['--gap' as string]: '12px' }}>
            <SeatBrief seat={seat} funded={funded} />
            {picked?.spun ? <p className="tiny muted">The bottle points at the next step that needs someone. Take it and write your take.</p> : null}
            {blocked ? (
              <p className="small">
                {blocked.text}{' '}
                {blocked.href ? (
                  <Link className="link" href={blocked.href}>
                    {blocked.cta}
                  </Link>
                ) : null}
              </p>
            ) : (
              <form action={action} className="stack" style={{ ['--gap' as string]: '12px' }}>
                <input type="hidden" name="seatId" value={seat.id} />
                <input type="hidden" name="viaSpin" value={picked?.spun ? '1' : '0'} />
                <input type="hidden" name="back" value={back} />
                <SeatTerms seat={seat} funded={funded} />
                <div className="row row-wrap">
                  <ClaimButton label="Accept the terms and take this seat" />
                  <button type="button" className="btn btn-ghost" onClick={() => setPicked(null)}>
                    Not this one
                  </button>
                </div>
              </form>
            )}
            {state.error ? <p className="notice notice-bad small">{state.error}</p> : null}
          </div>
        ) : open.length ? (
          <p className="small muted" style={{ textAlign: 'center' }}>
            {bottle ? 'Click an open seat or spin the bottle. You get 48 hours to write your take.' : 'Click an open seat to see its terms and take it. Green rings show who is working now.'}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export interface SpinTable {
  productId: string;
  slug: string;
  name: string;
  tagline: string;
  funded: boolean;
  seats: TableSeat[];
  candidates: number[];
}

/** /spin: the bottle picks a table and a seat for you. */
export function SpinRoulette({ tables, claim, signedIn }: { tables: SpinTable[]; claim: Claim; signedIn: boolean }) {
  const { rotation, spinning, spinTo } = useBottle(0);
  const [current, setCurrent] = useState<number>(0);
  const [landed, setLanded] = useState<number | null>(null);
  const [state, action] = useActionState(claim, {});
  const flat = tables.flatMap((t, ti) => t.candidates.map((si) => ({ ti, si })));
  const spin = () => {
    if (!flat.length) return;
    const pick = flat[Math.floor(Math.random() * flat.length)];
    setLanded(null);
    setCurrent(pick.ti);
    spinTo(pick.si, tables[pick.ti].seats.length, () => setLanded(pick.si));
  };
  const table = tables[current];
  if (!table) {
    return (
      <div className="empty">
        <h3 className="h3">No open seats right now</h3>
        <p className="small">Every table is full or you already sit at all of them. Check back soon, or put your own product on the table.</p>
        <p style={{ marginTop: 14 }}>
          <Link className="btn btn-ember" href="/submit">
            Put a product on the table
          </Link>
        </p>
      </div>
    );
  }
  const seat = landed !== null ? table.seats[landed] : null;
  return (
    <div className="stack" style={{ ['--gap' as string]: '8px' }}>
      <div style={{ textAlign: 'center', minHeight: 52 }} aria-live="polite">
        {landed !== null ? (
          <>
            <p className="h3">{table.name}</p>
            <p className="small muted">{table.tagline}</p>
          </>
        ) : (
          <p className="muted small">{spinning ? 'The bottle is choosing…' : `${flat.length} open seat${flat.length === 1 ? '' : 's'} across ${tables.length} table${tables.length === 1 ? '' : 's'}`}</p>
        )}
      </div>
      <RoundTableSvg seats={table.seats} rotation={rotation} lit={landed} label="Spin table" />
      <div className="rt-controls">
        <button className="btn btn-ink btn-lg" onClick={spin} disabled={spinning}>
          <IconBottle size={18} /> {spinning ? 'Spinning…' : landed === null ? 'Spin the bottle' : 'Spin again'}
        </button>
      </div>
      {seat ? (
        <div className="card stack" style={{ ['--gap' as string]: '12px', marginTop: 16 }}>
          <SeatBrief seat={seat} funded={table.funded} />
          <div className="row row-wrap">
            {signedIn ? (
              <form action={action} className="stack" style={{ ['--gap' as string]: '12px' }}>
                <input type="hidden" name="seatId" value={seat.id} />
                <input type="hidden" name="viaSpin" value="1" />
                <input type="hidden" name="back" value="/spin" />
                <SeatTerms seat={seat} funded={table.funded} />
                <ClaimButton label="Accept the terms and take this seat" />
              </form>
            ) : (
              <Link className="btn btn-ember" href="/signup?next=/spin">
                Sign up to take this seat
              </Link>
            )}
            <Link className="btn" href={`/p/${table.slug}`}>
              See the table
            </Link>
          </div>
          {state.error ? <p className="notice notice-bad small">{state.error}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
