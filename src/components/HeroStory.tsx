'use client';
// The landing-page story, looping through different tables and prices.
// A client sets a budget and pays, the money sits on a wooden table, the bottle
// points at who starts, and the baton moves seat by seat in working order
// (plan → … → test → final user review). Each person goes Working → In review → Done,
// then everyone is paid their own amount. A moth flies over the table and lands next to
// whoever is working. Same round table on phones and desktops (it scales with its box).
// Illustration only: it claims nothing.
import { useEffect, useState } from 'react';
import { ROLES, ROLE_ORDER, money } from '@/lib/roles.ts';
import type { HeroScenario } from '@/lib/people.ts';
import { Portrait } from './Portrait.tsx';
import { MothFlyer } from './Moth.tsx';

export type ScenarioWithPhotos = HeroScenario & { photos: boolean[] };

// phases: 0 client ready · 1 pays · 2 team sits · 3 bottle spins to step 1 · 4..4+N-1 steps working · 4+N last review · 5+N all approved · 6+N paid
const PH_WORK = 4;

type St = 'Open' | 'Waiting' | 'Working' | 'In review' | 'Done' | 'Paid';

function phasesFor(n: number) {
  return { review: PH_WORK + n, done: PH_WORK + n + 1, paid: PH_WORK + n + 2 };
}

function holdFor(phase: number, n: number): number {
  const { review, done, paid } = phasesFor(n);
  if (phase === 0) return 1700;
  if (phase === 1) return 1500;
  if (phase === 2) return 1700;
  if (phase === 3) return 2900;
  if (phase === review) return 1400;
  if (phase === done) return 1700;
  if (phase === paid) return 3200;
  return 1500;
}

function statusOf(phase: number, i: number, n: number): St {
  const { review, done, paid } = phasesFor(n);
  if (phase < 2) return 'Open';
  if (phase < PH_WORK) return 'Waiting';
  if (phase === paid) return 'Paid';
  if (phase >= done) return 'Done';
  const cur = phase - PH_WORK;
  if (phase === review) return i === n - 1 ? 'In review' : 'Done';
  if (i > cur) return 'Waiting';
  if (i === cur) return 'Working';
  if (i === cur - 1) return 'In review';
  return 'Done';
}

const angleOf = (i: number, n: number) => (-90 + (360 / n) * i) * (Math.PI / 180);

