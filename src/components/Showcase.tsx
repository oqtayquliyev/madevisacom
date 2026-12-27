// Landing page: tables that are on the table today, laid out like a launch list
// (logo, name, tagline, tags, counters) with a small round table of the seats and what each pays. Open a row to see the seats and the takes.
import { ROLES, ROLE_ORDER, inWorkingOrder, money, type RoleKey } from '@/lib/roles.ts';
import { COUNTRY_OF } from '@/lib/people.ts';
import Link from 'next/link';
import { IconRoom } from './ui.tsx';
import { MiniTable } from './MiniTable.tsx';
import { ProductArt, type ArtKind } from './ProductArt.tsx';
import { Portrait } from './Portrait.tsx';
import { hasPhoto, productPhoto } from '@/lib/photos.ts';

export type State = 'Approved' | 'Take submitted' | 'Writing' | 'Open';

export interface Row {
  role: RoleKey;
  person: string;
  cents: number;
  state: State;
  take: string;
}

export interface Job {
  id: string;
  kind: string;
  art: ArtKind;
  name: string;
  brief: string;
  owner: string;
  rows: Row[];
}

export const JOBS: Job[] = [
  {
    id: 'deck',
    art: 'deck',
    kind: 'Presentation',
    name: 'Fernlight pitch deck',
    brief: '16 slides, a $4M ask. Would you wire money after slide 9?',
    owner: 'Priya Nair',
    rows: [
      { role: 'investor', person: 'Daniel Brooks', cents: 4000, state: 'Approved', take: 'Slide 6 says 38% margin, slide 11 says 31%. Pick one. I would pass until the pipeline slide names real customers.' },
      { role: 'analyst', person: 'Leila Haddad', cents: 3000, state: 'Approved', take: 'The $9B market figure is global; your reachable market in two states is closer to $310M. Say that number.' },
      { role: 'designer', person: 'Tomás Rivera', cents: 2500, state: 'Take submitted', take: 'Three fonts on the traction slide. Use one weight for numbers and the story reads in two seconds.' },
      { role: 'copywriter', person: 'Hannah Weiss', cents: 2500, state: 'Writing', take: '' },
      { role: 'strategist', person: 'Kofi Mensah', cents: 2000, state: 'Open', take: '' },
    ],
  },
  {
    id: 'checkout',
    art: 'checkout',
    kind: 'Feature',
    name: 'Brewhaus checkout',
    brief: 'A new three-step checkout for coffee subscriptions. Does it survive a phone and an impatient customer?',
    owner: 'Marcus Lee',
    rows: [
      { role: 'tester', person: 'Anika Sharma', cents: 3500, state: 'Approved', take: 'Safari iOS 17: the postcode field loses focus after autofill, so the Pay button stays disabled. 5 of 5 repros.' },
      { role: 'breaker', person: 'Viktor Novak', cents: 3000, state: 'Approved', take: 'Hitting back on step 3 and re-submitting creates a second pending order. Needs an idempotency key.' },
      { role: 'user', person: 'Sofia Alvarez', cents: 2000, state: 'Take submitted', take: 'I could not find where to skip a month. I would have cancelled instead, and I only wanted a pause.' },
      { role: 'designer', person: 'Ravi Patel', cents: 2000, state: 'Writing', take: '' },
      { role: 'developer', person: 'Grace Okoye', cents: 2500, state: 'Open', take: '' },
    ],
  },
  {
    id: 'emails',
    art: 'emails',
    kind: 'AI-written copy',
    name: 'Pocketledger welcome emails',
    brief: 'Five onboarding emails, first drafted with AI. Do they sound like a person wrote them?',
    owner: 'Elena Petrova',
    rows: [
      { role: 'humanizer', person: 'Nora Lindqvist', cents: 2500, state: 'Approved', take: '“We are thrilled to help you streamline your finances” becomes “Let’s get last month’s receipts sorted.” Rewrote all 5 subject lines too.' },
      { role: 'copywriter', person: 'Ben Carter', cents: 2500, state: 'Approved', take: 'Email 3 asks for three things. Ask for one: connect the bank. Move the rest to email 4.' },
      { role: 'marketer', person: 'Amara Diallo', cents: 2000, state: 'Take submitted', take: 'Open rates will drop after email 2 because the send time is 3 a.m. for UK freelancers. Send at 8:10 local.' },
      { role: 'user', person: 'Jun Park', cents: 1500, state: 'Writing', take: '' },
    ],
  },
  {
    id: 'app',
    art: 'app',
    kind: 'Product',
    name: 'Stackbloom',
    brief: 'A shared habit streak for teams. Beta is live. Does anyone come back on day 8?',
    owner: 'Jonas Berg',
    rows: [
      { role: 'developer', person: 'Ibrahim Yusuf', cents: 3500, state: 'Approved', take: 'Home screen fires 14 requests on launch. Batch them and cold start drops from 3.1s to about 1.2s.' },
      { role: 'tester', person: 'Chloe Martin', cents: 3000, state: 'Take submitted', take: '42 cases run on 6 devices. 39 pass. Streak resets at midnight UTC, not local time, on 2 of them.' },
      { role: 'user', person: 'Diego Torres', cents: 1500, state: 'Writing', take: '' },
      { role: 'designer', person: 'Aisha Rahman', cents: 3000, state: 'Open', take: '' },
      { role: 'investor', person: 'Henrik Olsen', cents: 4000, state: 'Open', take: '' },
    ],
  },
  {
    id: 'store',
    art: 'store',
    kind: 'Online store',
    name: 'Leafpost plant shop',
    brief: 'A plant subscription store. Would a stranger trust it with their card in under a minute?',
    owner: 'Sara Lindgren',
    rows: [
      { role: 'copywriter', person: 'Lucas Meyer', cents: 2500, state: 'Approved', take: '“Greenery, delivered” says nothing. “A new plant every month, hard to kill” says what you get.' },
      { role: 'designer', person: 'Zoe Andersson', cents: 2500, state: 'Take submitted', take: 'Product photos are 4 different crops. Square them and the grid stops looking like a collage.' },
      { role: 'tester', person: 'Lena Fischer', cents: 3000, state: 'Open', take: '' },
    ],
  },
  {
    id: 'fitness',
    art: 'fitness',
    kind: 'Mobile app',
    name: 'Ringrun',
    brief: 'A running app that closes your ring by Sunday. Is the first run set-up painless or painful?',
    owner: 'Mateo Cruz',
    rows: [
      { role: 'user', person: 'Elif Demir', cents: 1500, state: 'Approved', take: 'I gave location access and it still asked me to “enable GPS”. I nearly deleted it before the first run.' },
      { role: 'breaker', person: 'Noah Kim', cents: 3000, state: 'Approved', take: 'Airplane mode mid-run loses the whole session. Cache locally and sync later.' },
      { role: 'designer', person: 'Ines Costa', cents: 2500, state: 'Writing', take: '' },
      { role: 'developer', person: 'Pavel Ivanov', cents: 3500, state: 'Open', take: '' },
      { role: 'tester', person: 'Hana Sato', cents: 2500, state: 'Open', take: '' },
    ],
  },
];

