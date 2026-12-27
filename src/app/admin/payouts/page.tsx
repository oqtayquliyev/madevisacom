import Link from 'next/link';
import { payoutHistory } from '@/lib/admin.ts';
import { payables, pendingPayoutRequests, nextPayoutDate } from '@/lib/payouts.ts';
import { env } from '@/lib/env.ts';
import { requireAdmin } from '@/lib/session.ts';
import { hasTotp } from '@/lib/totp.ts';
import { recordPayoutAction, payoutFailedAction, approvePayoutAction, clawbackAction } from '@/app/actions/admin.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { money } from '@/lib/roles.ts';
import { shortDate } from '@/components/ui.tsx';

export default async function AdminPayouts() {
  const admin = await requireAdmin();
  const e = env();
  const [rows, history, requests, twoFa] = await Promise.all([payables(), payoutHistory(), pendingPayoutRequests(), hasTotp(admin.id)]);
  const due = rows.filter((j) => j.availableCents > 0 || j.clearingCents > 0);
  return (
    <div className="stack" style={{ ['--gap' as string]: '36px' }}>
      <section className="stack">
        <div className="row spread row-wrap">
          <h1 className="h2">Payouts</h1>
          <a className="btn btn-sm" href="/admin/payouts/export">
            Download this week’s CSV
          </a>
        </div>
        <p className="small muted">
          Payouts go out every Friday (next: {nextPayoutDate()}). Pay by hand (PayPal, Wise, bank), then record it here. Minimum {money(e.payoutMinCents)}; anything from {money(e.payoutApprovalCents)} needs a second admin. Recording writes a ledger entry; it never moves money by itself.
        </p>
        {!twoFa ? (
          <p className="notice notice-warn">
            You have not turned on two-factor authentication. Payouts need it. <Link className="link" href="/settings#security">Turn it on in Settings</Link>.
          </p>
        ) : null}
      </section>

      {requests.length ? (
        <section className="stack">
          <h2 className="h3">Waiting for a second admin</h2>
          {requests.map((r) => (
            <div key={r.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <p className="strong">
                {money(r.amount_cents)} to @{r.handle} via {r.method} <span className="muted small">· requested {shortDate(r.created_at)}{r.requested_by === admin.id ? ' by you' : ''}</span>
              </p>
              {r.requested_by === admin.id ? (
                <p className="small muted">A different admin has to approve this.</p>
              ) : (
                <ActionForm action={approvePayoutAction} className="row row-wrap">
                  <input type="hidden" name="requestId" value={r.id} />
                  <input className="input" name="totp" inputMode="numeric" autoComplete="one-time-code" placeholder="Authenticator code" aria-label="Authenticator code" style={{ width: 170, height: 38 }} />
                  <SubmitButton name="approve" value="1" className="btn btn-ember btn-sm">
                    Approve and record
                  </SubmitButton>
                  <SubmitButton name="approve" value="0" className="btn btn-sm btn-danger">
                    Reject
                  </SubmitButton>
                </ActionForm>
              )}
            </div>
          ))}
        </section>
      ) : null}

      <section className="stack">
        <h2 className="h3">Balances</h2>
        {due.length ? (
          due.map((j) => (
            <div key={j.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <div className="row spread row-wrap">
                <p className="strong">
                  {j.name} <span className="muted small">@{j.handle} · {j.email}</span>
                </p>
                <div className="row" style={{ ['--gap' as string]: '6px' }}>
                  {j.clearingCents > 0 ? <span className="pill pill-warn num">{money(j.clearingCents)} clearing</span> : null}
                  <span className={`pill num ${j.availableCents >= e.payoutMinCents && !j.blocked ? 'pill-ok' : ''}`}>{money(j.availableCents)} payable</span>
                </div>
              </div>
              <p className="small">
                <b>Method:</b> {j.payout_method ?? 'not set'} · <b>Details:</b> <span className="pre" style={{ display: 'inline-block', verticalAlign: 'top' }}>{j.payout_details ?? '—'}</span> · <b>Legal name:</b> {j.legal_name ?? '—'} · <b>Country:</b> {j.country ?? '—'}
              </p>
              {j.blocked ? <p className="notice notice-warn small">{j.blocked}</p> : null}
              {!j.blocked && j.availableCents >= e.payoutMinCents ? (
                <ActionForm action={recordPayoutAction} className="row row-wrap">
                  <input type="hidden" name="userId" value={j.id} />
                  <input className="input" name="amount" defaultValue={(j.availableCents / 100).toFixed(2)} inputMode="decimal" aria-label="Amount in USD" style={{ width: 110, height: 38 }} />
                  <input className="input" name="method" defaultValue={j.payout_method ?? ''} placeholder="Method" aria-label="Method" style={{ width: 110, height: 38 }} />
                  <input className="input" name="reference" placeholder="Transaction reference" aria-label="Reference" style={{ width: 180, height: 38 }} />
                  <input className="input" name="note" placeholder="Note" aria-label="Note" style={{ width: 140, height: 38 }} />
                  <input className="input" name="totp" inputMode="numeric" autoComplete="one-time-code" placeholder="Authenticator code" aria-label="Authenticator code" style={{ width: 150, height: 38 }} />
                  <SubmitButton className="btn btn-ember btn-sm" pendingText="Recording…">
                    Record payout
                  </SubmitButton>
                </ActionForm>
              ) : null}
            </div>
          ))
        ) : (
          <p className="empty small">Nobody has money waiting.</p>
        )}
      </section>

      <section className="stack">
        <h2 className="h3">Claw back a reward (fraud)</h2>
        <p className="small muted">Reverses a reward that already cleared. Use the seat id from the table page URL (/seat/…). The reviewer is told why. Rewards still in clearing are voided automatically when an order is refunded.</p>
        <ActionForm action={clawbackAction} className="row row-wrap">
          <input className="input" name="seatId" placeholder="Seat id" aria-label="Seat id" style={{ width: 240, height: 38 }} />
          <input className="input" name="reason" placeholder="Reason (shown to the reviewer)" aria-label="Reason" style={{ width: 320, height: 38 }} />
          <SubmitButton className="btn btn-sm btn-danger">Reverse reward</SubmitButton>
        </ActionForm>
      </section>

      <section className="stack">
        <h2 className="h3">History</h2>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Date</th>
                <th>Reviewer</th>
                <th>Method</th>
                <th>Reference</th>
                <th>Status</th>
                <th className="r">Amount</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {history.map((p) => (
                <tr key={p.id}>
                  <td>{shortDate(p.created_at)}</td>
                  <td>@{p.handle}</td>
                  <td>{p.method}</td>
                  <td>{p.reference || '—'}</td>
                  <td>{p.status}</td>
                  <td className="r num">{money(p.amount_cents)}</td>
                  <td className="r">
                    {p.status === 'sent' ? (
                      <form action={payoutFailedAction}>
                        <input type="hidden" name="payoutId" value={p.id} />
                        <button className="btn btn-sm btn-ghost btn-danger">Mark failed</button>
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
