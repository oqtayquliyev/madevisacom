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
  const ping = `${e.appUrl}/api/webhooks/gumroad?token=${e.gumroad.webhookToken ? '•••• (GUMROAD_WEBHOOK_SECRET)' : '<GUMROAD_WEBHOOK_SECRET>'}`;
  return (
    <div className="stack" style={{ ['--gap' as string]: '24px' }}>
      <div>
        <h1 className="h2">Pricing and Gumroad</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Clients pick one budget: a fixed amount (a button, each linked to its own Gumroad product), or any other amount from ${MIN_BUDGET_CENTS / 100} through one pay-what-you-want product.
        </p>
      </div>
      <div className="card card-mist small stack" style={{ ['--gap' as string]: '6px' }}>
        <p className="strong">Status: {paymentsReady(r, e) ? <span className="pill pill-ok">Taking payments</span> : <span className="pill pill-warn">Not taking payments yet</span>}</p>
        <p>
          Ping URL (Gumroad → Settings → Advanced → Ping): <code>{ping}</code>
        </p>
        <p>
          API token: {e.gumroad.accessToken ? 'set' : <b>missing (GUMROAD_ACCESS_TOKEN)</b>} · Ping secret: {e.gumroad.webhookToken ? 'set' : <b>missing (GUMROAD_WEBHOOK_SECRET)</b>}
        </p>
        <details>
          <summary className="strong" style={{ cursor: 'pointer' }}>
            How to set up each Gumroad product
          </summary>
          <ol style={{ margin: '8px 0 0', paddingLeft: 18 }}>
            <li>In Gumroad, create a digital product per amount, for example “MadeVisa table · $50”, priced exactly $50. Turn off “Pay what you want”.</li>
            <li>For other amounts create one more product, “MadeVisa table · custom”, price $25, with “Pay what you want” on (so $25 is the minimum and there is no maximum).</li>
            <li>Copy each product’s link (gumroad.com/l/…) and its product ID (Product → Advanced) into the rows below.</li>
            <li>Test it: as an admin, open one of your own tables and pay. Buying your own product on Gumroad is a test purchase; it is accepted for orders an admin starts. Or use “Admin test: mark as paid”, or the Test lab.</li>
          </ol>
        </details>
      </div>

      <ActionForm action={savePricingAction} className="card stack">
        <h2 className="h3">Fixed price tiers</h2>
        <p className="small muted">Leave a row empty to drop it. Amounts in whole dollars, ${MIN_BUDGET_CENTS / 100} or more. These are the buttons clients see.</p>
        <div className="tier-table">
          <span className="tiny muted">Amount ($)</span>
          <span className="tiny muted">Gumroad product link</span>
          <span className="tiny muted">Product ID</span>
          {rows.map((t, i) => (
            <div key={i} className="tier-row">
              <input className="input" name="tierDollars" defaultValue={t.dollars} inputMode="numeric" placeholder="55" aria-label={`Tier ${i + 1} amount`} />
              <input className="input" name="tierUrl" defaultValue={t.url} placeholder="https://you.gumroad.com/l/table-50" aria-label={`Tier ${i + 1} link`} />
              <input className="input" name="tierProductId" defaultValue={t.productId} placeholder="AbC123==" aria-label={`Tier ${i + 1} product id`} />
            </div>
          ))}
        </div>
        <h2 className="h3" style={{ marginTop: 18 }}>
          Custom amount (pay what you want, minimum ${MIN_BUDGET_CENTS / 100})
        </h2>
        <p className="small muted">Used for amounts that have no tier, deposits and balances. Defaults to GUMROAD_PRODUCT_URL / GUMROAD_PRODUCT_ID.</p>
        <div className="tier-row">
          <input className="input" defaultValue="any" disabled aria-label="Any amount" />
          <input className="input" name="customUrl" defaultValue={r.custom?.url ?? ''} placeholder="https://you.gumroad.com/l/table-custom" aria-label="Custom product link" />
          <input className="input" name="customProductId" defaultValue={r.custom?.productId ?? ''} placeholder="XyZ789==" aria-label="Custom product id" />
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
                <th className="r">Gumroad keeps (intl card)</th>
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
                    <td className="r num">{usdc(platformNet(b, r.feeTiers, true).gumroadCents)}</td>
                    <td className="r num" style={{ color: platformNet(b, r.feeTiers, true).netCents <= 0 ? 'var(--bad)' : 'var(--ok)', fontWeight: 600 }}>
                      {usdc(platformNet(b, r.feeTiers, true).netCents)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="small muted">Gumroad estimate: 10% + $0.50 per sale plus card processing (2.9% + $0.30, +1.5% international). A red net means that tier loses money.</p>
        <p className="small muted">
          Gumroad tier prices are what the client pays, so for budgets $25 / $50 / $100 / $150 / $250 / $500 make products at{' '}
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
          <span>Accept Gumroad test purchases on orders an admin starts (for testing with your own account)</span>
        </label>
        <div style={{ marginTop: 18 }}>
          <SubmitButton pendingText="Saving…">Save pricing</SubmitButton>
        </div>
      </ActionForm>
    </div>
  );
}
