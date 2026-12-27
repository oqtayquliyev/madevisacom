import Link from 'next/link';
import { adminStats } from '@/lib/admin.ts';
import { env, emailConfigured } from '@/lib/env.ts';
import { getPricing, paymentsReady } from '@/lib/settings.ts';
import { money } from '@/lib/roles.ts';

export default async function AdminHome() {
  const s = await adminStats();
  const e = env();
  const rules = await getPricing(e);
  const checks: [string, boolean, string][] = [
    ['Google sign-in', Boolean(e.google), 'GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET'],
    ['Email (verification, resets)', emailConfigured(e), 'RESEND_API_KEY / EMAIL_FROM'],
    ['Gumroad payments', paymentsReady(rules, e), `GUMROAD_WEBHOOK_SECRET / GUMROAD_ACCESS_TOKEN, plus ${rules.tiers.length} price tier(s)${rules.custom ? ' and a custom-amount product' : ''} (Admin → Pricing)`],
    ['Daily housekeeping cron', Boolean(process.env.CRON_SECRET), 'CRON_SECRET'],
  ];
  return (
    <div className="stack" style={{ ['--gap' as string]: '28px' }}>
      <div className="row spread row-wrap">
        <h1 className="h2">Overview</h1>
        <Link className="btn btn-ember btn-sm" href="/admin/lab">
          Open the test lab
        </Link>
      </div>
      <div className="stats">
        <Stat n={s.users} label="Users" />
        <Stat n={s.openTables} label="Open tables" href="/admin/tables" />
        <Stat n={s.awaitingFunding} label="Awaiting funding" href="/admin/payments" />
        <Stat n={s.takesToDecide} label="Takes awaiting creators" />
        <Stat n={s.openDisputes} label="Open disputes" href="/admin/disputes" />
        <Stat n={s.flagged} label="Flagged takes" href="/admin/disputes" />
        <Stat n={money(s.fundedCents)} label="Funded via Gumroad" />
        <Stat n={money(s.owedCents)} label="Owed to reviewers" href="/admin/payouts" />
      </div>
      <section>
        <h2 className="h3" style={{ marginBottom: 10 }}>
          Setup
        </h2>
        <div className="dt-wrap">
          <table className="dt">
            <tbody>
              {checks.map(([name, ok, vars]) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td>{ok ? <span className="pill pill-ok">Configured</span> : <span className="pill pill-warn">Missing</span>}</td>
                  <td className="small muted">{vars}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ n, label, href }: { n: number | string; label: string; href?: string }) {
  const inner = (
    <>
      <b>{n}</b>
      <span>{label}</span>
    </>
  );
  return href ? (
    <Link className="stat" href={href}>
      {inner}
    </Link>
  ) : (
    <div className="stat">{inner}</div>
  );
}
