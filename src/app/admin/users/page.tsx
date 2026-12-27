import Link from 'next/link';
import { adminUsers } from '@/lib/admin.ts';
import { banAction, identityAction } from '@/app/actions/admin.ts';
import { ago, shortDate } from '@/components/ui.tsx';

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const users = await adminUsers(q.slice(0, 80));
  return (
    <div className="stack">
      <div className="row spread row-wrap">
        <h1 className="h2">Users</h1>
        <form className="row" action="/admin/users">
          <input className="input" name="q" defaultValue={q} placeholder="Email or handle" style={{ height: 38, width: 220 }} />
          <button className="btn btn-sm">Search</button>
        </form>
      </div>
      <div className="dt-wrap">
        <table className="dt">
          <thead>
            <tr>
              <th>User</th>
              <th>Sign-in</th>
              <th>Joined</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>
                  <Link className="link" href={`/admin/users/${u.id}`}>
                    {u.name || `@${u.handle}`}
                  </Link>
                  {Date.now() - new Date(u.created_at).getTime() < 7 * 86_400_000 ? <span className="pill pill-ok" style={{ marginLeft: 6 }}>New</span> : null}
                  <br />
                  <span className="tiny muted">
                    @{u.handle} · {u.email}
                  </span>
                  <br />
                  <span className="tiny muted">
                    {u.account_type === 'pro' ? 'Professional' : 'Client'}
                    {u.country ? ` · ${u.country}` : ''}
                    {Number(u.projects) ? ` · ${u.projects} project${Number(u.projects) > 1 ? 's' : ''}` : ''}
                    {u.headline ? ` · ${u.headline.slice(0, 60)}` : ''}
                  </span>
                </td>
                <td className="small">
                  {[u.has_google ? 'Google' : null, u.has_password ? 'Email' : null].filter(Boolean).join(' + ')}
                  {!u.email_verified_at ? <span className="pill pill-warn" style={{ marginLeft: 6 }}>Unverified</span> : null}
                  {u.email_flag === 'disposable' ? <span className="pill pill-warn" style={{ marginLeft: 6 }}>Disposable email</span> : null}
                  {Number(u.linked) > 0 ? <span className="pill pill-warn" style={{ marginLeft: 6 }}>{u.linked} linked account{Number(u.linked) > 1 ? 's' : ''}</span> : null}
                  {u.creator_warned_at ? <span className="pill pill-bad" style={{ marginLeft: 6 }}>Creator warned</span> : null}
                  {u.totp_enabled_at ? <span className="pill pill-ok" style={{ marginLeft: 6 }}>2FA</span> : null}
                  {u.identity_verified_at ? <span className="pill pill-ok" style={{ marginLeft: 6 }}>Identity verified</span> : null}
                </td>
                <td className="small">
                  {shortDate(u.created_at)}
                  <br />
                  <span className="tiny muted">{u.last_seen ? `Last sign-in ${ago(u.last_seen)}` : 'Never signed in'}</span>
                </td>
                <td>{u.banned_at ? <span className="pill pill-bad">Suspended</span> : <span className="pill pill-ok">Active</span>}</td>
                <td className="r">
                  <Link className="btn btn-sm btn-ghost" href={`/admin/users/${u.id}`} style={{ marginRight: 6 }}>
                    Details
                  </Link>
                  <form action={identityAction} style={{ display: 'inline-block', marginRight: 6 }}>
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="on" value={u.identity_verified_at ? '0' : '1'} />
                    <button className="btn btn-sm btn-ghost">{u.identity_verified_at ? 'Remove ID badge' : 'Mark ID verified'}</button>
                  </form>
                  <form action={banAction} style={{ display: 'inline-block' }}>
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="banned" value={u.banned_at ? '0' : '1'} />
                    <button className={`btn btn-sm ${u.banned_at ? '' : 'btn-danger'}`}>{u.banned_at ? 'Restore' : 'Suspend'}</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
