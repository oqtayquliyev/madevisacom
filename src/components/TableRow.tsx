import Link from 'next/link';
import type { TableCard } from '@/lib/tables.ts';
import { ROLES, money, seatName } from '@/lib/roles.ts';
import { upvoteAction } from '@/app/actions/tables.ts';
import { IconChair, IconUp, timeLeft } from './ui.tsx';
import { MiniTable } from './MiniTable.tsx';
import { RoleIcon } from './RoleIcon.tsx';

export function UpvoteButton({ productId, count, on, back, large = false }: { productId: string; count: number; on: boolean; back: string; large?: boolean }) {
  return (
    <form action={upvoteAction}>
      <input type="hidden" name="productId" value={productId} />
      <input type="hidden" name="back" value={back} />
      <button type="submit" className={`counter${on ? ' on' : ''}`} style={large ? { width: 72, height: 64 } : undefined} aria-pressed={on} aria-label={`${on ? 'Remove upvote' : 'Upvote'}, ${count} upvotes`}>
        <IconUp />
        <span className="num">{count}</span>
      </button>
    </form>
  );
}

/** One table in a list: a small round table with every profession and its pay around it, then the details. */
export function TableRow({ card, rank, upvoted, back }: { card: TableCard; rank?: number; upvoted: boolean; back: string }) {
  const p = card.product;
  const total = card.seats.length;
  const open = card.seats.filter((s) => s.status === 'open').length;
  const pool = card.seats.reduce((a, s) => a + s.reward_cents, 0);
  return (
    <div className="trow trow-v2">
      <Link href={`/p/${p.slug}`} tabIndex={-1} aria-hidden="true" className="trow-mini">
        <MiniTable seats={card.seats.map((s) => ({ role: s.role, cents: s.reward_cents, open: s.status === 'open' }))} total={pool} size={124} />
      </Link>
      <div style={{ minWidth: 0 }}>
        <Link href={`/p/${p.slug}`} className="trow-title">
          {rank ? `${rank}. ` : ''}
          {p.name}
        </Link>
        <p className="trow-tag">{p.tagline}</p>
        <ul className="seat-chips" aria-label="Seats at this table">
          {card.seats.map((s) => (
            <li key={s.id} className={s.status === 'open' ? 'open' : 'taken'} style={{ ['--c' as string]: ROLES[s.role].color }}>
              <RoleIcon role={s.role} size={14} />
              <span>{seatName(s)}</span>
              <b>{money(s.reward_cents)}</b>
              {s.status === 'open' ? <i>open</i> : <i aria-label="taken">✓</i>}
            </li>
          ))}
        </ul>
        <div className="tags">
          <span>{open ? `${open} of ${total} seats open` : 'Table full'}</span>
          <span className="sep" />
          <span>{p.category}</span>
          <span className="sep" />
          <span style={{ color: 'var(--ok)', fontWeight: 600 }}>{money(pool)} for the team</span>
          {p.status === 'open' ? (
            <>
              <span className="sep" />
              <span>{timeLeft(p.deadline_at)}</span>
            </>
          ) : null}
        </div>
      </div>
      <div className="counters">
        <Link href={`/p/${p.slug}#table`} className="counter counter-static hide-xs" aria-label={`${total - open} of ${total} seats taken`}>
          <IconChair />
          <span className="num">
            {total - open}/{total}
          </span>
        </Link>
        <UpvoteButton productId={p.id} count={p.upvote_count} on={upvoted} back={back} />
      </div>
    </div>
  );
}
