import Link from 'next/link';
import { paymentLog } from '@/lib/admin.ts';
import { confirmSaleAction, resolveRefundAction } from '@/app/actions/admin.ts';
import { openRefundRequests } from '@/lib/settlement.ts';
import { payoneerClaims } from '@/lib/payments.ts';
import { payoneerConfirmAction, payoneerRejectAction, adjustCreditAction, payoneerLinkAction } from '@/app/actions/market.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { money } from '@/lib/roles.ts';
import { ago } from '@/components/ui.tsx';

export default async function AdminPayments() {
  const { orders, events } = await paymentLog();
  const refunds = await openRefundRequests();
  const claims = await payoneerClaims();
  return (
    <div className="stack" style={{ ['--gap' as string]: '36px' }}>
      <section className="stack">
        <h1 className="h2">Payoneer payments to confirm {claims.length ? <span className="pill pill-ember">{claims.length}</span> : null}</h1>
        <p className="small muted">
          1. In Payoneer: Get paid → Payment links → Create → “I’ll enter the amount” with the exact amount below, USD, and the code in the link name (e.g. “MadeVisa – Product review and QA services · WM-AB12CD”). 2. Paste the link here; the client is
          notified. 3. When it shows as paid in Payoneer, confirm with the Payoneer payment ID. The table opens, or the balance is settled, straight away.
        </p>
        {claims.length ? (
          claims.map((c) => (
            <div key={c.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <p className="strong">
                <span className="code-pill">{c.code}</span> {money(c.amount_cents)} · {c.kind} for{' '}
                <Link className="link" href={`/p/${c.product_slug}`}>
                  {c.product_name}
                </Link>{' '}
                <span className="muted small">
                  · {c.client} ({c.email}) · {ago(c.created_at)} · {c.sent ? 'client says it is paid' : 'not marked paid yet'}
                </span>
              </p>
              <ActionForm action={payoneerLinkAction} className="row row-wrap">
                <input type="hidden" name="orderId" value={c.id} />
                <input className="input" name="url" defaultValue={c.pay_url ?? ''} placeholder={`Payoneer link for exactly ${money(c.amount_cents)}`} aria-label="Payoneer link for this order" style={{ width: 380, height: 38 }} />
                <SubmitButton className="btn btn-sm" pendingText="…">
                  {c.pay_url ? 'Update link' : 'Save link and notify client'}
                </SubmitButton>
              </ActionForm>
              <ActionForm action={payoneerConfirmAction} className="row row-wrap">
                <input type="hidden" name="orderId" value={c.id} />
                <input className="input" name="payoneerRef" placeholder="Payoneer payment ID" aria-label="Payoneer payment ID" style={{ width: 220, height: 38 }} />
                <input className="input" name="received" placeholder={`Received (${(c.amount_cents / 100).toFixed(2)})`} aria-label="Amount received in USD" style={{ width: 160, height: 38 }} />
                <SubmitButton className="btn btn-ember btn-sm" pendingText="…">
                  Confirm received
                </SubmitButton>
              </ActionForm>
              <ActionForm action={payoneerRejectAction} className="row row-wrap">
                <input type="hidden" name="orderId" value={c.id} />
                <input className="input" name="reason" placeholder="Message to the client (optional)" aria-label="Reason" style={{ width: 320, height: 38 }} />
                <SubmitButton className="btn btn-sm btn-danger" pendingText="…">
                  Not found, remove
                </SubmitButton>
              </ActionForm>
            </div>
          ))
        ) : (
          <p className="small muted">Nothing waiting.</p>
        )}
      </section>

      <section className="card stack">
        <h2 className="h3">Add prepaid service credit to a client</h2>
        <p className="small muted">For money received outside the site (a Payoneer payment without a code, a bank transfer). The client then pays any table from their balance. Use a negative amount to correct a mistake.</p>
        <ActionForm action={adjustCreditAction} className="row row-wrap">
          <input className="input" name="email" type="email" placeholder="client@email.com" aria-label="Client email" style={{ width: 240, height: 38 }} />
          <input className="input" name="amount" placeholder="Amount USD" aria-label="Amount in USD" style={{ width: 130, height: 38 }} />
          <input className="input" name="memo" placeholder="Note, e.g. Payoneer ID 12345" aria-label="Note" style={{ width: 260, height: 38 }} />
          <SubmitButton className="btn btn-sm btn-ink" pendingText="…">
            Add balance
          </SubmitButton>
        </ActionForm>
      </section>

      {refunds.length ? (
        <section className="stack">
          <h1 className="h2">Credit refund requests</h1>
          <p className="small muted">Send the money back from Whop (or your provider) first, then mark it refunded here. That removes the amount from the creator’s credit.</p>
          {refunds.map((r) => (
            <div key={r.id} className="card stack" style={{ ['--gap' as string]: '10px' }}>
              <p className="strong">
                {money(r.amount_cents)} to {r.name} <span className="muted small">· {r.email} · {ago(r.created_at)}</span>
              </p>
              {r.note ? <p className="small">{r.note}</p> : null}
              <ActionForm action={resolveRefundAction} className="row row-wrap">
                <input type="hidden" name="id" value={r.id} />
                <input className="input" name="resolution" placeholder="Reference or reason" aria-label="Reference or reason" style={{ width: 280, height: 38 }} />
                <SubmitButton name="approve" value="1" className="btn btn-ember btn-sm">
                  Mark refunded
                </SubmitButton>
                <SubmitButton name="approve" value="0" className="btn btn-sm btn-danger">
                  Decline
                </SubmitButton>
              </ActionForm>
            </div>
          ))}
        </section>
      ) : null}
      <section className="stack">
        <h1 className="h2">Orders</h1>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Table</th>
                <th>Ref</th>
                <th className="r">Amount</th>
                <th>Status</th>
                <th>Sale</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link className="link" href={`/p/${o.product_slug}`}>
                      {o.product_name}
                    </Link>
                  </td>
                  <td className="tiny">{o.ref}</td>
                  <td className="r num">{money(o.amount_cents)}</td>
                  <td>
                    <span className={`pill ${o.status === 'paid' ? 'pill-ok' : o.status === 'refunded' ? 'pill-bad' : 'pill-warn'}`}>{o.status}</span>
                    {o.is_test ? <span className="pill" style={{ marginLeft: 4 }}>test</span> : null}
                  </td>
                  <td className="tiny">{o.external_sale_id ?? '—'}</td>
                  <td className="small">{ago(o.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="card stack">
        <h2 className="h3">Confirm a sale by hand</h2>
        <p className="small muted">If a client paid but the webhook never arrived, paste the order ref and the Whop payment id (<code>pay_...</code>). The payment is re-checked with Whop before anything opens.</p>
        <ActionForm action={confirmSaleAction} className="row row-wrap">
          <input className="input" name="ref" placeholder="Order ref" aria-label="Order ref" style={{ width: 240, height: 38 }} />
          <input className="input" name="saleId" placeholder="Whop payment id (pay_...)" aria-label="Whop payment id" style={{ width: 240, height: 38 }} />
          <SubmitButton className="btn btn-sm btn-ink" pendingText="Checking…">
            Verify and fund
          </SubmitButton>
        </ActionForm>
      </section>
      <section className="stack">
        <h2 className="h3">Payment webhooks</h2>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Received</th>
                <th>Sale</th>
                <th>Outcome</th>
                <th>Reason</th>
              </tr>
            </thead>
            <tbody>
              {events.map((e) => (
                <tr key={e.id}>
                  <td className="small">{ago(e.received_at)}</td>
                  <td className="tiny">{e.external_sale_id ?? '—'}</td>
                  <td>{e.outcome}</td>
                  <td className="small">{e.error_code ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
