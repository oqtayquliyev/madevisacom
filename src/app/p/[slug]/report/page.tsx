import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProductBySlug, seatsFor } from '@/lib/tables.ts';
import { takesForProduct } from '@/lib/takes.ts';
import { buildReport } from '@/lib/report.ts';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { safeEqual } from '@/lib/crypto.ts';
import { ROLES } from '@/lib/roles.ts';
import { TakeView } from '@/components/TakeView.tsx';
import { PrintButton } from '@/components/PrintButton.tsx';
import { RoleBadge, Tile, shortDate } from '@/components/ui.tsx';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Table report', robots: { index: false, follow: false } };

export default async function ReportPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> }) {
  const { slug } = await params;
  const { t } = await searchParams;
  const p = await getProductBySlug(slug);
  if (!p) notFound();
  const user = await currentUser();
  const allowed = user?.id === p.owner_id || (await isAdmin(user)) || (typeof t === 'string' && safeEqual(t, p.report_token));
  if (!allowed) notFound(); // same answer for "missing" and "not yours"

  const seats = (await seatsFor([p.id])).get(p.id) ?? [];
  const r = buildReport(p, seats, await takesForProduct(p.id));

  return (
    <div className="wrap wrap-narrow section stack" style={{ ['--gap' as string]: '36px' }}>
      <header className="stack" style={{ ['--gap' as string]: '14px' }}>
        <div className="row spread row-wrap no-print">
          <Link href={`/p/${p.slug}`} className="small muted">
            Back to the table
          </Link>
          <PrintButton />
        </div>
        <div className="row" style={{ ['--gap' as string]: '14px' }}>
          <Tile name={p.name} seed={p.id} />
          <div>
            <p className="small muted">Table report · {shortDate(new Date().toISOString())}</p>
            <h1 className="h2">{p.name}</h1>
          </div>
        </div>
        <p className="lead" style={{ maxWidth: 'none' }}>
          {r.summary}
        </p>
        {r.sections.some((s) => s.pending) ? <p className="notice notice-warn small">Takes marked “awaiting decision” have not been approved yet.</p> : null}
      </header>

      {r.sections.length ? (
        <>
          <section className="stats" aria-label="Summary">
            <div className="stat">
              <b>{r.averageScore ?? '—'}</b>
              <span>Average score /10</span>
            </div>
            <div className="stat">
              <b>
                {r.sections.length}/{seats.length}
              </b>
              <span>Seats with a take</span>
            </div>
            <div className="stat">
              <b>{r.agreement === 'agree' ? 'Agree' : r.agreement === 'split' ? 'Split' : r.agreement === 'mixed' ? 'Mixed' : '—'}</b>
              <span>{r.scoreSpread !== null ? `Score spread of ${r.scoreSpread}` : 'Needs two scores'}</span>
            </div>
          </section>

          <section>
            <h2 className="h3" style={{ marginBottom: 12 }}>
              Top five improvements
            </h2>
            <ol className="stack" style={{ ['--gap' as string]: '10px', paddingLeft: 22, margin: 0 }}>
              {r.topFixes.map((f, i) => (
                <li key={i}>
                  <span>{f.text}</span> <span className="tiny" style={{ color: ROLES[f.role].color, fontWeight: 700 }}>· {ROLES[f.role].name}</span>
                </li>
              ))}
            </ol>
            <p className="tiny muted" style={{ marginTop: 10 }}>Each seat’s highest-priority fix first, in seat order.</p>
          </section>

          {r.conflict ? (
            <section className="card card-mist">
              <h2 className="h3" style={{ marginBottom: 8 }}>
                Where the table disagrees
              </h2>
              <p className="small" style={{ color: 'var(--ink-2)' }}>
                The {ROLES[r.conflict.high.seat.role].name.toLowerCase()} scored it {r.conflict.high.take.score}/10 (“{r.conflict.high.take.headline}”), while the{' '}
                {ROLES[r.conflict.low.seat.role].name.toLowerCase()} gave {r.conflict.low.take.score}/10 (“{r.conflict.low.take.headline}”). Read both takes before acting on either.
              </p>
            </section>
          ) : null}

          {r.opinions.length ? (
            <section>
              <h2 className="h3" style={{ marginBottom: 8 }}>
                Not yet validated
              </h2>
              <p className="small" style={{ color: 'var(--ink-2)' }}>
                {r.opinions.map((s) => ROLES[s.seat.role].name).join(', ')} {r.opinions.length === 1 ? 'shared an opinion' : 'shared opinions'} without hands-on testing. Treat those points as hypotheses to check.
                {r.tested.length ? ` ${r.tested.map((s) => ROLES[s.seat.role].name).join(', ')} reported tested findings.` : ''}
              </p>
            </section>
          ) : null}

          <section className="stack" style={{ ['--gap' as string]: '14px' }}>
            <h2 className="h3">Every take</h2>
            {r.sections.map((s) => (
              <article key={s.seat.id} className="seat">
                <div className="seat-head">
                  <RoleBadge role={s.seat.role} />
                  <div className="grow">
                    <p className="seat-name">{ROLES[s.seat.role].name}</p>
                    <p className="tiny muted">{s.seat.judge_name}</p>
                  </div>
                  {s.seat.is_top ? <span className="pill pill-dark">Got the bottle</span> : null}
                  {s.pending ? <span className="pill pill-warn">Awaiting decision</span> : null}
                </div>
                <TakeView take={s.take} role={s.seat.role} />
              </article>
            ))}
          </section>
        </>
      ) : (
        <div className="empty">
          <h3 className="h3">Nothing to report yet</h3>
          <p className="small">The report fills in as reviewers submit their takes.</p>
        </div>
      )}
      {r.openSeats ? <p className="small muted">{r.openSeats} seat{r.openSeats === 1 ? ' is' : 's are'} still open or in progress.</p> : null}
    </div>
  );
}
