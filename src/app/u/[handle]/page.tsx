import Link from 'next/link';
import { PortfolioFeature, PortfolioGrid } from '@/components/PortfolioGallery.tsx';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getProfileByHandle } from '@/lib/users.ts';
import { reputation } from '@/lib/takes.ts';
import { getDb } from '@/lib/db.ts';
import { ROLES, type RoleKey } from '@/lib/roles.ts';
import { reviewerRecord } from '@/lib/records.ts';
import { badgesFor, trustFor } from '@/lib/trust.ts';
import { countryName, isPro, proLabel } from '@/lib/pros.ts';
import { currentUser } from '@/lib/session.ts';
import { Avatar, shortDate } from '@/components/ui.tsx';
import { IImage, ILink, IPin } from '@/components/Icons.tsx';
import { Stars } from '@/components/ProBits.tsx';
import { AppShell } from '@/components/AppShell.tsx';
import { portfolioImages } from '@/lib/portfolio.ts';
import { SaveReviewerButton } from '@/components/WorkflowForms.tsx';
import { getMode } from '@/lib/mode.ts';
import { clientFacts } from '@/lib/jobView.ts';
import { shortName } from '@/lib/pros.ts';
import { money } from '@/lib/roles.ts';
import type { Profile } from '@/lib/users.ts';
import { SkillChips, SkillExpand } from '@/components/human/SkillChips.tsx';
import { capLabel, roleOwnsSync, skillChipsFor } from '@/lib/human/store.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ handle: string }> }): Promise<Metadata> {
  const p = await getProfileByHandle((await params).handle);
  return { title: p && isPro(p) ? `${p.name} · ${p.headline || 'Professional'}` : 'Profile' };
}

const usd = (c: number) => `$${(c / 100).toLocaleString('en-US', { maximumFractionDigits: c % 100 ? 2 : 0 })}`;

