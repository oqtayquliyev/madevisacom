import { auditLog } from '@/lib/admin.ts';
import { ago } from '@/components/ui.tsx';

export default async function AdminAudit() {
  const rows = await auditLog();
  return (
    <div className="stack">
      <h1 className="h2">Audit log</h1>
      <div className="dt-wrap">
        <table className="dt">
          <thead>
            <tr>
              <th>When</th>
              <th>Action</th>
              <th>Actor</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="small">{ago(r.created_at)}</td>
                <td>{r.action}</td>
                <td className="tiny">{r.actor_id ?? 'system'}</td>
                <td className="tiny" style={{ fontFamily: 'ui-monospace, monospace' }}>
                  {r.metadata_json}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
