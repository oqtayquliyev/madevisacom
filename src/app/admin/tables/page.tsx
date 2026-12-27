import Link from 'next/link';
import { adminTables } from '@/lib/admin.ts';
import { hideTableAction, adminCloseAction } from '@/app/actions/admin.ts';
import { money } from '@/lib/roles.ts';
import { shortDate } from '@/components/ui.tsx';

export default async function AdminTables() {
  const rows = await adminTables();
  return (
    <div className="stack">
      <h1 className="h2">Tables</h1>
      <div className="dt-wrap">
        <table className="dt">
          <thead>
            <tr>
              <th>Table</th>
              <th>Status</th>
              <th className="r">Rewards</th>
              <th className="r">Takes</th>
              <th>Created</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((t) => (
              <tr key={t.id}>
                <td>
                  <Link className="link" href={`/p/${t.slug}`}>
                    {t.name}
                  </Link>
                  <br />
                  <span className="tiny muted">{t.owner_email}</span>
                  {t.flags.map((f) => (
                    <span key={f} className="pill pill-warn" style={{ marginLeft: 6 }}>
                      {f}
                    </span>
                  ))}
                </td>
                <td>
                  <span className="pill">{t.status.replace('_', ' ')}</span>
                </td>
                <td className="r num">
                  {t.reward_pool_cents ? money(t.reward_pool_cents) : 'Free'}
                  {t.reward_pool_cents ? <span className="tiny muted"> {t.funded_at ? 'funded' : 'unfunded'}</span> : null}
                </td>
                <td className="r num">{Number(t.filled)}</td>
                <td className="small">{shortDate(t.created_at)}</td>
                <td className="r">
                  <div className="row" style={{ ['--gap' as string]: '6px', justifyContent: 'flex-end' }}>
                    {t.status === 'open' || t.status === 'awaiting_funding' ? (
                      <form action={adminCloseAction}>
                        <input type="hidden" name="productId" value={t.id} />
                        <button className="btn btn-sm">Close</button>
                      </form>
                    ) : null}
                    <form action={hideTableAction}>
                      <input type="hidden" name="productId" value={t.id} />
                      <input type="hidden" name="hidden" value={t.status === 'hidden' ? '0' : '1'} />
                      <button className="btn btn-sm btn-danger">{t.status === 'hidden' ? 'Unhide' : 'Hide'}</button>
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
