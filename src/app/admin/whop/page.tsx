import type { Metadata } from 'next';
import Link from 'next/link';
import { env, whopConfigured } from '@/lib/env.ts';
import { getPricing } from '@/lib/settings.ts';
import { PAID_CATALOG } from '@/lib/checkout.ts';
import { money } from '@/lib/roles.ts';

export const metadata: Metadata = { title: 'Whop setup' };
export const dynamic = 'force-dynamic';

function Copy({ label, text }: { label: string; text: string }) {
  return (
    <div className="gs-copy">
      <span>{label}</span>
      <pre>{text}</pre>
    </div>
  );
}

/** Step-by-step Whop checkout & webhook setup plus live readiness check. */
export default async function WhopSetup() {
  const e = env();
  const rules = await getPricing(e);
  const ready = whopConfigured(e);
  const webhookUrl = `${e.appUrl}/api/webhooks/whop`;

  const checks: [string, boolean, string][] = [
    ['WHOP_API_KEY', Boolean(e.whop.apiKey), 'Whop → Developer → API keys (needs checkout & payment read permissions)'],
    ['WHOP_COMPANY_ID', Boolean(e.whop.companyId), 'Your Whop business ID (starts with biz_...) from your dashboard URL'],
    ['WHOP_WEBHOOK_SECRET', Boolean(e.whop.webhookSecret), 'Signing secret (starts with ws_...) from the webhook you create below'],
    ['Admin test purchases', rules.adminTestPurchases, 'Admin → Pricing. Accepts test orders started by your admin account'],
  ];

  return (
    <div className="stack gs" style={{ ['--gap' as string]: '24px' }}>
      <div>
        <h1 className="h2">Whop checkout setup</h1>
        <p className="muted">
          MadeVisa now creates dynamic Whop checkout sessions automatically for any exact amount (project budgets, deposits, balances, milestones, and future paid items).{' '}
          {ready ? <b className="good">Whop is connected.</b> : <b className="bad">Whop is not connected yet.</b>}
        </p>
      </div>

      <section className="card stack">
        <h2 className="h3">1. Connection status</h2>
        <ul className="gs-checks">
          {checks.map(([k, ok, hint]) => (
            <li key={k} className={ok ? 'good' : 'bad'}>
              <b>{ok ? '✓' : '✗'}</b> <code>{k}</code> <span className="muted">{hint}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="card stack">
        <h2 className="h3">2. Environment variables</h2>
        <p className="small muted">
          Unlike Gumroad, you do <b>not</b> need to create a separate product for every table price. With these 3 values, MadeVisa calls Whop&apos;s Checkout Configurations API for the exact dollar amount every time.
        </p>
        <Copy
          label="Copy into your hosting environment variables"
          text={`WHOP_API_KEY=<from Whop → Developer → API keys>\nWHOP_COMPANY_ID=<biz_... from your Whop dashboard URL>\nWHOP_WEBHOOK_SECRET=<ws_... from the webhook below>\nWHOP_ALLOW_TEST_PURCHASES=false`}
        />
      </section>

      <section className="card stack">
        <h2 className="h3">3. Webhook endpoint</h2>
        <p className="small muted">
          In Whop → Developer → Webhooks → Create webhook. Select events: <code>payment.succeeded</code>, <code>payment.failed</code>, <code>payment.refunded</code>, <code>dispute.created</code>.
        </p>
        <Copy label="Webhook URL" text={webhookUrl} />
      </section>

      <section className="card stack">
        <h2 className="h3">4. Reusable catalog (for future paid features)</h2>
        <p className="small muted">
          All future paid items go through <code>POST /api/checkout</code> using one shared webhook. Leave the plan ID env var empty to use dynamic one-time pricing, or paste a Whop <code>plan_...</code> ID to attach a subscription or custom checkout link.
        </p>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Item</th>
                <th>Catalog key</th>
                <th className="r">Default price</th>
                <th>Optional plan env var</th>
              </tr>
            </thead>
            <tbody>
              {Object.values(PAID_CATALOG).map((item) => (
                <tr key={item.key}>
                  <td>{item.title}</td>
                  <td><code>{item.key}</code></td>
                  <td className="r num">{money(item.defaultAmountCents)}</td>
                  <td><code>{item.planEnvKey}</code></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card stack">
        <h2 className="h3">5. Test it</h2>
        <ol className="small gs-steps">
          <li>Add the 3 env vars above and redeploy.</li>
          <li>Open <Link href="/admin/lab">Admin → Test lab</Link> or publish a test project as admin.</li>
          <li>Press Pay — you&apos;ll be sent straight to Whop Checkout with the exact total prefilled.</li>
          <li>Whop verifies the payment via signed webhook and unlocks the order in <Link href="/admin/payments">Admin → Payments</Link>.</li>
        </ol>
      </section>
    </div>
  );
}
