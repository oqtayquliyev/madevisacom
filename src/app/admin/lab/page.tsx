import Link from 'next/link';
import { requireAdmin } from '@/lib/session.ts';
import { labState } from '@/lib/lab.ts';
import { getPricing } from '@/lib/settings.ts';
import { ROLES, ROLE_KEYS, ROLE_ORDER } from '@/lib/roles.ts';
import { presetAmounts, balanceDue } from '@/lib/budget.ts';
import { nextPayment } from '@/lib/payments.ts';
import { labCreateAction, labStepAction, labResetAction, labActAsAction } from '@/app/actions/market.ts';
import { ActionForm, SubmitButton } from '@/components/FormKit.tsx';
import { MiniTable } from '@/components/MiniTable.tsx';

export const dynamic = 'force-dynamic';

const usd = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0, maximumFractionDigits: 2 })}`;
const FLOW = ['Create table', 'Pay (deposit or full)', 'Pros take seats', 'Pros submit takes', 'Client approves', 'Pay the balance', 'Rewards clear', 'Settle / refund'];

export default async function AdminLab({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const st = await labState(admin.id);
  const rules = await getPricing();
  const sum = (userId: string) => st.money.filter((m) => m.user_id === userId).reduce((a, m) => a + Number(m.total), 0);
  const creditOf = (userId: string) => Number(st.credit.find((c) => c.user_id === userId)?.total ?? 0);

  return (
    <div className="stack" style={{ ['--gap' as string]: '24px' }}>
      <div>
        <h1 className="h2">Test lab</h1>
        <p className="muted" style={{ marginTop: 6 }}>
          Try the whole marketplace with sandbox people and no real money: put a product on the table, pay, share it among professionals, approve, pay the balance, refund. Sandbox tables and
          people never show up in public lists, the directory or the city.
        </p>
        {sp.reset ? <p className="notice notice-ok small" style={{ marginTop: 10 }}>Sandbox cleared.</p> : null}
        <ol className="lab-flow" aria-label="The flow">
          {FLOW.map((f, i) => (
            <li key={f}>
              <span>{i + 1}</span>
              {f}
            </li>
          ))}
        </ol>
      </div>

      <ActionForm action={labCreateAction} className="card stack">
        <h2 className="h3">1. Put a product on the table</h2>
        <div className="row row-wrap" style={{ ['--gap' as string]: '16px', alignItems: 'flex-start' }}>
          <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="label small">Client</legend>
            <label className="check small">
              <input type="radio" name="owner" value="sandbox" defaultChecked /> <span>Sandbox client (Lab Client)</span>
            </label>
            <label className="check small">
              <input type="radio" name="owner" value="me" /> <span>Me (my admin account, so I can also pay through real Gumroad as a test purchase)</span>
            </label>
          </fieldset>
          <label className="field" style={{ width: 200, margin: 0 }}>
            <span className="label small">Budget ($)</span>
            <input className="input" name="budget" list="lab-budgets" defaultValue="100" inputMode="decimal" />
            <datalist id="lab-budgets">
              {presetAmounts(rules).map((c) => (
                <option key={c} value={c / 100} />
              ))}
              <option value="500" />
              <option value="1200" />
            </datalist>
            <span className="hint">Above {usd(rules.depositAboveCents)} it starts with a deposit.</span>
          </label>
          <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
            <legend className="label small">Work order</legend>
            <label className="check small">
              <input type="radio" name="workOrder" value="parallel" defaultChecked /> <span>All at once</span>
            </label>
            <label className="check small">
              <input type="radio" name="workOrder" value="sequential" /> <span>In order</span>
            </label>
          </fieldset>
        </div>
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="label small">
            Seats ({3} to {rules.maxSeats})
          </legend>
          <div className="chips">
            {ROLE_KEYS.filter((r) => r !== 'breaker').map((r) => (
              <label key={r} className="chip" style={{ cursor: 'pointer' }}>
                <input type="checkbox" name="roles" value={r} defaultChecked={['analyst', 'designer', 'developer', 'user'].includes(r)} style={{ accentColor: ROLES[r].color }} />
                {ROLES[r].name}
                <span className="tiny muted">{ROLE_ORDER[r].step}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="row row-wrap" style={{ ['--gap' as string]: '10px' }}>
          <SubmitButton className="btn btn-ink" name="intent" value="create" pendingText="Creating…">
            Create the table
          </SubmitButton>
          <SubmitButton className="btn btn-ember" name="intent" value="all" pendingText="Running every step…">
            Run the whole flow in one go
          </SubmitButton>
        </div>
      </ActionForm>

      <section className="stack" style={{ ['--gap' as string]: '14px' }}>
        <h2 className="h3">2. Drive a table step by step</h2>
        {st.tables.length ? (
          st.tables.map((t) => {
            const next = nextPayment({ ...t, fee_cents: t.budget_cents - t.reward_pool_cents });
            const due = balanceDue(t.budget_cents, t.paid_cents);
            const pending = t.seats.reduce((a, s) => a + Number(s.reward_pending ?? 0), 0);
            const orders = st.orders.filter((o) => o.product_id === t.id);
            return (
              <article key={t.id} className="card lab-table">
                <MiniTable seats={t.seats.map((s) => ({ role: s.role, cents: s.reward_cents, open: s.status === 'open' }))} total={t.reward_pool_cents} size={120} />
                <div className="stack" style={{ ['--gap' as string]: '8px', minWidth: 0 }}>
                  <div className="row spread row-wrap">
                    <p className="strong">
                      <Link className="link" href={`/p/${t.slug}`}>
                        {t.name}
                      </Link>{' '}
                      <span className="pill">{t.status.replace('_', ' ')}</span>
                    </p>
                    <span className="tiny muted">client: {t.ownerIsAdmin ? 'you' : t.owner}</span>
                  </div>
                  <p className="small">
                    Budget <b>{usd(t.budget_cents)}</b> · paid <b>{usd(t.paid_cents)}</b>
                    {due ? (
                      <>
                        {' '}
                        · due <b style={{ color: 'var(--ember-ink)' }}>{usd(due)}</b>
                      </>
                    ) : null}
                    {t.deposit_cents ? ` · deposit ${usd(t.deposit_cents)}` : ''}
                    {pending ? ` · ${usd(pending)} of rewards waiting for the balance` : ''}
                  </p>
                  <ul className="lab-seats">
                    {t.seats.map((s) => (
                      <li key={s.id} style={{ ['--c' as string]: ROLES[s.role].color }}>
                        <b>{ROLES[s.role].name}</b> {usd(s.reward_cents)} · {s.status}
                        {s.judge_name ? ` · ${s.judge_name}` : ''}
                        {s.reward_pending ? ' · reward waiting' : ''}
                      </li>
                    ))}
                  </ul>
                  {orders.length ? (
                    <p className="tiny muted">
                      Payments: {orders.map((o) => `${o.kind} ${usd(o.amount_cents)} ${o.status}${o.verification_method ? ` (${o.verification_method.replace('_', ' ')})` : ''}`).join(' · ')}
                    </p>
                  ) : null}
                  <ActionForm action={labStepAction} className="lab-steps">
                    <input type="hidden" name="productId" value={t.id} />
                    <SubmitButton className="btn btn-sm btn-ember" name="step" value="pay" pendingText="…" disabled={!next}>
                      {next ? `Pay ${next.kind} ${usd(next.amountCents)}` : 'Fully paid'}
                    </SubmitButton>
                    <SubmitButton className="btn btn-sm" name="step" value="seat" pendingText="…">
                      Pros take seats
                    </SubmitButton>
                    <SubmitButton className="btn btn-sm" name="step" value="submit" pendingText="…">
                      Submit takes
                    </SubmitButton>
                    <SubmitButton className="btn btn-sm" name="step" value="approve" pendingText="…">
                      Approve all
                    </SubmitButton>
                    <SubmitButton className="btn btn-sm btn-ghost" name="step" value="raise" pendingText="…">
                      Raise budget +$50
                    </SubmitButton>
                    <SubmitButton className="btn btn-sm btn-ghost" name="step" value="settle" pendingText="…">
                      Deadline now + settle
                    </SubmitButton>
                    <SubmitButton className="btn btn-sm btn-ghost btn-danger" name="step" value="cancel" pendingText="…">
                      Cancel + refund
                    </SubmitButton>
                  </ActionForm>
                </div>
              </article>
            );
          })
        ) : (
          <p className="empty small">No sandbox tables yet. Create one above.</p>
        )}
      </section>

      <section className="card stack">
        <h2 className="h3">3. See it through their eyes</h2>
        <p className="small muted">Open the site as a sandbox person (your admin session is kept aside; a bar at the top takes you back).</p>
        {st.users.length ? (
          <div className="dt-wrap">
            <table className="dt">
              <thead>
                <tr>
                  <th>Person</th>
                  <th>Type</th>
                  <th className="r">Earned</th>
                  <th className="r">Credit</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {st.users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      {u.name}
                      <div className="tiny muted">{u.skills ? u.skills.split(',').map((r) => ROLES[r as keyof typeof ROLES]?.name ?? r).join(', ') : u.email}</div>
                    </td>
                    <td>{u.account_type}</td>
                    <td className="r num">{usd(sum(u.id))}</td>
                    <td className="r num">{usd(creditOf(u.id))}</td>
                    <td className="r">
                      <form action={labActAsAction}>
                        <input type="hidden" name="userId" value={u.id} />
                        <input type="hidden" name="next" value={u.account_type === 'client' ? '/dashboard' : '/earnings'} />
                        <button className="btn btn-sm btn-ghost" type="submit">
                          Act as
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="small muted">The sandbox people are created with the first table.</p>
        )}
      </section>

      <section className="card stack">
        <h2 className="h3">Log</h2>
        {st.log.length ? (
          <ul className="lab-log">
            {st.log.map((l, i) => {
              let msg = '';
              try {
                msg = (JSON.parse(l.metadata_json) as { message?: string }).message ?? '';
              } catch {
                msg = '';
              }
              return (
                <li key={i}>
                  <span className="tiny muted">{l.created_at.slice(11, 19)}</span> <b>{l.action.replace('lab.', '')}</b> {msg}
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="small muted">Nothing yet.</p>
        )}
      </section>

      <form action={labResetAction} className="card card-mist row spread row-wrap">
        <p className="small">Remove every sandbox person and table (with their seats, takes, payments and ledger rows). Real data is not touched.</p>
        <button className="btn btn-sm btn-danger" type="submit">
          Reset the sandbox
        </button>
      </form>
    </div>
  );
}
