// Paid milestones. A milestone the client adds with an amount waits for payment first (stored as a client
// "proposed" milestone, which professionals do not see). Paying it runs through the same Gumroad checkout as the
// project (order kind "ms:<milestone id>"). Once paid, the amount joins the team budget, is added to the seat's pay
// (held like the rest of the seat's money), and the milestone becomes active for the professional at that seat.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId } from './crypto.ts';
import type { AppEnv } from './env.ts';
import { audit } from './audit.ts';
import { notify } from './notify.ts';
import { getPricing, paymentsReady } from './settings.ts';
import { whopConfigured } from './env.ts';
import { createWhopCheckout } from './whop.ts';
import { checkoutFor, feesFor, MIN_BUDGET_CENTS } from './budget.ts';

export const MILESTONE_PRESETS = [2500, 5000, 10000, 25000, 50000];
export const MILESTONE_MIN_CENTS = MIN_BUDGET_CENTS;
export const MS_KIND = 'ms:';

/** What the client pays for a milestone: the amount plus the client service fee. */
export function milestoneCharge(amountCents: number, poolCents: number, tiers: Parameters<typeof feesFor>[1]): { fee: number; total: number } {
  const pct = feesFor(poolCents + amountCents, tiers).clientPct;
  const fee = Math.round((amountCents * pct) / 100);
  return { fee, total: amountCents + fee };
}

type Row = { id: string; product_id: string; seat_id: string | null; amount_cents: number; status: string; created_by_side: string; title: string; owner_id: string; pool: number; pstatus: string; is_test: number };

async function payable(db: Db, milestoneId: string): Promise<Row | undefined> {
  return db.get<Row>(
    `SELECT m.id, m.product_id, m.seat_id, m.amount_cents, m.status, m.created_by_side, m.title, p.owner_id, p.reward_pool_cents AS pool, p.status AS pstatus, p.is_test
     FROM milestones m JOIN products p ON p.id = m.product_id WHERE m.id = ?`,
    [milestoneId],
  );
}

export async function startMilestoneFunding(milestoneId: string, userId: string, e: AppEnv, now = new Date(), opts: { isAdmin?: boolean } = {}): Promise<{ ok: true; url: string; amountCents: number } | { ok: false; error: string }> {
  const rules = await getPricing(e);
  if (!paymentsReady(rules, e)) return { ok: false, error: 'Payments are not set up on this server yet.' };
  const db = await getDb();
  const m = await payable(db, milestoneId);
  if (!m) return { ok: false, error: 'Milestone not found.' };
  if (m.owner_id !== userId) return { ok: false, error: 'Only the client can pay for a milestone.' };
  if (m.status !== 'proposed' || !m.amount_cents) return { ok: false, error: 'This milestone has nothing to pay.' };
  if (m.pstatus !== 'open') return { ok: false, error: 'Fund the project first. Milestones are paid on running projects.' };
  const charge = milestoneCharge(Number(m.amount_cents), Number(m.pool), rules.feeTiers);
  const ref = randomId(18);
  const allowTest = opts.isAdmin && rules.adminTestPurchases ? 1 : 0;

  if (whopConfigured(e)) {
    const p = await db.get<{ slug: string }>('SELECT slug FROM products WHERE id = ?', [m.product_id]);
    const whopRes = await createWhopCheckout(
      {
        amountCents: charge.total,
        title: `MadeVisa milestone · ${m.title}`,
        redirectUrl: `${e.appUrl}${p ? `/p/${p.slug}/workspace#milestones` : '/dashboard'}`,
        metadata: {
          madevisa_ref: ref,
          whoismoth_ref: ref,
          order_kind: `${MS_KIND}${m.id}`,
          product_id: m.product_id,
          user_id: userId,
        },
      },
      e,
    );
    if (!whopRes.ok) return { ok: false, error: `Could not create Whop checkout (${whopRes.error}).` };
    await db.run(
      "INSERT INTO orders (id, product_id, ref, amount_cents, status, created_at, kind, gumroad_product_id, verification_method, allow_test, created_by) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, 'whop_pending', ?, ?)",
      [randomId(), m.product_id, ref, charge.total, nowIso(now), `${MS_KIND}${m.id}`, whopRes.configId || 'whop', allowTest, userId],
    );
    return { ok: true, url: whopRes.purchaseUrl, amountCents: charge.total };
  }

  const checkout = checkoutFor(charge.total, rules);
  if (!checkout) return { ok: false, error: 'Configure Whop in Admin → Whop setup (or add a checkout link in Admin → Pricing).' };
  await db.run(
    "INSERT INTO orders (id, product_id, ref, amount_cents, status, created_at, kind, gumroad_product_id, allow_test, created_by) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)",
    [randomId(), m.product_id, ref, charge.total, nowIso(now), `${MS_KIND}${m.id}`, checkout.productId, allowTest, userId],
  );
  const url = new URL(checkout.url);
  url.searchParams.set('whoismoth_ref', ref);
  url.searchParams.set('wanted', 'true');
  if (!checkout.fixed) url.searchParams.set('price', (charge.total / 100).toFixed(2));
  return { ok: true, url: url.toString(), amountCents: charge.total };
}

