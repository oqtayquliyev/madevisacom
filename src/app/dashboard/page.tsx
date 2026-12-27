import Link from 'next/link';
import type { Metadata } from 'next';
import { requireUser } from '@/lib/session.ts';
import { getMode } from '@/lib/mode.ts';
import { listTables, effectiveStatus, type SeatStatus } from '@/lib/tables.ts';
import { seatsOf } from '@/lib/users.ts';
import { balances } from '@/lib/takes.ts';
import { connectsFor } from '@/lib/connects.ts';
import { RANGES, RANGE_LABEL, isRange, moneyEvents, series, type RangeKey } from '@/lib/dashboard.ts';
import { money, seatName } from '@/lib/roles.ts';
import { SeatStatusPill, timeLeft, shortDate } from '@/components/ui.tsx';
import { AppShell } from '@/components/AppShell.tsx';
import { MoneyChart } from '@/components/MoneyChart.tsx';
import { MiniTable } from '@/components/MiniTable.tsx';
import { getProfile } from '@/lib/users.ts';
import { portfolioImages } from '@/lib/portfolio.ts';
import { getDb } from '@/lib/db.ts';
import { profileAction } from '@/app/actions/account.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { PortfolioPicker } from '@/components/PortfolioPicker.tsx';

export const metadata: Metadata = { title: 'Dashboard' };
export const dynamic = 'force-dynamic';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ tab?: string; welcome?: string; range?: string; money?: string }> }) {
  const sp = await searchParams;
  const user = await requireUser('/dashboard');
  const client = (await getMode()) === 'creator';
  const tab = client ? 'tables' : 'seats';
  const range: RangeKey = isRange(sp.range) ? sp.range : '30d';
  const days = RANGES[range];
  const flow = sp.money === 'out' ? 'out' : sp.money === 'in' ? 'in' : client ? 'out' : 'in';
  const since = new Date(Date.now() - 2 * days * 86_400_000).toISOString();
  const periodStart = new Date(Date.now() - days * 86_400_000).toISOString();

  const [tables, seats, bal, connects, events] = await Promise.all([
    listTables({ ownerId: user.id, status: ['awaiting_funding', 'open', 'closed', 'hidden'], sort: 'new', limit: 100 }),
    seatsOf(user.id),
    balances(user.id),
    connectsFor(user.id),
    moneyEvents(user.id, since),
  ]);
  // Professionals see their public profile first: title, description, previous work and portfolio.
  const me = client ? null : await getProfile(user.id);
  const portfolio = client ? [] : await portfolioImages(user.id);
  const works = client
    ? []
    : await (await getDb()).all<{ name: string; slug: string; image_id: string | null; role_label: string; reward_cents: number; decided_at: string; visibility: string; anonymous: number }>(
        `SELECT pr.name, pr.slug, pr.image_id, s.role_label, s.reward_cents, s.decided_at, pr.visibility, pr.anonymous FROM seats s JOIN products pr ON pr.id = s.product_id
         WHERE s.judge_id = ? AND s.status = 'approved' AND pr.is_test = 0 ORDER BY s.decided_at DESC LIMIT 6`,
        [user.id],
      );
  const inPeriod = events.filter((e) => e.at >= periodStart);
  const earned = inPeriod.filter((e) => e.dir === 'in').reduce((a, e) => a + e.cents, 0);
  const spent = inPeriod.filter((e) => e.dir === 'out').reduce((a, e) => a + e.cents, 0);
  const waiting = tables.reduce((a, t) => a + t.seats.filter((s) => s.status === 'submitted').length, 0);
  const openRoles = tables.filter((t) => t.product.status === 'open').reduce((a, t) => a + t.seats.filter((s) => s.status === 'open').length, 0);
  const chart = series(events, client ? 'out' : 'in', days);
  const activity = events.filter((e) => e.dir === flow && e.at >= periodStart).slice(0, 12);
  const q = (over: Record<string, string>) => {
    const p = new URLSearchParams({ ...(sp.tab ? { tab: sp.tab } : {}), ...(range !== '30d' ? { range } : {}), ...(sp.money ? { money: sp.money } : {}), ...over });
    return `/dashboard?${p.toString()}`;
  };

  const stats = client
    ? [
        { k: 'Spent', v: money(spent) },
        { k: 'Projects', v: String(tables.length) },
        { k: 'Open roles', v: String(openRoles) },
        { k: 'To review', v: String(waiting) },
      ]
    : [
        { k: 'Earned', v: money(earned) },
        { k: 'Awaiting approval', v: money(bal.pendingCents) },
        { k: 'Balance', v: money(bal.availableCents) },
        { k: 'Connects', v: `${connects.left} / ${connects.total}`, id: 'connects' },
      ];

  return (
    <AppShell active="dashboard">
      <div className="db">
        {sp.welcome ? <p className="notice notice-ok">Password updated. You are signed in.</p> : null}
        <div className="db-head">
          <div>
            <p className="db-kicker">{client ? 'Client dashboard' : 'Professional dashboard'}</p>
            <h1 className="db-title">Welcome, {user.name.split(' ')[0]}</h1>
          </div>
          <div className="db-actions db-actions-sm">
            {client ? (
              <Link className="btn btn-ink" href="/submit">
                Post a project
              </Link>
            ) : (
              <Link className="btn btn-ink" href="/tables">
                Find work
              </Link>
            )}
          </div>
        </div>

        {me ? (
          <section className="db-sec db-me">
            <div className="db-card db-me-card">
              <ActionForm action={profileAction} className="db-me-form">
                <label className="field">
                  <span className="label">Title</span>
                  <input className="input" name="headline" defaultValue={me.headline} maxLength={90} placeholder="e.g. Product Designer for SaaS onboarding" />
                </label>
                <label className="field">
                  <span className="label">Description</span>
                  <textarea className="textarea" name="bio" defaultValue={me.bio} maxLength={280} placeholder="What you do best, in a few lines. Clients read this first." />
                </label>
                <div className="row" style={{ ['--gap' as string]: '10px' }}>
                  <SubmitButton pendingText="Saving…">Save</SubmitButton>
                  <Link className="btn" href={`/u/${user.handle}`}>
                    View public profile
                  </Link>
                </div>
              </ActionForm>
              <div className="db-me-side">
                <div>
                  <b className="db-me-h">Previous work</b>
                  {works.length ? (
                    <ul className="db-works">
                      {works.map((w, i) => {
                        const hidden = w.visibility === 'private' || Boolean(w.anonymous);
                        return (
                          <li key={i}>
                            <Link href={hidden ? '#' : `/p/${w.slug}`}>
                              <span className="db-works-img">
                                {w.image_id && !hidden ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={`/api/uploads/${w.image_id}`} alt="" />
                                ) : (
                                  <i>{hidden ? 'Private' : w.name.slice(0, 1)}</i>
                                )}
                              </span>
                              <span>
                                <b>{hidden ? 'Private project' : w.name}</b>
                                <i>
                                  {w.role_label || 'Seat'} · {money(w.reward_cents)}
                                </i>
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="db-none">Approved projects show here and on your profile.</p>
                  )}
                </div>
                <div>
                  <b className="db-me-h">Portfolio</b>
                  <PortfolioPicker initial={portfolio} />
                </div>
              </div>
            </div>
          </section>
        ) : null}

        <section className="db-sec">
          <div className="db-sec-head">
            <h2>Overview</h2>
            <nav className="seg" aria-label="Period">
              {(Object.keys(RANGES) as RangeKey[]).map((r) => (
                <Link key={r} href={q({ range: r })} role="radio" aria-checked={r === range} className="seg-link" title={RANGE_LABEL[r]}>
                  {r === '12m' ? '12M' : r.toUpperCase()}
                </Link>
              ))}
            </nav>
          </div>
          <div className="db-card">
            <div className="db-stats">
              {stats.map((s) => (
                <div key={s.k} id={'id' in s ? s.id : undefined}>
                  <span>{s.k}</span>
                  <b>{s.v}</b>
                </div>
              ))}
            </div>
            <MoneyChart current={chart.current} previous={chart.previous} labels={chart.labels} title={`${client ? 'Spent' : 'Earned'} · ${RANGE_LABEL[range].toLowerCase()}`} />
          </div>
        </section>

        <section className="db-sec">
          <h2>Money</h2>
          <div className="db-card">
            <div className="db-card-head">
              <b>Activity</b>
              <nav className="seg" aria-label="Direction">
                <Link href={q({ money: 'in' })} className="seg-link" role="radio" aria-checked={flow === 'in'}>
                  Money in
                </Link>
                <Link href={q({ money: 'out' })} className="seg-link" role="radio" aria-checked={flow === 'out'}>
                  Money out
                </Link>
              </nav>
            </div>
            {activity.length ? (
              <ul className="db-activity">
                {activity.map((e, i) => (
                  <li key={i}>
                    <span>{e.label}</span>
                    <i>{shortDate(e.at)}</i>
                    <b>
                      {e.dir === 'in' ? '+' : '−'}
                      {money(e.cents)}
                    </b>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="db-none">{flow === 'in' ? 'Incoming payments will appear here.' : 'Outgoing payments will appear here.'}</p>
            )}
            <Link href="/earnings" className="db-card-foot">
              {client ? 'Payments and refunds' : 'Earnings and payouts'}
            </Link>
          </div>
        </section>

        <section className="db-sec" id="work">
          <h2>{client ? 'My projects' : 'My seats'}</h2>
          {tab === 'tables' ? (
            tables.length ? (
              <ul className="db-list">
                {tables.map(({ product: p, seats: s }) => {
                  const pending = s.filter((x) => x.status === 'submitted').length;
                  const pool = s.reduce((a, x) => a + x.reward_cents, 0);
                  return (
                    <li key={p.id}>
                      <Link href={`/p/${p.slug}`}>
                        <MiniTable seats={s.map((x) => ({ role: x.role, cents: x.reward_cents, open: x.status === 'open' }))} size={52} />
                        <span className="db-list-t">
                          <b>{p.name}</b>
                          <i>
                            {s.filter((x) => x.status !== 'open').length}/{s.length} roles filled · {money(pool)} ·{' '}
                            {p.status === 'awaiting_funding' ? 'Awaiting payment' : p.status === 'open' ? timeLeft(p.deadline_at) : p.status}
                          </i>
                        </span>
                        {pending ? <span className="pill pill-dark">{pending} to review</span> : <span className="pill">{p.status === 'awaiting_funding' ? 'Pay to open' : p.status === 'open' ? 'Open' : 'Closed'}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="db-empty">
                <p>No projects yet.</p>
                <Link className="btn btn-ink btn-sm" href="/submit">
                  Publish a project
                </Link>
              </div>
            )
          ) : seats.length ? (
            <ul className="db-list">
              {seats.map((s) => {
                const status = effectiveStatus(s as { status: SeatStatus; hold_expires_at: string | null });
                return (
                  <li key={s.id}>
                    <Link href={`/seat/${s.id}`}>
                      <span className="db-list-t">
                        <b>{s.product_name}</b>
                        <i>
                          {seatName(s)} · {s.status === 'taken' && s.hold_expires_at ? timeLeft(s.hold_expires_at) : `since ${shortDate(s.claimed_at)}`}
                          {s.reward_cents ? ` · ${money(s.reward_cents)}` : ''}
                        </i>
                      </span>
                      <SeatStatusPill status={status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="db-empty">
              <p>No seats yet.</p>
              <Link className="btn btn-ink btn-sm" href="/tables">
                Find a project
              </Link>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
