import Link from 'next/link';
import { openReports, REPORT_REASONS, REPORT_TARGET_MS, type ReportReason } from '@/lib/records.ts';
import { resolveReportAction } from '@/app/actions/admin.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { ago } from '@/components/ui.tsx';

export const dynamic = 'force-dynamic';

function targetHref(kind: string, id: string): string {
  return kind === 'user' ? '/admin/users' : kind === 'table' ? '/admin/tables' : kind === 'take' ? `/seat/${id}` : '/admin/audit';
}

export default async function AdminReports() {
  const rows = await openReports();
  const late = rows.filter((r) => r.overdue).length;
  return (
    <div className="stack">
      <h1 className="h2">Reports</h1>
      <p className="small muted">
        Target: every report answered within {REPORT_TARGET_MS / 3_600_000} hours. {late ? <b>{late} past the target.</b> : 'Nothing overdue.'} Acting on a report closes every open report about the same item.
      </p>
      {rows.length ? (
        rows.map((r) => (
          <div key={r.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
            <div className="row spread row-wrap">
              <p className="strong">
                {r.target_kind} · {REPORT_REASONS[r.reason as ReportReason] ?? r.reason}
                {r.others ? <span className="pill" style={{ marginLeft: 8 }}>+{r.others} more report{r.others > 1 ? 's' : ''}</span> : null}
              </p>
              <span className={`pill ${r.overdue ? 'pill-bad' : ''}`}>{ago(r.created_at)}{r.overdue ? ' · overdue' : ''}</span>
            </div>
            {r.detail ? <p className="small pre">{r.detail}</p> : null}
            <p className="tiny muted">
              Reported by @{r.reporter} · <Link className="link" href={targetHref(r.target_kind, r.target_id)}>Open the item</Link> · id {r.target_id}
            </p>
            <ActionForm action={resolveReportAction} className="row row-wrap">
              <input type="hidden" name="reportId" value={r.id} />
              <input className="input" name="note" placeholder="Note (kept in the audit trail)" aria-label="Note" style={{ width: 260, height: 38 }} />
              <SubmitButton name="action" value="dismiss" className="btn btn-sm">
                Dismiss
              </SubmitButton>
              {r.target_kind === 'table' ? (
                <SubmitButton name="action" value="hide" className="btn btn-sm btn-danger">
                  Hide the table
                </SubmitButton>
              ) : null}
              <SubmitButton name="action" value="ban" className="btn btn-sm btn-danger">
                Suspend the account
              </SubmitButton>
            </ActionForm>
          </div>
        ))
      ) : (
        <p className="empty small">No open reports.</p>
      )}
    </div>
  );
}
