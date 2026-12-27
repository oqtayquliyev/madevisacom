'use client';
// The table: 3 to 5 seats (more if the admin allows) around a round table with a bottle in the middle, and a moth flying over it.
// Spinning the bottle picks an open seat. Pure presentation plus a small hook;
// claiming is done by the server action passed in by the page.
import { useCallback, useEffect, useRef, useState } from 'react';
import { ROLES, money, type EvidenceKey, type ModeKey, type RoleKey } from '@/lib/roles.ts';
import { RoleIcon } from './RoleIcon.tsx';
import { PortraitArt, photoFor } from './Portrait.tsx';
import { MothOrbit } from './Moth.tsx';

export interface TableSeat {
  id: string;
  role: RoleKey;
  open: boolean;
  judgeName: string | null;
  rewardCents: number;
  /** Specialised title shown instead of the lens name. */
  name?: string;
  /** The client put this person to work: drawn with a green ring. */
  working?: boolean;
  mine?: boolean;
  top?: boolean;
  /** Name of the person sitting here; shown as a portrait card when the table uses portraits. */
  person?: string;
  /** True when public/people has a photo for this person (checked on the server). */
  photo?: boolean;
  /** The terms a reviewer accepts when taking this seat. */
  terms?: { mode: ModeKey; evidence: EvidenceKey; criteria: string; deadline: string; proFee?: number };
}

const C = 230; // centre of the 460×460 view box
const SEAT_R = 31;
const CARD_W = 60;
const CARD_H = 72;
const RING = 166;
const SPIN_MS = 3200;

function seatPos(i: number, n: number) {
  const a = ((-90 + (360 / n) * i) * Math.PI) / 180;
  return { x: C + RING * Math.cos(a), y: C + RING * Math.sin(a) };
}

/** Up to two short lines for the plaque; long names are cut with an ellipsis. */
function plaqueLines(name: string): string[] {
  const max = 11;
  const words = name.trim().split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= max) cur = next;
    else {
      if (cur) lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  const out = lines.slice(0, 2).map((l) => (l.length > max ? `${l.slice(0, max - 1)}…` : l));
  if (lines.length > 2) out[1] = `${out[1].slice(0, max - 1)}…`;
  return out;
}

export function useBottle(initial = 24) {
  const [rotation, setRotation] = useState(initial);
  const [spinning, setSpinning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);
  const spinTo = useCallback(
    (index: number, n: number, done: () => void) => {
      const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      const target = (360 / n) * index;
      setRotation((cur) => {
        const norm = ((cur % 360) + 360) % 360;
        return cur + (reduce ? 0 : 360 * 5) + ((target - norm + 360) % 360 || (reduce ? 0 : 360));
      });
      setSpinning(true);
      timer.current = setTimeout(
        () => {
          setSpinning(false);
          done();
        },
        reduce ? 50 : SPIN_MS,
      );
    },
    [],
  );
  return { rotation, spinning, spinTo };
}