export function HeroStory({ scenarios }: { scenarios: ScenarioWithPhotos[]; boxes?: boolean }) {
  const [phase, setPhase] = useState(0);
  const [which, setWhich] = useState(0);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);

  // Reduced motion: keep telling the story, but as calm step-by-step changes at a slower pace (CSS removes the movement).
  useEffect(() => {
    setSlow(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
  }, []);

  const sc = scenarios[which];
  const N = sc.seats.length;
  const { review, done, paid } = phasesFor(N);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => {
      if (phase >= paid) {
        setWhich((w) => (w + 1) % scenarios.length);
        setPhase(0);
      } else setPhase((p) => p + 1);
    }, holdFor(phase, N) * (slow ? 1.5 : 1));
    return () => clearTimeout(t);
  }, [phase, paused, slow, scenarios.length, N, paid]);

  const total = sc.seats.reduce((a, s) => a + s.cents, 0);
  const working = phase >= PH_WORK && phase <= PH_WORK + N - 1;
  const cur = working ? phase - PH_WORK : phase === review ? N - 1 : 0;
  const first = sc.seats[0];

  // Where the moth is: drawn to the money at first, then to whoever holds the baton, then a lap of honour.
  let moth = { x: 50, y: 30, landed: false };
  if (phase === 1) moth = { x: 50, y: 42, landed: true };
  else if (phase === 2) moth = { x: 70, y: 22, landed: false };
  else if (phase === 3) moth = { x: 50, y: 50, landed: false };
  else if (phase >= PH_WORK && phase <= review) {
    // Lands on the table edge a little to the side of whoever is working (not on the bottle).
    const a = angleOf(cur, N) + 0.42;
    moth = { x: 50 + 22 * Math.cos(a), y: 50 + 22 * Math.sin(a), landed: true };
  } else if (phase === done) moth = { x: 30, y: 30, landed: false };
  else if (phase >= paid) moth = { x: 50, y: 18, landed: false };

  let caption = `${sc.client} publishes the project and sets a budget per role.`;
  if (phase === 1) caption = `${money(total)} is held until the work is approved.`;
  else if (phase === 2) caption = `${N} professionals take the open roles.`;
  else if (phase === 3) caption = `${ROLES[first.role].name} starts first.`;
  else if (working) {
    const s = sc.seats[phase - PH_WORK];
    caption = `${s.name} is working as ${ROLES[s.role].name}.`;
  } else if (phase === review) caption = 'Last delivery is in review.';
  else if (phase === done) caption = `${sc.client} approves every role.`;
  else if (phase >= paid) caption = 'Each professional is paid their own price.';

  const doneCount = phase >= done ? N : working ? cur : phase === review ? N - 1 : 0;
  const now = working || phase === review ? sc.seats[cur] : null;
  const paidOut = phase >= paid;

  return (
    <div className="hs" data-p={phase} data-ph={phase === 1 ? 'pay' : phase === 3 ? 'spin' : paidOut ? 'paid' : phase === 0 ? 'ready' : 'work'}>
      <div className="hs-head">
        <div className="hs-head-t">
          <span className="hs-k">Project</span>
          <b>{sc.product}</b>
          <span className="hs-client-line">
            <Portrait name={sc.client} size={18} photo={false} flag={sc.clientCountry} /> {sc.client} · {N} roles
          </span>
        </div>
        <div className={`hs-budget${phase >= 1 ? ' on' : ''}`}>
          <span className="hs-k">Budget</span>
          <b>{money(total)}</b>
          <i>{phase === 0 ? 'Set by the client' : paidOut ? 'Paid to the team' : 'Held until approved'}</i>
        </div>
      </div>

      <div className="hs-stage">
        <div className="hs-table" />
        {/* The bottle: it spins once the team is seated and then points at whoever is working. */}
        <span
          className="hs-bottle"
          aria-hidden="true"
          style={{
            transform: `translate(-50%, -50%) rotate(${which * 2160 + (phase >= 3 ? 1440 + ((angleOf(cur, N) * 180) / Math.PI + 90) : 0)}deg)`,
          }}
        >
          <svg viewBox="0 0 40 120" width="100%" height="100%">
            <defs>
              <linearGradient id="hs-glass" x1="0" x2="1">
                <stop offset="0" stopColor="#2f9e6a" />
                <stop offset=".45" stopColor="#5cc795" />
                <stop offset="1" stopColor="#23845a" />
              </linearGradient>
            </defs>
            <path d="M14 8 h12 v20 c0 8 12 14 12 30 v52 a8 8 0 0 1 -8 8 h-20 a8 8 0 0 1 -8 -8 v-52 c0 -16 12 -22 12 -30 z" fill="url(#hs-glass)" />
            <rect x="12.5" y="0" width="15" height="10" rx="3" fill="#FF5A1F" />
            <rect x="11" y="70" width="18" height="28" rx="4" fill="#fff" opacity=".92" />
            <path d="M17 36 v-20" stroke="#fff" strokeOpacity=".55" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </span>
        <div className="hs-pot" aria-hidden="true">
          <b>{paidOut ? '$0' : phase >= 1 ? money(total) : '—'}</b>
          <span>{paidOut ? 'shared out' : phase >= 1 ? 'on the table' : 'no money yet'}</span>
        </div>
        <span className="hs-coin" aria-hidden="true">
          {money(total)}
        </span>
        <MothFlyer x={moth.x} y={moth.y} landed={moth.landed} className="hs-moth" size={32} />
        {sc.seats.map((p, i) => {
          const a = angleOf(i, N);
          const r = ROLES[p.role];
          const st = statusOf(phase, i, N);
          const seated = phase >= 2;
          const lit = phase >= 3 && phase <= review && i === cur;
          return (
            <div
              key={p.name}
              className={`hs-seat${seated ? ' in' : ''}${lit ? ' lit' : ''}`}
              style={{ left: `${50 + 40 * Math.cos(a)}%`, top: `${50 + 41 * Math.sin(a)}%`, transitionDelay: phase === 2 ? `${i * 120}ms` : '0ms' }}
            >
              <span className="hs-step" style={{ background: r.color }} aria-hidden="true">
                {i + 1}
              </span>
              <span className="hs-ava" style={{ boxShadow: `0 0 0 3px ${r.color}` }}>
                <Portrait name={p.name} size={44} photo={sc.photos[i]} flag={p.country} />
              </span>
              <span className="hs-role" style={{ color: r.color }}>
                {r.name}
              </span>
              <span className="hs-price">{money(p.cents)}</span>
              <span className={`hs-stat s-${st.replace(' ', '-').toLowerCase()}`}>{seated ? st : 'Open'}</span>
              <span className={`hs-plus${paidOut ? ' on' : ''}`} style={{ transitionDelay: paidOut ? `${i * 140}ms` : '0ms' }} aria-hidden="true">
                +{money(p.cents)}
              </span>
            </div>
          );
        })}
      </div>

      <div className="hs-strip">
        <div>
          <span className="hs-k">Working now</span>
          <b className={now ? 'live' : ''}>{now ? now.name : paidOut ? 'Everyone is done' : 'Not started'}</b>
        </div>
        <div>
          <span className="hs-k">
            Approved {doneCount}/{N}
          </span>
          <span className="hs-prog">
            <i style={{ width: `${Math.round((doneCount / N) * 100)}%` }} />
          </span>
        </div>
        <div>
          <span className="hs-k">Paid out</span>
          <b>{paidOut ? money(total) : '$0'}</b>
        </div>
      </div>
      <p className="hs-cap" aria-live="off">
        {caption}
      </p>
      <button type="button" className="hs-pause" onClick={() => setPaused((v) => !v)} aria-pressed={paused}>
        {paused ? 'Play' : 'Pause'}
      </button>
    </div>
  );
}
