import { getPricing, paymentsReady } from '@/lib/settings.ts';
import { env } from '@/lib/env.ts';
import { savePricingAction } from '@/app/actions/market.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { DEFAULT_PRESETS, HARD_MAX_SEATS, MIN_BUDGET_CENTS, MIN_SEATS, feesFor, platformNet } from '@/lib/budget.ts';

const usdc = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const dynamic = 'force-dynamic';

export default async function AdminPricing() {
  const e = env();
  const r = await getPricing(e);
  const rows = [...r.tiers.map((t) => ({ dollars: String(t.cents / 100), url: t.url, productId: t.productId }))];
  // Offer the default amounts as empty rows to fill in.
  for (const c of DEFAULT_PRESETS) if (!rows.some((x) => Number(x.dollars) * 100 === c)) rows.push({ dollars: String(c / 100), url: '', productId: '' });
  while (rows.length < 8) rows.push({ dollars: '', url: '', productId: '' });
  const ping = `${e.appUrl}/api/webhooks/whop`;
  return (
    <div className="stack" style={{ ['--gap' as string]: '24px' }}>
      <div>
        <h1 className="h2">Pricing and Whop</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Whop creates dynamic one-time checkouts automatically for any budget from ${MIN_BUDGET_CENTS / 100} up. Optional tier rows below let you attach fixed Whop plans (<code>plan_...</code>) or checkout links.
        </p>
      </div>
      <div className="card card-mist small stack" style={{ ['--gap' as string]: '6px' }}>
        <p className="strong">Status: {paymentsReady(r, e) ? <span className="pill pill-ok">Taking payments</span> : <span className="pill pill-warn">Not taking payments yet</span>}</p>
        <p>
          Webhook URL (Whop → Developer → Webhooks): <code>{ping}</code>
        </p>
        <p>
          API key: {e.whop.apiKey ? 'set' : <b>missing (WHOP_API_KEY)</b>} · Company ID: {e.whop.companyId ? 'set' : <b>missing (WHOP_COMPANY_ID)</b>} · Webhook secret: {e.whop.webhookSecret ? 'set' : <b>missing (WHOP_WEBHOOK_SECRET)</b>}
        </p>
        <details>
          <summary className="strong" style={{ cursor: 'pointer' }}>
            How to connect Whop checkout
          </summary>
          <ol style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            <li>Set <code>WHOP_API_KEY</code>, <code>WHOP_COMPANY_ID</code>, and <code>WHOP_WEBHOOK_SECRET</code> — dynamic checkout links are created automatically with no extra products needed.</li>
            <li>Optional: create fixed Whop plans or checkout links and paste their URL and <code>plan_...</code> ID below to pin specific tiers.</li>
            <li>See <b>Admin → Whop setup</b> for webhook events and reusable catalog keys for future paid products.</li>
          </ol>
        </details>
      </div>

      <ActionForm action={savePricingAction} className="card stack">
        <h2 className="h3">Fixed price tiers</h2>
        <p className="small muted">Leave a row empty to drop it. Amounts in whole dollars, ${MIN_BUDGET_CENTS / 100} or more. These are the buttons clients see.</p>
        <div className="tier-table">
          <span className="tiny muted">Amount ($)</span>
          <span className="tiny muted">Whop checkout link (optional)</span>
          <span className="tiny muted">Plan ID (plan_...)</span>
          {rows.map((t, i) => (
            <div key={i} className="tier-row">
              <input className="input" name="tierDollars" defaultValue={t.dollars} inputMode="numeric" placeholder="55" aria-label={`Tier ${i + 1} amount`} />
              <input className="input" name="tierUrl" defaultValue={t.url} placeholder="https://whop.com/checkout/plan_..." aria-label={`Tier ${i + 1} link`} />
              <input className="input" name="tierProductId" defaultValue={t.productId} placeholder="plan_abc123" aria-label={`Tier ${i + 1} plan id`} />
            </div>
          ))}
        </div>
        <h2 className="h3" style={{ marginTop: 18 }}>
          Fallback custom checkout link (optional)
        </h2>
        <p className="small muted">Only needed if you are not using the Whop API key for automatic dynamic checkout links.</p>
        <div className="tier-row">
          <input className="input" defaultValue="any" disabled aria-label="Any amount" />
          <input className="input" name="customUrl" defaultValue={r.custom?.url ?? ''} placeholder="https://whop.com/checkout/plan_..." aria-label="Custom product link" />
          <input className="input" name="customProductId" defaultValue={r.custom?.productId ?? ''} placeholder="plan_xyz789" aria-label="Custom plan id" />
        </div>
        <h2 className="h3" style={{ marginTop: 18 }}>
          Payoneer (confirmed by hand)
        </h2>
        <p className="small muted">
          Business clients can ask for a Payoneer invoice. Your account gives single-use links, so you make one link per order with the exact amount (you get a notification), paste it in Admin → Payments, and confirm when it is
          paid. Payoneer links are business-to-business only, and payers in your own country cannot pay them.
        </p>
        <label className="check">
          <input type="checkbox" name="payoneerEnabled" defaultChecked={r.payoneerEnabled} />
          <span>Offer business invoices through Payoneer</span>
        </label>
        <label className="field" style={{ width: 260 }}>
          <span className="label small">Your Payoneer country (payers there are not offered Payoneer)</span>
          <input className="input" name="payoneerHomeCountry" defaultValue={r.payoneerHomeCountry} maxLength={2} placeholder="AZ" />
        </label>
        <div className="card card-mist small stack" style={{ ['--gap' as string]: '4px' }}>
          <p>
            <b>Link name:</b> MadeVisa – Product review and QA services · WM-XXXXXX (the order code)
          </p>
          <p>
            <b>Description:</b> Payment for product review, UX, development and QA services delivered by MadeVisa. For business clients. Order code: WM-XXXXXX.
          </p>
        </div>
        <label className="field" style={{ margin: 0 }}>
          <span className="label small">Reusable Payoneer link (optional, only if Payoneer makes your account eligible)</span>
          <input className="input" name="payoneerUrl" defaultValue={r.payoneerUrl ?? ''} placeholder="Leave empty: one link per order" />
        </label>
        <h2 className="h3" style={{ marginTop: 18 }}>
          Deposits for big budgets
        </h2>
        <div className="row row-wrap" style={{ ['--gap' as string]: '12px' }}>
          <label className="field" style={{ width: 220 }}>
            <span className="label small">Deposit when the budget is above ($)</span>
            <input className="input" name="depositAbove" defaultValue={String(r.depositAboveCents / 100)} inputMode="numeric" />
            <span className="hint">0 = always pay in full.</span>
          </label>
          <label className="field" style={{ width: 180 }}>
            <span className="label small">Deposit size (%)</span>
            <input className="input" name="depositPercent" defaultValue={String(r.depositPercent)} inputMode="numeric" />
            <span className="hint">A fixed tier close to this is used when there is one.</span>
          </label>
        </div>
        <h2 className="h3" style={{ marginTop: 18 }}>
          MadeVisa fees by budget
        </h2>
        <p className="small muted">The client pays their % on top of the team budget; each professional gives up their % of what they earn. Bigger budgets pay less. Leave a row empty to drop it; the first row starts at $0.</p>
        <div className="fee-table">
          <span className="tiny muted">Budgets from ($)</span>
          <span className="tiny muted">Client fee (%)</span>
          <span className="tiny muted">Professional fee (%)</span>
          {[...r.feeTiers, ...Array.from({ length: Math.max(0, 5 - r.feeTiers.length) }, () => null)].map((t, i) => (
            <div key={i} className="tier-row">
              <input className="input" name="feeFrom" defaultValue={t ? String(t.fromCents / 100) : ''} inputMode="decimal" aria-label={`Fee tier ${i + 1} starts at`} />
              <input className="input" name="feeClient" defaultValue={t ? String(t.clientPct) : ''} inputMode="decimal" aria-label={`Fee tier ${i + 1} client fee`} />
              <input className="input" name="feePro" defaultValue={t ? String(t.proPct) : ''} inputMode="decimal" aria-label={`Fee tier ${i + 1} professional fee`} />
            </div>
          ))}
        </div>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th className="r">Budget</th>
                <th className="r">Client pays</th>
                <th className="r">Professionals get</th>
                <th className="r">MadeVisa (before payment fees)</th>
                <th className="r">Whop keeps (intl card)</th>
                <th className="r">MadeVisa net</th>
              </tr>
            </thead>
            <tbody>
              {[2500, 5000, 10000, 25000, 50000, 100000, 500000].map((b) => {
                const f = feesFor(b, r.feeTiers);
                const fee = Math.round((b * f.clientPct) / 100);
                const pro = Math.round((b * f.proPct) / 100);
                return (
                  <tr key={b}>
                    <td className="r num">{usdc(b)}</td>
                    <td className="r num">
                      {usdc(b + fee)} <span className="tiny muted">(+{f.clientPct}%)</span>
                    </td>
                    <td className="r num">
                      {usdc(b - pro)} <span className="tiny muted">(−{f.proPct}%)</span>
                    </td>
                    <td className="r num">{usdc(fee + pro)}</td>
                    <td className="r num">{usdc(platformNet(b, r.feeTiers, true).whopCents)}</td>
                    <td className="r num" style={{ color: platformNet(b, r.feeTiers, true).netCents <= 0 ? 'var(--bad)' : 'var(--ok)', fontWeight: 600 }}>
                      {usdc(platformNet(b, r.feeTiers, true).netCents)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="small muted">Whop estimate: 2.7% + $0.30 domestic (+1.5% international cards), with no 10% platform fee. A red net means that tier loses money.</p>
        <p className="small muted">
          Dynamic Whop checkouts charge the exact total automatically: for budgets $25 / $50 / $100 / $150 / $250 / $500, clients pay{' '}
          {[2500, 5000, 10000, 15000, 25000, 50000].map((b) => usdc(b + Math.round((b * feesFor(b, r.feeTiers).clientPct) / 100))).join(' / ')}.
        </p>
        <h2 className="h3" style={{ marginTop: 18 }}>
          Seats per table
        </h2>
        <label className="field" style={{ width: 220 }}>
          <span className="label small">
            Maximum seats ({MIN_SEATS} to {HARD_MAX_SEATS})
          </span>
          <input className="input" name="maxSeats" type="number" min={MIN_SEATS} max={HARD_MAX_SEATS} defaultValue={r.maxSeats} />
          <span className="hint">Every table has at least {MIN_SEATS}. Default 5.</span>
        </label>
        <label className="check" style={{ marginTop: 12 }}>
          <input type="checkbox" name="adminTestPurchases" defaultChecked={r.adminTestPurchases} />
          <span>Accept Whop test purchases on orders an admin starts (for testing with your own account)</span>
        </label>
        <div style={{ marginTop: 18 }}>
          <SubmitButton pendingText="Saving…">Save pricing</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
