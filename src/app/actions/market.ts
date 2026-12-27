'use server';
// Marketplace v2 actions: the client/professional choice after sign-up, the professional profile, budget
// changes and refunds on a table, test payments, pricing settings and the admin test lab.
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import type { FormState } from './types.ts';
import { requireUser, requireAdmin, safeNext, isAdmin, SESSION_COOKIE } from '@/lib/session.ts';
import { chooseAccountType, saveProProfile } from '@/lib/pros.ts';
import { adjustSplit, cancelAndRefund } from '@/lib/settlement.ts';
import { setPayoneerLink, simulatePayment, startPayoneerClaim, markPayoneerSent, confirmPayoneer, rejectPayoneer, adminAdjustCredit } from '@/lib/payments.ts';
import { getProduct } from '@/lib/tables.ts';
import { env } from '@/lib/env.ts';
import { savePricing } from '@/lib/settings.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { createSession, getSessionUser, destroySession, SESSION_TTL_MS } from '@/lib/auth.ts';
import { isAdminEmail } from '@/lib/env.ts';
import { labCreateTable, labStep, labRunAll, labReset, isSandboxUser, type LabStep } from '@/lib/lab.ts';
import { isRole } from '@/lib/roles.ts';
import { audit } from '@/lib/audit.ts';

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v : '';
};
const cents = (v: string) => Math.round(Number(v.replace(/[^0-9.]/g, '')) * 100);

// ---------- after sign-up: client or professional ----------

export async function chooseIntentAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/tables');
  const as = str(fd, 'as');
  const r =
    as === 'client'
      ? await chooseAccountType(user.id, { as: 'client', goal: str(fd, 'goal'), company: str(fd, 'company') })
      : await chooseAccountType(user.id, { as: 'pro', roles: fd.getAll('roles'), linkedin: str(fd, 'linkedin') });
  if (!r.ok) return { error: r.error };
  await audit('account.type_chosen', user.id, { as });
  revalidatePath('/', 'layout');
  redirect(as === 'client' ? '/submit' : '/tables?mine=1');
}

// ---------- professional profile (asked before the first seat) ----------

export async function proProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/pro/setup');
  const r = await saveProProfile(user.id, {
    headline: fd.get('headline'),
    linkedin: fd.get('linkedin'),
    country: fd.get('country'),
    years: fd.get('years'),
    languages: fd.getAll('languages'),
    rate: fd.get('rate'),
    hourly: fd.get('hourly'),
    specializations: fd.get('specializations') ?? '',
    humanSkills: fd.has('_humanSkills') ? (fd.get('humanSkills') ?? '') : undefined,
    roles: fd.getAll('roles'),
    bio: fd.get('bio') ?? undefined,
    portfolioUrl: fd.get('portfolioUrl') ?? undefined,
    available: fd.get('available') === 'on',
  });
  if (!r.ok) return { error: r.error, field: r.field };
  revalidatePath('/', 'layout');
  const next = safeNext(fd.get('next'));
  return { ok: 'Profile saved.', next: next !== '/' ? next : '/tables' };
}

// ---------- the client's money controls on a table ----------

export async function adjustSplitAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const productId = str(fd, 'productId');
  const seatIds = fd.getAll('seatId').map(String);
  const amounts = fd.getAll('amount').map((v) => cents(String(v)));
  const e = env();
  const { getPricing } = await import('@/lib/settings.ts');
  const r = await adjustSplit(user.id, productId, { budgetCents: cents(str(fd, 'budget')), seats: seatIds.map((seatId, i) => ({ seatId, cents: amounts[i] })) }, e.rewards.minCents, (await getPricing(e)).feeTiers);
  if (!r.ok) return { error: r.error };
  const p = await getProduct(productId);
  if (p) revalidatePath(`/p/${p.slug}`);
  return { ok: `Saved.${r.dueCents ? ` $${(r.dueCents / 100).toFixed(2)} is now due; pay it whenever the work is done.` : ''}${r.creditedCents ? ` $${(r.creditedCents / 100).toFixed(2)} went back to your platform credit.` : ''}` };
}