export const STATE_CLASS: Record<State, string> = {
  Approved: 'pill pill-ok',
  'Take submitted': 'pill pill-ember',
  Writing: 'pill pill-warn',
  Open: 'pill',
};

export const usd = (c: number) => `$${Math.round(c / 100)}`;

export interface ShowFilter {
  role?: RoleKey;
  minCents?: number;
  q?: string;
  paidOnly?: boolean;
}

export function Showcase({ filter }: { filter?: ShowFilter } = {}) {
  const q = filter?.q?.toLowerCase();
  const jobs = JOBS.filter((j) => {
    if (filter?.role && !j.rows.some((r) => r.role === filter.role && r.state === 'Open')) return false;
    if (filter?.minCents && !j.rows.some((r) => r.state === 'Open' && r.cents >= filter.minCents!)) return false;
    if (q && !`${j.name} ${j.brief} ${j.kind} ${j.rows.map((r) => ROLES[r.role].name).join(' ')}`.toLowerCase().includes(q)) return false;
    return true;
  });
  if (!jobs.length) return <div className="empty"><h3 className="h3">No open tables match</h3><p className="small">Try another search or filter.</p></div>;
  return (
    <section aria-label="Example tables" style={{ marginBottom: 40 }}>
      <p className="small muted" style={{ marginBottom: 14 }}>
        Example tables: each card is one product and the 3 to 5 people it needs, in working order from plan to final review. Open a card to peek at the seats.
      </p>
      <div className="pj-list">
        {jobs.map((j) => {
          const job = { ...j, rows: inWorkingOrder(j.rows) };
          const pool = job.rows.reduce((a, r) => a + r.cents, 0);
          const stepOf = (r: Row) => job.rows.indexOf(r) + 1;
          const openRows = job.rows.filter((r) => r.state === 'Open');
          const taken = job.rows.length - openRows.length;
          return (
            <details className="pj" key={job.id}>
              <summary className="pj-sum">
                <ProductArt kind={job.art} size={88} photo={productPhoto(job.id)} />
                <div className="pj-main">
                  <span className="pj-kind">{job.kind}</span>
                  <h3 className="pj-title">
                    <Link href={`/examples/${job.id}`} className="pj-link">
                      {job.name}
                    </Link>
                  </h3>
                  <p className="pj-brief">{job.brief}</p>
                  <p className="pj-by">
                    <span className="sc-stack" aria-hidden="true">
                      {job.rows.map((r) => (
                        <Portrait key={r.person} name={r.person} size={24} photo={hasPhoto(r.person)} flag={COUNTRY_OF[r.person]} />
                      ))}
                    </span>
                    by {job.owner}
                  </p>
                </div>
                <div className="pj-money">
                  <MiniTable seats={job.rows.map((r) => ({ role: r.role, cents: r.cents, open: r.state === 'Open' }))} total={pool} size={112} />
                  <b className="pj-price">{usd(pool)}</b>
                  <span className="pj-usd">USD in seats</span>
                  <span className="pj-seated">
                    <IconRoom size={20} /> {taken} of {job.rows.length} seated
                  </span>
                </div>
                <div className="pj-needs">
                  <span className="pj-needs-t">{openRows.length ? 'Roles needed' : 'Table full'}</span>
                  {openRows.map((r) => (
                    <span className="pj-need" key={r.role} style={{ ['--c' as string]: ROLES[r.role].color }}>
                      <span className="pj-plus">+</span>
                      <span className="pj-stepn">Step {stepOf(r)}</span>
                      {ROLES[r.role].name}
                      <b>{usd(r.cents)}</b>
                    </span>
                  ))}
                  <span className="pj-chev">
                    <span className="when-closed">Show all {job.rows.length} seats</span>
                    <span className="when-open">Hide seats</span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="m6 9 6 6 6-6" />
                    </svg>
                  </span>
                </div>
              </summary>
              <div className="pj-body">
                {job.rows.map((r) => (
                  <div className="pj-seat" key={r.role + r.person}>
                    {r.state === 'Open' ? (
                      <span className="pj-empty" aria-hidden="true">
                        +
                      </span>
                    ) : (
                      <Portrait name={r.person} size={42} photo={hasPhoto(r.person)} flag={COUNTRY_OF[r.person]} />
                    )}
                    <div className="pj-seat-t">
                      <p className="strong">
                        <span className="role-dot" style={{ background: ROLES[r.role].color, marginRight: 6 }} />
                        <span className="pj-stepn">Step {stepOf(r)}</span> {ROLES[r.role].name}
                        {r.state === 'Open' ? <span className="muted"> · empty seat</span> : <span className="muted"> · {r.person}</span>}
                        <span className="muted tiny"> · {ROLE_ORDER[r.role].step}</span>
                      </p>
                      {r.take ? (
                        <p className="small muted showcase-take">“{r.take}”</p>
                      ) : (
                        <p className="small muted">{r.state === 'Open' ? ROLES[r.role].asks : 'Take due in 48 hours'}</p>
                      )}
                    </div>
                    <b className="pj-seat-price">{usd(r.cents)}</b>
                    {r.state === 'Open' ? (
                      <Link className="btn btn-ember btn-sm" href="/spin">
                        + Take this seat
                      </Link>
                    ) : (
                      <span className={STATE_CLASS[r.state]}>{r.state}</span>
                    )}
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </div>

      <div className="pj-join">
        <svg viewBox="0 0 120 120" width="112" height="112" aria-hidden="true">
          <circle cx="60" cy="60" r="30" fill="#ffd9c4" stroke="#ffb894" strokeWidth="3" />
          {[0, 1, 2, 3].map((i) => {
            const a = (-90 + 72 * (i + 1)) * (Math.PI / 180);
            return <circle key={i} cx={60 + 44 * Math.cos(a)} cy={60 + 44 * Math.sin(a)} r="11" fill={['#3b5bdb', '#d6408b', '#2f9e6a', '#d99300'][i]} />;
          })}
          <circle cx="60" cy="16" r="12" fill="#fff" stroke="#ff5a1f" strokeWidth="3" strokeDasharray="5 4" />
          <path d="M60 10v12M54 16h12" stroke="#ff5a1f" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
        <div>
          <h3 className="pj-title">Your seat is empty</h3>
          <p className="small" style={{ marginTop: 4 }}>
            Good at design, writing, testing or just honest? Offer yourself. We match you to a table that needs your role, you write one take, and you get paid when it is approved.
          </p>
        </div>
        <div className="pj-join-cta">
          <Link className="btn btn-ember btn-lg" href="/spin">
            + Sit at a table
          </Link>
          <Link className="link small" href="/submit">
            or put your own product on the table
          </Link>
        </div>
      </div>
    </section>
  );
}
