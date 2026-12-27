import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { JOBS, STATE_CLASS, usd } from '@/components/Showcase.tsx';
import { RoundTableSvg } from '@/components/RoundTable.tsx';
import { ProductArt } from '@/components/ProductArt.tsx';
import { Portrait } from '@/components/Portrait.tsx';
import { hasPhoto, productPhoto } from '@/lib/photos.ts';
import { COUNTRY_OF } from '@/lib/people.ts';
import { ROLES, ROLE_ORDER, inWorkingOrder } from '@/lib/roles.ts';

const STATUS_KEY: Record<string, string> = { Open: 'open', Writing: 'taken', 'Take submitted': 'submitted', Approved: 'approved' };
function SAMPLE_MS(state: string) {
  const items =
    state === 'Approved'
      ? [{ t: 'First findings', s: 'approved' }, { t: 'Final deliverable', s: 'approved' }]
      : state === 'Take submitted'
        ? [{ t: 'First findings', s: 'approved' }, { t: 'Final deliverable', s: 'submitted, waiting for the client' }]
        : state === 'Writing'
          ? [{ t: 'First findings', s: 'active · due in 2 days' }, { t: 'Final deliverable', s: 'active' }]
          : [{ t: 'First findings', s: 'starts when someone takes the role' }];
  return { items, total: items.length, done: items.filter((m) => m.s === 'approved').length };
}