export async function cancelTableAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const productId = str(fd, 'productId');
  if (str(fd, 'confirm') !== 'on') return { error: 'Tick the box to confirm.' };
  const r = await cancelAndRefund(user.id, productId);
  if (!r.ok) return { error: r.error };
  const p = await getProduct(productId);
  if (p) revalidatePath(`/p/${p.slug}`);
  return { ok: r.refundCents ? `Cancelled. $${(r.refundCents / 100).toFixed(2)} is on its way back to your original payment method (an admin confirms the refund).` : 'Cancelled.' };
}

/** Admin only: mark the next payment as paid without Gumroad, on the admin's own or a sandbox table. */
export async function simulatePaymentAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const productId = str(fd, 'productId');
  const r = await simulatePayment(admin.id, productId);
  if (!r.ok) return { error: r.error };
  const p = await getProduct(productId);
  if (p) revalidatePath(`/p/${p.slug}`);
  revalidatePath('/admin/lab');
  return { ok: `Test payment recorded: ${r.kind}, $${(r.amountCents / 100).toFixed(2)}.` };
}

// ---------- admin: pricing ----------

export async function savePricingAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const dollars = fd.getAll('tierDollars').map(String);
  const urls = fd.getAll('tierUrl').map(String);
  const ids = fd.getAll('tierProductId').map(String);
  const r = await savePricing(admin.id, {
    tiers: dollars.map((d, i) => ({ dollars: d, url: urls[i] ?? '', productId: ids[i] ?? '' })),
    customUrl: fd.get('customUrl'),
    customProductId: fd.get('customProductId'),
    depositAboveDollars: fd.get('depositAbove'),
    depositPercent: fd.get('depositPercent'),
    maxSeats: fd.get('maxSeats'),
    adminTestPurchases: fd.get('adminTestPurchases'),
    payoneerUrl: fd.get('payoneerUrl'),
    payoneerEnabled: fd.get('payoneerEnabled'),
    payoneerHomeCountry: fd.get('payoneerHomeCountry'),
    clientFeePercent: fd.get('clientFeePercent'),
    feeTiers: fd.getAll('feeFrom').map((f, i) => ({ fromDollars: f, clientPct: fd.getAll('feeClient')[i], proPct: fd.getAll('feePro')[i] })),
  });
  revalidatePath('/admin/pricing');
  return r.ok ? { ok: 'Pricing saved. New tables and payments use it straight away.' } : { error: r.error };
}

// ---------- admin: test lab ----------

export async function labCreateAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const roles = fd.getAll('roles').map(String).filter(isRole);
  const input = { owner: (str(fd, 'owner') === 'me' ? 'me' : 'sandbox') as 'me' | 'sandbox', budgetCents: cents(str(fd, 'budget')), roles, workOrder: (str(fd, 'workOrder') === 'sequential' ? 'sequential' : 'parallel') as 'parallel' | 'sequential' };
  if (str(fd, 'intent') === 'all') {
    const r = await labRunAll(admin.id, input);
    revalidatePath('/admin/lab');
    return r.ok ? { ok: r.lines.join(' · ') } : { error: r.lines.join(' · ') };
  }
  const r = await labCreateTable(admin.id, input);
  revalidatePath('/admin/lab');
  return r.ok ? { ok: 'Sandbox table created. Drive it step by step below.' } : { error: r.error };
}

export async function labStepAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const step = str(fd, 'step') as LabStep;
  const r = await labStep(admin.id, str(fd, 'productId'), step, { raiseCents: cents(str(fd, 'raise') || '50') });
  revalidatePath('/admin/lab');
  return r.ok ? { ok: r.message } : { error: r.message };
}

export async function labResetAction(): Promise<void> {
  const admin = await requireAdmin();
  await labReset(admin.id);
  revalidatePath('/admin/lab');
  redirect('/admin/lab?reset=1');
}

const RETURN_COOKIE = 'wm_lab_return';