/** Called inside the payment transaction for a milestone order: grow the budget and the seat pay, activate it. */
export async function activatePaidMilestone(db: Db, kind: string, paidCents: number, now = new Date()): Promise<void> {
  if (!kind.startsWith(MS_KIND)) return;
  const m = await payable(db, kind.slice(MS_KIND.length));
  if (!m || m.status !== 'proposed') return;
  const amount = Number(m.amount_cents);
  await db.run('UPDATE products SET reward_pool_cents = reward_pool_cents + ?, fee_cents = fee_cents + ?, budget_cents = budget_cents + ?, updated_at = ? WHERE id = ?', [
    amount,
    Math.max(0, paidCents - amount),
    paidCents,
    nowIso(now),
    m.product_id,
  ]);
  if (m.seat_id) await db.run('UPDATE seats SET reward_cents = reward_cents + ? WHERE id = ?', [amount, m.seat_id]);
  await db.run("UPDATE milestones SET status = 'active', updated_at = ? WHERE id = ?", [nowIso(now), m.id]);
  const p = await db.get<{ slug: string; name: string }>('SELECT slug, name FROM products WHERE id = ?', [m.product_id]);
  const seat = m.seat_id ? await db.get<{ judge_id: string | null }>('SELECT judge_id FROM seats WHERE id = ?', [m.seat_id]) : undefined;
  await db.run("INSERT INTO table_messages (id, product_id, user_id, kind, body, created_at) VALUES (?, ?, NULL, 'system', ?, ?)", [randomId(), m.product_id, `Milestone paid and assigned: ${m.title} ($${(amount / 100).toFixed(2)}).`, nowIso(now)]);
  if (seat?.judge_id && p) await notify(seat.judge_id, `New paid milestone at ${p.name}: ${m.title} ($${(amount / 100).toFixed(2)}).`, `/p/${p.slug}/workspace#milestones`, db, { email: 'new paid milestone' });
}

/** Admin test payment for a milestone (own projects and test-lab projects only), like the project test payment. */
export async function simulateMilestonePayment(adminId: string, milestoneId: string, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const m = await payable(db, milestoneId);
  if (!m) return { ok: false, error: 'Milestone not found.' };
  if (m.owner_id !== adminId && !m.is_test) return { ok: false, error: 'Test payments work only on your own projects and on test-lab projects.' };
  if (m.status !== 'proposed' || !m.amount_cents) return { ok: false, error: 'This milestone has nothing to pay.' };
  if (m.pstatus !== 'open') return { ok: false, error: 'Fund the project first.' };
  const rules = await getPricing();
  const charge = milestoneCharge(Number(m.amount_cents), Number(m.pool), rules.feeTiers);
  const ref = randomId(18);
  await db.run("INSERT INTO orders (id, product_id, ref, amount_cents, status, created_at, kind, allow_test, created_by) VALUES (?, ?, ?, ?, 'pending', ?, ?, 1, ?)", [
    randomId(),
    m.product_id,
    ref,
    charge.total,
    nowIso(now),
    `${MS_KIND}${m.id}`,
    adminId,
  ]);
  const { fulfilOrder } = await import('./payments.ts');
  const outcome = await fulfilOrder(ref, { saleId: `sim_${randomId(10)}`, productId: 'simulated', priceCents: charge.total, refunded: false, disputed: false, test: true }, now, 'admin_simulated');
  if (outcome !== 'funded') return { ok: false, error: outcome.replace(/_/g, ' ') };
  await audit('payment.simulated', adminId, { milestoneId, amountCents: charge.total });
  return { ok: true };
}