export function generateStaticParams() {
  return JOBS.map((j) => ({ id: j.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const j = JOBS.find((x) => x.id === id);
  return j ? { title: `${j.name} (example table)`, description: j.brief } : { title: 'Example not found' };
}

export default async function ExamplePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const job = JOBS.find((x) => x.id === id);
  if (!job) notFound();
  const rows = inWorkingOrder(job.rows);
  const pool = rows.reduce((a, r) => a + r.cents, 0);
  const open = rows.filter((r) => r.state === 'Open').length;
  return (
    <div className="wrap section">
      <p className="notice small" style={{ marginBottom: 24 }}>
        This is an example table that shows how a real one works. <Link className="link" href="/submit">Put your own product on the table</Link> to get the same page.
      </p>
      <header className="row row-wrap pg-head" style={{ ['--gap' as string]: '20px', alignItems: 'flex-start', marginBottom: 36 }}>
        <ProductArt kind={job.art} size={96} photo={productPhoto(job.id)} />
        <div className="grow" style={{ minWidth: 240 }}>
          <h1 className="h2 pg-title">{job.name}</h1>
          <p className="lead" style={{ marginTop: 4 }}>{job.brief}</p>
          <div className="tags" style={{ marginTop: 10 }}>
            <span className="pill pill-ok">Open</span>
            <span>{job.kind}</span>
            <span className="sep" />
            <span>by {job.owner}</span>
          </div>
        </div>
      </header>

      <div className="stack" style={{ ['--gap' as string]: '44px' }}>
        <section aria-labelledby="t">
          <h2 id="t" className="h2" style={{ marginBottom: 6 }}>The table</h2>
          <p className="muted small" style={{ marginBottom: 8 }}>{open} of {job.rows.length} seats open · {usd(pool)} in seats</p>
          <RoundTableSvg
            seats={rows.map((r, i) => ({ id: `${job.id}-${i}`, role: r.role, open: r.state === 'Open', judgeName: r.state === 'Open' ? null : r.person, rewardCents: r.cents, person: r.state === 'Open' ? undefined : r.person, photo: hasPhoto(r.person), working: r.state === 'Writing' }))}
            bottle={false}
            rotation={18}
            lit={null}
            portraits
            idPrefix={`ex-${job.id}`}
            label={`${job.name} table`}
            centerTitle={job.name}
            centerSub={usd(pool)}
          />
          <section className="flow" aria-label="Task flow">
            <div className="flow-head">
              <h3 className="h3">Task flow</h3>
              <span className="flow-note">The client chooses who starts (several at once is fine), or spins the bottle when unsure.</span>
            </div>
            <div className="flow-working">
              <span className="flow-dot" aria-hidden />
              <span>
                <b>Working now:</b> {rows.filter((r) => r.state === 'Writing').map((r) => `${r.person} (${ROLES[r.role].name})`).join(', ') || 'nobody yet'}
              </span>
            </div>
            <div className="flow-modes" aria-hidden="true">
              <button type="button" className="on" tabIndex={-1}>I choose who starts</button>
              <button type="button" tabIndex={-1}>Spin the bottle</button>
            </div>
          </section>
        </section>

        <section aria-labelledby="p">
          <h2 id="p" className="h2" style={{ marginBottom: 14 }}>Who is at the table</h2>
          <div className="prof-grid">
            {rows.map((r, i) => {
              const isWorking = r.state === 'Writing';
              const ms = SAMPLE_MS(r.state);
              return (
                <article key={r.role + r.person} className={`prof${r.state === 'Open' ? ' prof-open' : ''}${isWorking ? ' prof-working' : ''}`} style={{ ['--c' as string]: ROLES[r.role].color }}>
                  <div className="prof-top">
                    {r.state === 'Open' ? (
                      <span className="prof-av prof-ghost" aria-hidden="true">+</span>
                    ) : (
                      <span className="prof-av"><Portrait name={r.person} size={52} photo={hasPhoto(r.person)} flag={COUNTRY_OF[r.person]} /></span>
                    )}
                    <div className="prof-who">
                      <b>{r.state === 'Open' ? 'Open role' : r.person}</b>
                      <span className="prof-role">{ROLES[r.role].name}</span>
                      <span className="prof-head">Step {i + 1} · {ROLE_ORDER[r.role].step}</span>
                    </div>
                  </div>
                  <div className="prof-status">
                    {isWorking ? <span className="prof-pill working">● Working now</span> : <span className={`prof-pill s-${STATUS_KEY[r.state]}`}>{r.state}</span>}
                    {r.state === 'Open' ? <span className="prof-pill promoted">Promoted vacancy</span> : null}
                  </div>
                  <dl className="prof-facts">
                    <div><dt>Pay</dt><dd>{usd(r.cents)} fixed</dd></div>
                    <div><dt>Milestones</dt><dd>{ms.done}/{ms.total} done · {usd(Math.round(r.cents * 0.6))} planned</dd></div>
                    <div><dt>Tasks</dt><dd>{usd(Math.round(r.cents * 0.4))} planned</dd></div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-labelledby="s">
          <h2 id="s" className="h2" style={{ marginBottom: 6 }}>Seats and takes</h2>
          <p className="muted small" style={{ marginBottom: 12 }}>Open a seat to see its deliverable, milestones and the private messages between the client and the professional.</p>
          <div className="stack" style={{ ['--gap' as string]: '10px' }}>
            {rows.map((r, i) => {
              const isWorking = r.state === 'Writing';
              const ms = SAMPLE_MS(r.state);
              return (
                <details key={r.role + r.person} className={`sx${isWorking ? ' sx-working' : ''}`} open={i === 0}>
                  <summary className="sx-sum">
                    <span className="sx-dot" style={{ background: ROLES[r.role].color }} aria-hidden />
                    <span className="sx-t">
                      <b>Step {i + 1} · {ROLES[r.role].name}</b>
                      <span>{r.state === 'Open' ? 'Nobody yet' : r.person}</span>
                    </span>
                    {isWorking ? <span className="prof-pill working">● Working now</span> : <span className={`prof-pill s-${STATUS_KEY[r.state]}`}>{r.state}</span>}
                    <span className="sx-pay num">{usd(r.cents)}</span>
                  </summary>
                  <div className="sx-body">
                    <div className="sx-sec">
                      <h4>Deliverable</h4>
                      <p className="seat-asks">{ROLES[r.role].asks}</p>
                      {r.take ? <p className="small showcase-take" style={{ marginTop: 8 }}>“{r.take}”</p> : <p className="tiny muted">{r.state === 'Open' ? 'Waiting for someone to take this role.' : 'In progress. The deliverable appears here when it is submitted.'}</p>}
                    </div>
                    <div className="sx-sec">
                      <h4>Milestones</h4>
                      <ul className="sx-ms">
                        {ms.items.map((m) => (
                          <li key={m.t}><b>{m.t}</b><span>{m.s}</span></li>
                        ))}
                      </ul>
                    </div>
                    {r.state !== 'Open' ? (
                      <div className="sx-sec">
                        <h4>Messages between {job.owner.split(' ')[0]} and {r.person.split(' ')[0]}</h4>
                        <ul className="sx-chat">
                          <li className="c"><b>{job.owner}</b><span>Thanks for taking this. What do you need from me to start?</span></li>
                          <li className="p"><b>{r.person}</b><span>A test account and the two flows you care about most. I will log time as I go.</span></li>
                          {r.take ? <li className="c"><b>{job.owner}</b><span>Read it. Very clear, approving now.</span></li> : null}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <div className="card card-mist stack" style={{ ['--gap' as string]: '10px' }}>
          <h2 className="h3">Want a table like this?</h2>
          <p className="small muted">Pick the roles you need, set your budget, and share a link or a screenshot. Each approved take is paid the price you set.</p>
          <div className="row row-wrap" style={{ ['--gap' as string]: '10px' }}>
            <Link className="btn btn-ember" href="/submit">Put your product on the table</Link>
            <Link className="btn" href="/tables">Find a project</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
