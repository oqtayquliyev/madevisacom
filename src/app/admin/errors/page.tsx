import { recentErrors } from '@/lib/errors.ts';
import { bugReports } from '@/lib/errors.ts';
import { ago } from '@/components/ui.tsx';

export const dynamic = 'force-dynamic';

export default async function AdminErrors({ searchParams }: { searchParams: Promise<{ digest?: string }> }) {
  const { digest = '' } = await searchParams;
  const [errors, bugs] = await Promise.all([recentErrors(100, digest.replace(/[^0-9A-Za-z]/g, '')), bugReports(50)]);
  return (
    <div className="stack" style={{ ['--gap' as string]: '32px' }}>
      <section className="stack">
        <h1 className="h2">Errors</h1>
        <p className="small muted">The last 30 days of server errors. A person who sees “Digest: 123456” on screen can be looked up here.</p>
        <form className="row" action="/admin/errors">
          <input className="input" name="digest" defaultValue={digest} placeholder="Digest from the error screen" style={{ height: 38, width: 260 }} />
          <button className="btn btn-sm">Find</button>
        </form>
        {errors.length ? (
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Where</th>
                  <th>Digest</th>
                  <th>What</th>
                </tr>
              </thead>
              <tbody>
                {errors.map((e) => (
                  <tr key={e.id}>
                    <td className="small">{ago(e.created_at)}</td>
                    <td className="small">{e.path || '—'}</td>
                    <td className="tiny">{e.digest || '—'}</td>
                    <td>
                      <details>
                        <summary className="small">{e.message}</summary>
                        <pre className="tiny" style={{ whiteSpace: 'pre-wrap', margin: '8px 0 0' }}>{e.stack}</pre>
                      </details>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty small">No errors recorded.</p>
        )}
      </section>
      <section className="stack">
        <h2 className="h3">Bug reports from people</h2>
        {bugs.length ? (
          bugs.map((b) => (
            <div key={b.id} className="card small stack" style={{ ['--gap' as string]: '4px' }}>
              <p className="muted tiny">
                {ago(b.created_at)} · {b.handle ? `@${b.handle}` : 'signed out'} · {b.page || 'no page'}
              </p>
              <p className="pre">{b.detail}</p>
            </div>
          ))
        ) : (
          <p className="empty small">None yet.</p>
        )}
      </section>
    </div>
  );
}