export function RoundTableSvg({
  seats,
  rotation,
  lit,
  onSeat,
  label = 'Review table',
  portraits = false,
  idPrefix = 'rt',
  centerTitle,
  centerSub,
  moth = true,
  bottle = true,
}: {
  seats: TableSeat[];
  rotation: number;
  lit: number | null;
  onSeat?: (i: number) => void;
  label?: string;
  /** Draw each seat as a portrait card of the person sitting there. */
  portraits?: boolean;
  /** Unique per table on a page (clip-path ids). */
  idPrefix?: string;
  /** Task name and price printed on a plaque in the middle of the table. */
  centerTitle?: string;
  centerSub?: string;
  /** A moth circling the table. */
  moth?: boolean;
  /** The spin-the-bottle bottle in the middle. */
  bottle?: boolean;
}) {
  const n = seats.length;
  return (
    <div className="rt" style={{ position: 'relative' }}>
      {moth ? <MothOrbit radius={27} size={30} seconds={16} /> : null}
      <svg className="rt-svg" viewBox="-24 0 508 460" role="group" aria-label={label}>
        <defs>
          <radialGradient id="rt-top" cx="38%" cy="32%" r="75%">
            <stop offset="0" stopColor="#e0aa6f" />
            <stop offset=".5" stopColor="#c98a50" />
            <stop offset="1" stopColor="#9b6030" />
          </radialGradient>
          <linearGradient id="rt-glass" x1="0" x2="1">
            <stop offset="0" stopColor="#2f9e6a" />
            <stop offset=".45" stopColor="#5cc795" />
            <stop offset="1" stopColor="#23845a" />
          </linearGradient>
        </defs>
        {/* wooden table */}
        <circle cx={C} cy={C + 8} r="116" fill="rgba(60,28,6,.22)" />
        <circle cx={C} cy={C} r="114" fill="#6b3f1c" />
        <circle cx={C} cy={C} r="107" fill="url(#rt-top)" />
        {[20, 34, 48, 62, 76, 90, 102].map((r, k) => (
          <circle key={r} cx={C + (k % 2 ? 3 : -3)} cy={C + (k % 3 ? 2 : -2)} r={r} fill="none" stroke="#5a3010" strokeOpacity={0.1 + (k % 3) * 0.04} strokeWidth="1.2" />
        ))}
        <circle cx={C} cy={C} r="96" fill="none" stroke="rgba(70,34,8,.28)" strokeWidth="2" />
        {/* the bottle */}
        {bottle ? <g className="rt-bottle" style={{ transform: `rotate(${rotation}deg)`, transition: `transform ${SPIN_MS}ms cubic-bezier(.12,.72,.18,1)` }}>
          <ellipse cx={C} cy={C + 6} rx="17" ry="54" fill="rgba(27,26,33,.08)" />
          <path
            d={`M${C - 6} ${C - 78} h12 v20 c0 8 12 14 12 30 v76 a8 8 0 0 1 -8 8 h-20 a8 8 0 0 1 -8 -8 v-76 c0 -16 12 -22 12 -30 z`}
            fill="url(#rt-glass)"
          />
          <rect x={C - 7.5} y={C - 86} width="15" height="10" rx="3" fill="#FF5A1F" />
          <rect x={C - 9} y={C - 14} width="18" height="30" rx="4" fill="#fff" opacity=".92" />
          <path d={`M${C - 3} ${C - 52} v-20`} stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
        </g> : null}
        {centerTitle ? (
          <g aria-hidden="true">
            <circle cx={C} cy={C} r="47" fill="#fffaf2" stroke="#6b3f1c" strokeWidth="3" />
            {plaqueLines(centerTitle).map((ln, k, a) => (
              <text key={k} x={C} y={C + (centerSub ? -8 : 4) + (k - (a.length - 1) / 2) * 13} textAnchor="middle" fill="#1b1a21" style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 12 }}>
                {ln}
              </text>
            ))}
            {centerSub ? (
              <text x={C} y={C + 26} textAnchor="middle" fill="#e0430b" style={{ fontFamily: 'var(--display)', fontWeight: 800, fontSize: 16 }}>
                {centerSub}
              </text>
            ) : null}
          </g>
        ) : null}
        {/* seats */}
        {seats.map((s, i) => {
          const { x, y } = seatPos(i, n);
          const role = ROLES[s.role];
          const can = Boolean(onSeat && s.open);
          const isLit = lit === i;
          const half = portraits && s.person ? CARD_H / 2 : SEAT_R;
          return (
            <g
              key={s.id}
              className={`rt-seat${can ? ' can' : ''}${isLit ? ' lit' : ''}`}
              onClick={can ? () => onSeat!(i) : undefined}
              onKeyDown={can ? (ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onSeat!(i)) : undefined}
              tabIndex={can ? 0 : undefined}
              role={can ? 'button' : undefined}
              aria-label={`${(s.name || role.name)} seat, ${s.open ? 'open' : `taken by ${s.judgeName ?? 'someone'}`}${s.rewardCents ? `, ${money(s.rewardCents)}` : ''}`}
            >
              {isLit ? <circle cx={x} cy={y} r={half + 12} fill={role.color} opacity=".14" /> : null}
              {s.working ? <circle cx={x} cy={y} r={half + 9} fill="none" stroke="#2f9e6a" strokeWidth="4" /> : null}
              {s.working ? <circle cx={x} cy={y} r={half + 15} fill="none" stroke="#2f9e6a" strokeWidth="1.5" strokeDasharray="3 5" opacity=".7" /> : null}
              {portraits && s.person ? (
                <>
                  <clipPath id={`${idPrefix}-clip-${i}`}>
                    <rect x={x - CARD_W / 2} y={y - CARD_H / 2} width={CARD_W} height={CARD_H} rx="12" />
                  </clipPath>
                  <rect x={x - CARD_W / 2} y={y - CARD_H / 2 + 3} width={CARD_W} height={CARD_H} rx="12" fill="rgba(27,26,33,.12)" />
                  <g clipPath={`url(#${idPrefix}-clip-${i})`}>
                    <g transform={`translate(${x - CARD_W / 2} ${y - CARD_H / 2}) scale(${CARD_W / 100})`}>
                      <PortraitArt seed={s.person} />
                    </g>
                    {s.photo ? <image href={photoFor(s.person)} x={x - CARD_W / 2} y={y - CARD_H / 2} width={CARD_W} height={CARD_H} preserveAspectRatio="xMidYMin slice" /> : null}
                  </g>
                  <rect className="ring" x={x - CARD_W / 2} y={y - CARD_H / 2} width={CARD_W} height={CARD_H} rx="12" fill="none" stroke={role.color} strokeWidth="3.5" />
                </>
              ) : s.open ? (
                <>
                  <circle className="ring" cx={x} cy={y} r={SEAT_R} fill="#fff" stroke={role.color} strokeWidth="2.5" strokeDasharray={isLit ? undefined : '5 5'} />
                  <g transform={`translate(${x - 12} ${y - 12})`} color={role.color}>
                    <RoleIcon role={s.role} size={24} />
                  </g>
                </>
              ) : (
                <>
                  <circle className="ring" cx={x} cy={y} r={SEAT_R} fill={role.color} stroke="#fff" strokeWidth="3" />
                  <g transform={`translate(${x - 12} ${y - 12})`} color="#fff">
                    <RoleIcon role={s.role} size={24} />
                  </g>
                </>
              )}
              <g transform={`translate(${x + (portraits && s.person ? CARD_W / 2 - 2 : 24)} ${y - (portraits && s.person ? CARD_H / 2 - 2 : 24)})`} aria-hidden="true">
                <circle r="10.5" fill={role.color} stroke="#fff" strokeWidth="2" />
                <text y="4" textAnchor="middle" fill="#fff" style={{ fontWeight: 800, fontSize: 12 }}>
                  {i + 1}
                </text>
              </g>
              {s.top ? (
                <g transform={`translate(${x + 24} ${y + 22})`}>
                  <circle r="11" fill="#FF5A1F" stroke="#fff" strokeWidth="2" />
                  <path d="M-2 -6h4M-1.6 -6v3.2L-3.6 -0.4V6h7.2v-6.4L1.6 -2.8V-6" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinejoin="round" />
                </g>
              ) : null}
              <text className="rt-label" x={x} y={y < C - 100 ? y - half - 26 : y + half + 19} textAnchor="middle" fill="#1b1a21">
                {(s.name || role.name)}
              </text>
              <text className="rt-sub" x={x} y={y < C - 100 ? y - half - 10 : y + half + 35} textAnchor="middle" fill={s.working ? '#2f9e6a' : s.mine ? '#e0430b' : '#737785'}>
                {s.working ? `${(s.person ?? s.judgeName ?? '').split(' ')[0]} · working now` : s.mine ? 'Your seat' : portraits && s.person ? `${s.person.split(' ')[0]}${s.rewardCents ? ` · ${money(s.rewardCents)}` : ''}` : s.open ? (s.rewardCents ? `${money(s.rewardCents)} · open` : 'Open') : (s.judgeName ?? 'Taken').split(' ')[0]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