/** See the site as a sandbox user. The admin's own session is kept aside and restored with "Back to admin". */
export async function labActAsAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  const userId = str(fd, 'userId');
  if (!(await isSandboxUser(userId))) redirect('/admin/lab');
  if (!(await hitRateLimit(`lab-act:${admin.id}`, 60, 3600)).allowed) redirect('/admin/lab');
  const jar = await cookies();
  const mine = jar.get(SESSION_COOKIE)?.value;
  if (!mine) redirect('/login');
  const token = await createSession(userId);
  const secure = process.env.NODE_ENV === 'production';
  jar.set(RETURN_COOKIE, mine, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: SESSION_TTL_MS / 1000 });
  jar.set(SESSION_COOKIE, token, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 12 * 3600 });
  await audit('lab.act_as', admin.id, { userId });
  redirect(safeNext(fd.get('next')));
}

export async function labReturnAction(): Promise<void> {
  const jar = await cookies();
  const saved = jar.get(RETURN_COOKIE)?.value;
  const back = saved ? await getSessionUser(saved) : null;
  if (!back || !isAdminEmail(back.email)) {
    jar.delete(RETURN_COOKIE);
    redirect('/login');
  }
  const current = jar.get(SESSION_COOKIE)?.value;
  const cur = await getSessionUser(current);
  if (cur && (await isSandboxUser(cur.id))) await destroySession(current);
  const secure = process.env.NODE_ENV === 'production';
  jar.set(SESSION_COOKIE, saved!, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: SESSION_TTL_MS / 1000 });
  jar.delete(RETURN_COOKIE);
  redirect('/admin/lab');
}

/** For the banner: is this a sandbox session started from the lab? */
export async function labActingInfo(): Promise<boolean> {
  const jar = await cookies();
  return Boolean(jar.get(RETURN_COOKIE)?.value);
}

export async function isAdminUser(): Promise<boolean> {
  return isAdmin(await requireUser());
}

// ---------- Payoneer (manual) ----------

export async function payoneerStartAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const productId = str(fd, 'productId');
  // Payoneer payment requests are for business-to-business payments only, so this path is for business clients.
  const company = str(fd, 'company').trim();
  if (company.length < 2) return { error: 'Add the company or business name that pays.' };
  if (str(fd, 'business') !== 'on') return { error: 'Payoneer invoices are for business clients. Paying personally? Use the Gumroad checkout.' };
  const r = await startPayoneerClaim(productId, user.id, `Business: ${company}`);
  if (r.ok) {
    const { getDb } = await import('@/lib/db.ts');
    await (await getDb()).run("UPDATE users SET company = CASE WHEN company = '' THEN ? ELSE company END WHERE id = ?", [company.slice(0, 80), user.id]);
  }
  if (!r.ok) return { error: r.error };
  const p = await getProduct(productId);
  if (p) revalidatePath(`/p/${p.slug}`);
  return { ok: `Your code is ${r.claim.code}. Pay $${(r.claim.amount_cents / 100).toFixed(2)} through the Payoneer payment request as your business and write the code in the reference.` };
}

export async function payoneerSentAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = await markPayoneerSent(str(fd, 'productId'), user.id, str(fd, 'payer'));
  if (!r.ok) return { error: r.error };
  return { ok: 'Thanks. We check Payoneer and open your table as soon as the payment shows up (usually within a few hours). You get a notification.' };
}

export async function payoneerConfirmAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await confirmPayoneer(admin.id, str(fd, 'orderId'), str(fd, 'payoneerRef'), cents(str(fd, 'received') || '0'));
  revalidatePath('/admin/payments');
  return r.ok ? { ok: 'Confirmed. The client was notified.' } : { error: r.error };
}

export async function payoneerRejectAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await rejectPayoneer(admin.id, str(fd, 'orderId'), str(fd, 'reason'));
  revalidatePath('/admin/payments');
  return r.ok ? { ok: 'Removed. The client was told.' } : { error: r.error };
}

export async function adjustCreditAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const raw = str(fd, 'amount').trim();
  const amount = Math.round(Number(raw) * 100);
  const r = await adminAdjustCredit(admin.id, str(fd, 'email'), Number.isFinite(amount) ? amount : 0, str(fd, 'memo'));
  revalidatePath('/admin/payments');
  return r.ok ? { ok: `Balance updated for ${r.name}.` } : { error: r.error };
}

export async function payoneerLinkAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await setPayoneerLink(admin.id, str(fd, 'orderId'), str(fd, 'url'));
  revalidatePath('/admin/payments');
  return r.ok ? { ok: 'Link saved. The client was notified.' } : { error: r.error };
}
