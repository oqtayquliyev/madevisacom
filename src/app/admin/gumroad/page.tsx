import type { Metadata } from 'next';
import Link from 'next/link';
import { env } from '@/lib/env.ts';
import { getPricing, paymentsReady } from '@/lib/settings.ts';
import { feesFor, MIN_BUDGET_CENTS } from '@/lib/budget.ts';
import { money } from '@/lib/roles.ts';

export const metadata: Metadata = { title: 'Gumroad setup' };
export const dynamic = 'force-dynamic';

function Copy({ label, text }: { label: string; text: string }) {
  return (
    <div className="gs-copy">
      <span>{label}</span>
      <pre>{text}</pre>
    </div>
  );
}

/** Everything to create on Gumroad, with the exact texts, and a live check of what is connected. */
export default async function GumroadSetup() {
  const e = env();
  const rules = await getPricing(e);
  const ready = paymentsReady(rules, e);
  const ping = `${e.appUrl}/api/webhooks/gumroad?token=${e.gumroad.webhookToken ?? '<GUMROAD_WEBHOOK_SECRET>'}`;
  const f = feesFor(0, rules.feeTiers);
  const checks: [string, boolean, string][] = [
    ['GUMROAD_PRODUCT_URL', Boolean(e.gumroad.productUrl), 'Link to the pay-what-you-want product below'],
    ['GUMROAD_PRODUCT_ID', Boolean(e.gumroad.productId), 'Its product ID'],
    ['GUMROAD_WEBHOOK_SECRET', Boolean(e.gumroad.webhookToken), 'Any long random string, also used in the Ping URL'],
    ['GUMROAD_ACCESS_TOKEN', Boolean(e.gumroad.accessToken), 'Lets MadeVisa confirm each sale with Gumroad'],
    ['Admin test purchases', rules.adminTestPurchases, 'Admin → Pricing. Lets your admin account pay with a Gumroad test purchase'],
  ];
  const tiers = [2500, 5000, 10000, 25000, 50000];
  return (
    <div className="stack gs" style={{ ['--gap' as string]: '24px' }}>
      <div>
        <h1 className="h2">Gumroad setup</h1>
        <p className="muted">Create these on Gumroad, paste the values into Vercel, and test with your admin account. {ready ? <b className="good">Payments are connected.</b> : <b className="bad">Payments are not connected yet.</b>}</p>
      </div>

      <section className="card stack">
        <h2 className="h3">1. Status</h2>
        <ul className="gs-checks">
          {checks.map(([k, ok, hint]) => (
            <li key={k} className={ok ? 'good' : 'bad'}>
              <b>{ok ? '✓' : '✗'}</b> <code>{k}</code> <span className="muted">{hint}</span>
            </li>
          ))}
          <li className={rules.custom ? 'good' : 'bad'}>
            <b>{rules.custom ? '✓' : '✗'}</b> Pay-what-you-want product active{rules.tiers.length ? ` · ${rules.tiers.length} fixed price products` : ''}
          </li>
        </ul>
      </section>

      <section className="card stack">
        <h2 className="h3">2. The main product (required)</h2>
        <p className="small muted">Gumroad → Products → New product → Digital product. One product takes every amount: deposits, balances and full payments.</p>
        <Copy label="Name" text="MadeVisa project payment" />
        <Copy label="Price" text={`Pay what you want: ON\nMinimum price: ${money(MIN_BUDGET_CENTS)}\nSuggested price: ${money(MIN_BUDGET_CENTS)}\nQuantity: off`} />
        <Copy label="Summary (one line)" text="Payment for a project on MadeVisa. The amount is set by your project." />
        <Copy
          label="Description"
          text={`This is the payment for your project on MadeVisa.\n\nThe amount is filled in for you from your project: the team budget plus the ${f.clientPct}% service fee, or the deposit or balance that is due.\n\nYour money is held for your team and released role by role when you approve their work. Unfilled roles come back to you.\n\nQuestions? ${e.appUrl}/contact`}
        />
        <Copy label="Content (what the buyer sees after paying)" text={`Thank you. Your payment is being confirmed and your project opens in a minute.\n\nGo back to your projects: ${e.appUrl}/dashboard?tab=tables`} />
        <Copy label="Receipt note" text="Payment for your MadeVisa project. It is held for your team until you approve their work." />
        <Copy label="Then copy into Vercel" text={`GUMROAD_PRODUCT_URL=https://<you>.gumroad.com/l/<product-link>\nGUMROAD_PRODUCT_ID=<Product ID from the product's settings>`} />
      </section>

      <section className="card stack">
        <h2 className="h3">3. Ping and API token</h2>
        <Copy label="Gumroad → Settings → Advanced → Ping endpoint" text={ping} />
        <Copy label="Gumroad → Settings → Advanced → Applications → create an application → Generate access token" text="GUMROAD_ACCESS_TOKEN=<the token>" />
        <Copy label="Vercel → Settings → Environment variables" text={`GUMROAD_WEBHOOK_SECRET=<same random string as in the Ping URL>\nGUMROAD_ALLOW_TEST_PURCHASES=false`} />
        <p className="small muted">Keep GUMROAD_ALLOW_TEST_PURCHASES=false. Test purchases are accepted only for orders your admin account starts, when “Admin test purchases” is on in Admin → Pricing.</p>
      </section>

      <section className="card stack">
        <h2 className="h3">4. Optional fixed-price products</h2>
        <p className="small muted">Only if you want exact buttons for common budgets. Each product price is what the client pays (budget + {f.clientPct}% fee). Add their links in Admin → Pricing.</p>
        <div className="dt-wrap">
          <table className="dt">
            <thead>
              <tr>
                <th>Product name</th>
                <th className="r">Gumroad price</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((b) => (
                <tr key={b}>
                  <td>MadeVisa project · {money(b)} team budget</td>
                  <td className="r num">{money(b + Math.round((b * feesFor(b, rules.feeTiers).clientPct) / 100))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card stack">
        <h2 className="h3">5. Test the whole flow with your admin account</h2>
        <ol className="small gs-steps">
          <li>Turn on “Admin test purchases” in <Link href="/admin/pricing">Admin → Pricing</Link>.</li>
          <li>
            Signed in as the admin, <Link href="/submit">publish a project</Link>. Admins are not held to the daily project limit for new accounts.
          </li>
          <li>On the project page press Pay. You go to the same Gumroad checkout every client sees, with the amount filled in.</li>
          <li>Stay signed in to Gumroad as the seller: Gumroad marks your own purchase as a test, so no card is charged.</li>
          <li>Gumroad pings MadeVisa, the sale is checked with the API, and the project opens. Check it under <Link href="/admin/payments">Admin → Payments</Link>.</li>
          <li>No Gumroad yet? The project page shows “Admin test: mark as paid”, which runs the same confirmation without a card.</li>
        </ol>
      </section>
    </div>
  );
}
