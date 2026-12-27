import Link from 'next/link';
import { notFound } from 'next/navigation';
import { adminUserDetail, type AdminUserRecord } from '@/lib/admin.ts';
import { banAction, identityAction } from '@/app/actions/admin.ts';
import { Avatar, ago, shortDate } from '@/components/ui.tsx';
import { usd } from '@/lib/budget.ts';
import { capLabel } from '@/lib/human/store.ts';

export const dynamic = 'force-dynamic';

const when = (iso: unknown) => (typeof iso === 'string' && iso ? `${shortDate(iso)} · ${ago(iso)}` : '—');
const lines = (v: unknown) =>
  String(v ?? '')
    .split(/\n|,/)
    .map((s) => s.trim())
    .filter(Boolean);

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  const empty = children === null || children === undefined || children === '' || children === '—';
  return (
    <div className="au-f">
      <dt>{label}</dt>
      <dd className={empty ? 'muted' : ''}>{empty ? '—' : children}</dd>
    </div>
  );
}

function Chips({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <span className="au-chips">
      {items.map((s) => (
        <span key={s} className="pill">
          {s}
        </span>
      ))}
    </span>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card au-card">
      <h2 className="h4">{title}</h2>
      <dl className="au-grid">{children}</dl>
    </section>
  );
}

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await adminUserDetail(id);
  if (!d) notFound();
  const u = d.user as AdminUserRecord & Record<string, never>;
  const s = (k: string) => (u[k] === null || u[k] === undefined || u[k] === '' ? null : String(u[k]));
  const isPro = s('account_type') === 'pro';
  const humanSkills = lines(u.human_skills).map((x) => capLabel(x));

  return (
    <div className="stack au">
      <Link className="small link" href="/admin/users">
        ← All users
      </Link>

      <header className="card au-head">
        <Avatar name={s('name') || s('handle') || '?'} seed={s('handle') || id} size={72} src={s('avatar_id') ? `/api/uploads/${s('avatar_id')}` : null} />
        <div className="au-who">
          <h1 className="h2">{s('name') || `@${s('handle')}`}</h1>
          <p className="muted">
            @{s('handle')} · <a className="link" href={`mailto:${s('email')}`}>{s('email')}</a>
          </p>
          <div className="au-chips">
            <span className="pill">{isPro ? 'Professional' : s('account_type') ? s('account_type') : 'Client'}</span>
            {u.banned_at ? <span className="pill pill-bad">Suspended</span> : <span className="pill pill-ok">Active</span>}
            {u.deleted_at ? <span className="pill pill-bad">Deleted {shortDate(s('deleted_at'))}</span> : null}
            {u.email_verified_at ? <span className="pill pill-ok">Email verified</span> : <span className="pill pill-warn">Email unverified</span>}
            {u.identity_verified_at ? <span className="pill pill-ok">Identity verified</span> : null}
            {u.totp_enabled_at ? <span className="pill pill-ok">2FA on</span> : null}
            {u.email_flag ? <span className="pill pill-warn">Email: {s('email_flag')}</span> : null}
            {u.creator_warned_at ? <span className="pill pill-bad">Creator warned</span> : null}
            {Number(u.is_test) ? <span className="pill">Test account</span> : null}
            {d.linked.length ? <span className="pill pill-warn">{d.linked.length} linked account{d.linked.length > 1 ? 's' : ''}</span> : null}
          </div>
        </div>
        <div className="au-act">
          {isPro || s('headline') ? (
            <Link className="btn btn-sm btn-ghost" href={`/u/${s('handle')}`}>
              Public profile
            </Link>
          ) : null}
          <form action={identityAction}>
            <input type="hidden" name="userId" value={id} />
            <input type="hidden" name="on" value={u.identity_verified_at ? '0' : '1'} />
            <button className="btn btn-sm btn-ghost">{u.identity_verified_at ? 'Remove ID badge' : 'Mark ID verified'}</button>
          </form>
          <form action={banAction}>
            <input type="hidden" name="userId" value={id} />
            <input type="hidden" name="banned" value={u.banned_at ? '0' : '1'} />
            <button className={`btn btn-sm ${u.banned_at ? '' : 'btn-danger'}`}>{u.banned_at ? 'Restore' : 'Suspend'}</button>
          </form>
        </div>
      </header>

      <div className="au-stats">
        {[
          ['Projects', d.counts.projects],
          ['Seats taken', d.counts.seats],
          ['Reviews written', d.counts.takes],
          ['Messages', d.counts.messages],
          ['Seat requests', d.counts.requests],
          ['Projects viewed', d.counts.views],
          ['Hours logged', Math.round((d.counts.minutesLogged / 60) * 10) / 10],
          ['XP', d.xp],
        ].map(([k, v]) => (
          <div key={k as string} className="card au-stat">
            <span className="tiny muted">{k}</span>
            <strong>{v}</strong>
          </div>
        ))}
      </div>

      <div className="au-cols">
        <Block title="Account">
          <Field label="User ID"><code className="tiny">{id}</code></Field>
          <Field label="Joined">{when(u.created_at)}</Field>
          <Field label="Onboarded">{when(u.onboarded_at)}</Field>
          <Field label="Email verified">{when(u.email_verified_at)}</Field>
          <Field label="Sign-in methods">
            {[d.signIn.google ? 'Google' : null, d.signIn.password ? 'Email + password' : null].filter(Boolean).join(', ') || null}
          </Field>
          <Field label="Last sign-in">{when(d.sessions.lastSignIn)}</Field>
          <Field label="Sessions">{`${d.sessions.active} active · ${d.sessions.total} in total`}</Field>
          <Field label="Two-factor">{u.totp_enabled_at ? `On since ${shortDate(s('totp_enabled_at'))}` : 'Off'}</Field>
          <Field label="Email notifications">{Number(u.notify_email) ? 'On' : 'Off'}</Field>
          <Field label="Match alerts">{Number(u.match_alerts) ? 'On' : 'Off'}</Field>
          <Field label="Inbox">{`${d.counts.notifications} notifications · ${d.counts.unread} unread`}</Field>
          <Field label="Sign-up source">{s('signup_key')}</Field>
        </Block>

        <Block title={isPro ? 'Professional profile' : 'Profile'}>
          <Field label="Headline">{s('headline')}</Field>
          <Field label="Bio">{s('bio')}</Field>
          <Field label="Specializations"><Chips items={lines(u.specializations)} /></Field>
          <Field label="Human skills"><Chips items={humanSkills} /></Field>
          <Field label="Skills"><Chips items={lines(u.skills)} /></Field>
          <Field label="Languages"><Chips items={lines(u.languages)} /></Field>
          <Field label="Experience">{s('years_experience') ? `${s('years_experience')} years` : null}</Field>
          <Field label="Rate">
            {[Number(u.hourly_rate_cents) ? `${usd(Number(u.hourly_rate_cents))}/h` : null, Number(u.rate_cents) ? `${usd(Number(u.rate_cents))} per project` : null].filter(Boolean).join(' · ') || null}
          </Field>
          <Field label="Available">{u.available === null || u.available === undefined ? null : Number(u.available) ? 'Yes' : 'No'}</Field>
          <Field label="LinkedIn">{s('linkedin_url') ? <a className="link" href={s('linkedin_url')!} target="_blank" rel="noreferrer noopener">{s('linkedin_url')}</a> : null}</Field>
          <Field label="Portfolio">{s('portfolio_url') ? <a className="link" href={s('portfolio_url')!} target="_blank" rel="noreferrer noopener">{s('portfolio_url')}</a> : null}</Field>
          <Field label="Pro review">{s('pro_review') ? `${s('pro_review')}${s('pro_review_note') ? ` · ${s('pro_review_note')}` : ''}` : null}</Field>
          <Field label="Badges"><Chips items={d.badges} /></Field>
        </Block>

        <Block title="Company and goals">
          <Field label="Company">{s('company')}</Field>
          <Field label="Client type">{s('client_kind')}</Field>
          <Field label="Website">{s('client_site') ? <a className="link" href={s('client_site')!.startsWith('http') ? s('client_site')! : `https://${s('client_site')}`} target="_blank" rel="noreferrer noopener">{s('client_site')}</a> : null}</Field>
          <Field label="Goal">{s('client_goal')}</Field>
          <Field label="Country">{s('country')}</Field>
        </Block>

        <Block title="Money, payout and tax">
          <Field label="Balance owed">{usd(d.money.ledgerCents)}</Field>
          <Field label="Credit">{usd(d.money.creditCents)}</Field>
          <Field label="Paid out">{usd(d.money.paidOutCents)}</Field>
          <Field label="Funded as client">{usd(d.money.fundedCents)}</Field>
          <Field label="Payout method">{s('payout_method') ? `${s('payout_method')}${s('payout_last4') ? ` ···${s('payout_last4')}` : ''}` : null}</Field>
          <Field label="Legal name">{s('legal_name') || s('tax_name')}</Field>
          <Field label="Tax form">{s('tax_form') ? `${s('tax_form')} · signed ${shortDate(s('tax_signed_at') || s('tax_form_at'))}` : null}</Field>
          <Field label="Tax country">{s('tax_country')}</Field>
          <Field label="Tax ID">{s('tax_id_last4') ? `···${s('tax_id_last4')}` : null}</Field>
        </Block>

        <Block title="Trust and safety">
          <Field label="Reports filed">{d.counts.reportsFiled}</Field>
          <Field label="Reports about them">{d.reportsAgainst.length ? d.reportsAgainst.map((r) => `${r.reason} (${r.status}, ${shortDate(r.created_at)})`).join(' · ') : 0}</Field>
          <Field label="Disputes">{d.counts.disputes}</Field>
          <Field label="Uploads">{d.counts.uploads}</Field>
          <Field label="Upvotes given">{d.counts.upvotes}</Field>
          <Field label="Linked accounts">
            {d.linked.length
              ? d.linked.map((l) => (
                  <span key={l.id} className="au-line">
                    <Link className="link" href={`/admin/users/${l.id}`}>@{l.handle}</Link> <span className="tiny muted">{l.email} · {l.kind}</span>
                  </span>
                ))
              : null}
          </Field>
        </Block>
      </div>

      <section className="card au-card">
        <h2 className="h4">Projects ({d.projects.length})</h2>
        {d.projects.length ? (
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr><th>Project</th><th>Status</th><th>Review</th><th>Roles</th><th>Budget</th><th>Created</th></tr>
              </thead>
              <tbody>
                {d.projects.map((p) => (
                  <tr key={p.id}>
                    <td><Link className="link" href={`/p/${p.slug}`}>{p.name}</Link></td>
                    <td className="small">{p.status}</td>
                    <td className="small">{p.review_status}</td>
                    <td className="small">{p.seats}</td>
                    <td className="small">{Number(p.budget_cents) ? usd(Number(p.budget_cents)) : '—'}</td>
                    <td className="small">{shortDate(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="small muted">No projects yet.</p>
        )}
      </section>

      <section className="card au-card">
        <h2 className="h4">Seats taken ({d.seats.length})</h2>
        {d.seats.length ? (
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr><th>Role</th><th>Project</th><th>Status</th><th>Reward</th><th>Taken</th></tr>
              </thead>
              <tbody>
                {d.seats.map((x) => (
                  <tr key={x.id}>
                    <td className="small">{x.role_label || x.role}</td>
                    <td><Link className="link" href={`/p/${x.slug}`}>{x.product}</Link></td>
                    <td className="small">{x.status}</td>
                    <td className="small">{Number(x.reward_cents) ? usd(Number(x.reward_cents)) : '—'}</td>
                    <td className="small">{shortDate(x.claimed_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="small muted">No seats taken yet.</p>
        )}
      </section>

      <section className="card au-card">
        <h2 className="h4">Recent activity</h2>
        {d.audit.length ? (
          <ul className="au-log">
            {d.audit.map((a, i) => (
              <li key={i}>
                <code className="tiny">{a.action}</code>
                <span className="tiny muted">{when(a.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="small muted">No recorded activity yet.</p>
        )}
      </section>
    </div>
  );
}