export default async function ProfilePage({ params, searchParams }: { params: Promise<{ handle: string }>; searchParams: Promise<{ tab?: string }> }) {
  const p = await getProfileByHandle((await params).handle);
  if (!p || p.is_test) notFound();
  const viewer = await currentUser();
  const own = viewer?.id === p.id;

  // Clients are private, like on Upwork: no public page, only a short record on their projects.
  // The owner sees their own client profile when they are in Client mode (or registered only as a client).
  const clientView = own && (!isPro(p) || (await getMode()) === 'creator');
  if (clientView) return <AppShell active="profile">{await clientProfile(p)}</AppShell>;
  if (!isPro(p)) {
    return (
      <div className="wrap wrap-narrow section" style={{ textAlign: 'center' }}>
        <Avatar name={p.name} seed={p.handle} size={72} />
        <h1 className="h2" style={{ marginTop: 14 }}>
          This profile is private
        </h1>
        <p className="muted" style={{ marginTop: 8 }}>
          Client profiles are private.
        </p>
      </div>
    );
  }

  const db = await getDb();
  const [rep, rec, badges, trust] = await Promise.all([reputation(p.id), reviewerRecord(p.id), badgesFor(p.id), trustFor(p.id)]);
  const earned = await db.get<{ total: number }>("SELECT COALESCE(SUM(amount_cents), 0) AS total FROM ledger_entries WHERE user_id = ? AND kind IN ('reward','reversal')", [p.id]);
  const history = await db.all<{ role: RoleKey; role_label: string; image_id: string | null; category: string; is_top: number; decided_at: string; name: string; slug: string; reward_cents: number; anonymous: number; visibility: string; q: number | null; headline: string | null }>(
    `SELECT s.role, s.role_label, s.is_top, s.decided_at, pr.name, pr.slug, pr.image_id, pr.category, s.reward_cents, pr.anonymous, pr.visibility,
       (SELECT (COALESCE(t.q_relevance,0) + COALESCE(t.q_specific,0) + COALESCE(t.q_actionable,0) + COALESCE(t.q_evidence,0)) / 4.0 FROM takes t WHERE t.seat_id = s.id AND t.q_relevance IS NOT NULL) AS q,
       (SELECT t.headline FROM takes t WHERE t.seat_id = s.id) AS headline
     FROM seats s JOIN products pr ON pr.id = s.product_id
     WHERE s.judge_id = ? AND s.status = 'approved' AND pr.status <> 'hidden' AND pr.is_test = 0 ORDER BY s.decided_at DESC LIMIT 20`,
    [p.id],
  );
  const saved = viewer && !own ? Boolean(await db.get('SELECT 1 AS x FROM saved_reviewers WHERE owner_id = ? AND reviewer_id = ?', [viewer.id, p.id])) : false;
  const successRate = rec.approvalRate;
  const label = proLabel({ approved: rec.approved, successRate, identity_verified: Boolean(p.identity_verified_at) });
  const langs = p.languages ? p.languages.split(',') : [];
  const back = `/u/${p.handle}`;
  const featured = history.find((h) => h.image_id && h.visibility !== 'private' && !h.anonymous);
  const portfolio = await portfolioImages(p.id);
  const reviews = history.filter((h) => h.q !== null && h.q !== undefined);
  const page = (
    <div className="wrap section pf">
      <section className="pf-head">
        <div className="pf-id">
          <div className="pf-top">
            <span className="pf-av">
              <Avatar name={p.name} seed={p.handle} size={84} src={p.avatar_id ? `/api/uploads/${p.avatar_id}` : null} />
              <i className={p.available ? 'on' : ''} aria-hidden="true" />
            </span>
            <div className="pf-badges">
              <span className={`pf-avail${p.available ? ' on' : ''}`}>{p.available ? 'Available for work' : 'Not available'}</span>
              {label ? <span className="pf-tag">{label}</span> : null}
              {p.identity_verified_at ? <span className="pf-tag">ID verified</span> : null}
            </div>
          </div>
          <h1 className="pf-name">{p.name}</h1>
          <p className="pf-headline">{p.headline || 'Professional'}</p>
          <ProfileStrengths specs={p.specializations.length ? p.specializations : p.skills.map((r) => ROLES[r].name)} declared={p.human_skills} own={own} />
          <div className="pf-actions">
            {own ? (
              <Link className="btn btn-ink" href="/pro/setup">
                Edit profile
              </Link>
            ) : viewer ? (
              <SaveReviewerButton reviewerId={p.id} back={back} saved={saved} />
            ) : (
              <Link className="btn btn-ink" href={`/login?next=${encodeURIComponent(back)}`}>
                Sign in to invite
              </Link>
            )}
            {p.linkedin_url ? (
              <a className="pf-round" href={p.linkedin_url} target="_blank" rel="noopener noreferrer nofollow" aria-label="LinkedIn profile">
                in
              </a>
            ) : null}
            {p.portfolio_url ? (
              <a className="pf-round" href={p.portfolio_url} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label="Portfolio">
                <ILink size={17} />
              </a>
            ) : null}
          </div>
          <dl className="pf-stats">
            <div>
              <dt>Earned</dt>
              <dd>{usd(Number(earned?.total ?? 0))}</dd>
            </div>
            <div>
              <dt>Hired</dt>
              <dd>{rec.approved}x</dd>
            </div>
            <div>
              <dt>Rating</dt>
              <dd>{rec.avgQuality === null ? '–' : rec.avgQuality.toFixed(1)}</dd>
            </div>
            <div>
              <dt>Success</dt>
              <dd>{successRate === null ? '–' : `${Math.round(successRate * 100)}%`}</dd>
            </div>
          </dl>
          <section className="pf-about2" aria-label="About">
            <h2 className="pf-h">About</h2>
            {p.bio ? <p className="pre">{p.bio}</p> : <p className="muted">{own ? 'Add an overview on Edit profile: what you do best and how you like to work.' : 'No overview yet.'}</p>}
            <dl className="pf-facts">
              <div>
                <dt>Experience</dt>
                <dd>{p.years_experience === null ? '–' : `${p.years_experience} years`}</dd>
              </div>
              <div>
                <dt>Rate</dt>
                <dd>
                  {[p.hourly_rate_cents ? `${usd(p.hourly_rate_cents)}/h` : '', p.rate_cents ? `from ${usd(p.rate_cents)}` : ''].filter(Boolean).join(' · ') || 'On request'}
                </dd>
              </div>
              <div>
                <dt>Languages</dt>
                <dd>{langs.length ? langs.join(', ') : '–'}</dd>
              </div>
              <div>
                <dt>On time</dt>
                <dd>{rec.onTimeRate === null ? '–' : `${Math.round(rec.onTimeRate * 100)}%`}</dd>
              </div>
              <div>
                <dt>Level</dt>
                <dd>{trust.label}</dd>
              </div>
              <div>
                <dt>Member since</dt>
                <dd>{shortDate(p.created_at)}</dd>
              </div>
              {p.country ? (
                <div>
                  <dt>Location</dt>
                  <dd>{countryName(p.country)}</dd>
                </div>
              ) : null}
              {rep.byRole.length ? (
                <div>
                  <dt>Roles</dt>
                  <dd>
                    {rep.byRole.map((r) => `${ROLES[r.role].name} (${r.approved})`).join(', ')}
                    {badges.length ? ' · badges: ' + badges.map((b) => ROLES[b as RoleKey]?.name ?? b).join(', ') : ''}
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>
        </div>
        <div className="pf-feature">
          {portfolio.length ? (
            <PortfolioFeature ids={portfolio} name={p.name} />
          ) : featured ? (
            <Link href={`/p/${featured.slug}`} className="pf-feature-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/uploads/${featured.image_id}`} alt={featured.name} />
              <span>{featured.name}</span>
            </Link>
          ) : own ? (
            <Link href="/pro/setup" className="pf-feature-empty">
              <IImage size={26} />
              <b>Add featured work</b>
              <span>Add a portfolio link, or finish a project with an image.</span>
            </Link>
          ) : (
            <div className="pf-feature-empty pf-feature-quiet">
              <IImage size={26} />
              <span>No featured work yet</span>
            </div>
          )}
        </div>
      </section>

      <section className="pf-work-all" aria-label="Work and reviews">
        <h2 className="pf-h">
          Work and reviews
          {reviews.length ? (
            <span className="pf-h-n">
              <Stars value={reviews.reduce((t, h) => t + Number(h.q), 0) / reviews.length} /> {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
            </span>
          ) : null}
        </h2>
        <PortfolioGrid ids={portfolio} name={p.name} />
        {history.length ? (
          <ul className="pf-wr">
            {history.map((h, i) => {
              const hidden = h.visibility === 'private' || Boolean(h.anonymous);
              const inner = (
                <>
                  <span className="pf-thumb pg-fit">
                    {h.image_id && !hidden ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={`/api/uploads/${h.image_id}`} alt="" loading="lazy" />
                    ) : (
                      <span className="pf-thumb-ph">{hidden ? 'Private project' : h.name}</span>
                    )}
                  </span>
                  <span className="pf-wr-t">
                    <b>{hidden ? 'Private project' : h.name}</b>
                    <i>
                      {h.role_label || ROLES[h.role].name} · {shortDate(h.decided_at)}
                    </i>
                    {h.headline && !hidden ? <q>{h.headline}</q> : null}
                  </span>
                  <span className="pf-wr-r">
                    {h.q !== null && h.q !== undefined ? <Stars value={Number(h.q)} /> : <em>Not rated</em>}
                    <b>{usd(h.reward_cents)}</b>
                  </span>
                </>
              );
              return <li key={i}>{hidden ? <div className="pf-wr-row">{inner}</div> : <Link className="pf-wr-row" href={`/p/${h.slug}`}>{inner}</Link>}</li>;
            })}
          </ul>
        ) : portfolio.length ? null : (
          <div className="pf-empty">
            <b>No work yet</b>
            <span>{own ? 'Approved projects and their reviews appear here.' : 'Nothing to show yet.'}</span>
            {own ? (
              <Link className="btn btn-ink btn-sm" href="/tables">
                Find a project
              </Link>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
  return own ? <AppShell active="profile">{page}</AppShell> : page;
}

/** The client's own profile: hiring record and projects. Nothing about earnings, portfolio or services. */
async function clientProfile(p: Profile) {
  const db = await getDb();
  const facts = (await clientFacts([p.id])).get(p.id);
  const projects = await db.all<{ name: string; slug: string; status: string; created_at: string; seats: number; pool: number }>(
    `SELECT pr.name, pr.slug, pr.status, pr.created_at, COUNT(s.id) AS seats, COALESCE(SUM(s.reward_cents), 0) AS pool
     FROM products pr LEFT JOIN seats s ON s.product_id = pr.id WHERE pr.owner_id = ? AND pr.status <> 'hidden' AND pr.is_test = 0
     GROUP BY pr.id ORDER BY pr.created_at DESC LIMIT 20`,
    [p.id],
  );
  const hire = facts?.hireRate ?? null;
  return (
    <div className="wrap section pf">
      <section className="pf-head pf-head-client">
        <div className="pf-id">
          <div className="pf-top">
            <span className="pf-av">
              <Avatar name={p.name} seed={p.handle} size={84} src={p.avatar_id ? `/api/uploads/${p.avatar_id}` : null} />
            </span>
            <div className="pf-badges">
              <span className="pf-tag">Client</span>
              {facts?.paymentVerified ? <span className="pf-tag good">Payment verified</span> : <span className="pf-tag">Payment unverified</span>}
            </div>
          </div>
          <h1 className="pf-name">{shortName(p.name)}</h1>
          <p className="pf-headline">Professionals see you as “{shortName(p.name)}”. Your company stays private.</p>
          <div className="pf-actions">
            <Link className="btn btn-ink" href="/profile/edit">
              Edit client profile
            </Link>
            <Link className="btn" href="/submit">
              Post a project
            </Link>
          </div>
          <dl className="pf-stats">
            <div>
              <dt>Spent</dt>
              <dd>{money(facts?.spentCents ?? 0)}</dd>
            </div>
            <div>
              <dt>Projects</dt>
              <dd>{facts?.projects ?? 0}</dd>
            </div>
            <div>
              <dt>Hire rate</dt>
              <dd className={hire === null ? '' : hire >= 0.6 ? 'good' : 'bad'}>{hire === null ? '–' : `${Math.round(hire * 100)}%`}</dd>
            </div>
            <div>
              <dt>Rating</dt>
              <dd>{facts?.rating == null ? '–' : facts.rating.toFixed(1)}</dd>
            </div>
          </dl>
        </div>
        <div className="pf-about pf-about-client">
          <div>
            <b>About</b>
            {p.bio ? <p className="pre">{p.bio}</p> : <p className="muted">Tell professionals what you build and who you like to hire. <Link className="link" href="/profile/edit">Add it</Link></p>}
          </div>
          <dl className="pf-facts">
            <div>
              <dt>Location</dt>
              <dd>{p.country ? countryName(p.country) : '–'}</dd>
            </div>
            <div>
              <dt>Member since</dt>
              <dd>{shortDate(p.created_at)}</dd>
            </div>
            <div>
              <dt>Cancelled</dt>
              <dd className={facts?.cancelled ? 'bad' : 'good'}>{facts?.cancelled ?? 0}</dd>
            </div>
          </dl>
        </div>
      </section>
      <h2 className="h3" style={{ margin: '28px 0 12px' }}>
        Your projects
      </h2>
      {projects.length ? (
        <ul className="db-list">
          {projects.map((x) => (
            <li key={x.slug}>
              <Link href={`/p/${x.slug}`}>
                <span className="db-list-t">
                  <b>{x.name}</b>
                  <i>
                    {Number(x.seats)} roles · {money(Number(x.pool))} · posted {shortDate(x.created_at)}
                  </i>
                </span>
                <span className="pill">{x.status === 'awaiting_funding' ? 'Pay to open' : x.status === 'open' ? 'Open' : 'Closed'}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="pf-empty">
          <b>No projects yet</b>
          <Link className="btn btn-ink btn-sm" href="/submit">
            Post a project
          </Link>
        </div>
      )}
    </div>
  );
}


/** Professional expertise (roles) with their typical human skills, and the strengths the person declares themselves. */
function ProfileStrengths({ specs, declared, own }: { specs: string[]; declared: string[]; own: boolean }) {
  if (!specs.length && !declared.length) return null;
  return (
    <div className="pf-hs">
      {declared.length ? (
        <div className="pf-hs-row">
          <span className="pf-hs-k" title="Described by the professional. Check their work and reviews below.">Human strengths</span>
          <SkillChips skills={declared.map((id) => ({ id, name: capLabel(id) }))} max={8} />
        </div>
      ) : own ? (
        <p className="tiny muted" style={{ margin: 0 }}>
          Add the human strengths you bring in <Link className="link" href="/pro/setup">your profile</Link>.
        </p>
      ) : null}
      {specs.length ? (
        <ul className="pf-hs-specs" aria-label="Roles">
          {specs.slice(0, 4).map((t) => (
            <li key={t}>
              <b>{t}</b>
              <SkillExpand skills={skillChipsFor(t)} label="Typical human skills" />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
