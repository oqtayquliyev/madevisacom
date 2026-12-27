'use server';
import { revalidatePath } from 'next/cache';
import type { FormState } from './types.ts';
import { requireAdmin } from '@/lib/session.ts';
import { setBanned, confirmSaleManually } from '@/lib/admin.ts';
import { setHidden, closeTable } from '@/lib/tables.ts';
import { resolveDispute, markPayoutFailed, proposeMediation, clawback } from '@/lib/takes.ts';
import { submitPayout, approvePayoutRequest } from '@/lib/payouts.ts';
import { resolveReport, setIdentityVerified } from '@/lib/records.ts';
import { resolveRefund } from '@/lib/settlement.ts';
import { env } from '@/lib/env.ts';
import { reviewSignal } from '@/lib/protocol.ts';

const str = (fd: FormData, k: string) => (typeof fd.get(k) === 'string' ? (fd.get(k) as string) : '');

export async function banAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  if (str(fd, 'userId') === admin.id) return;
  await setBanned(admin.id, str(fd, 'userId'), str(fd, 'banned') === '1');
  revalidatePath('/admin/users');
}

export async function hideTableAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setHidden(admin.id, str(fd, 'productId'), str(fd, 'hidden') === '1');
  revalidatePath('/admin/tables');
}

export async function adminCloseAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await closeTable(admin.id, str(fd, 'productId'), true);
  revalidatePath('/admin/tables');
}

export async function resolveDisputeAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const outcome = str(fd, 'outcome') === 'overturn' ? 'overturn' : 'uphold';
  const r = await resolveDispute(admin.id, str(fd, 'disputeId'), outcome, str(fd, 'note'));
  revalidatePath('/admin/disputes');
  return r.ok ? { ok: outcome === 'overturn' ? 'Overturned: take approved and reward credited.' : 'Rejection upheld.' } : { error: r.error };
}

export async function recordPayoutAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const dollars = Number(str(fd, 'amount'));
  const r = await submitPayout(admin.id, str(fd, 'userId'), Math.round(dollars * 100), str(fd, 'method'), str(fd, 'reference'), str(fd, 'note'), str(fd, 'totp'));
  revalidatePath('/admin/payouts');
  if (!r.ok) return { error: r.error };
  return { ok: r.status === 'sent' ? 'Payout recorded.' : 'Large payout: a second admin has to approve it before it is recorded.' };
}

export async function approvePayoutAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await approvePayoutRequest(admin.id, str(fd, 'requestId'), str(fd, 'approve') === '1', str(fd, 'totp'));
  revalidatePath('/admin/payouts');
  return r.ok ? { ok: 'Done.' } : { error: r.error };
}

export async function proposeMediationAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const kind = str(fd, 'kind');
  const r = await proposeMediation(admin.id, str(fd, 'disputeId'), kind === 'approve' ? 'approve' : kind === 'uphold' ? 'uphold' : 'partial', Number(str(fd, 'percent')), str(fd, 'note'));
  revalidatePath('/admin/disputes');
  return r.ok ? { ok: 'Proposal sent. Both sides have 2 days to accept.' } : { error: r.error };
}

export async function clawbackAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await clawback(admin.id, str(fd, 'seatId').trim(), str(fd, 'reason'));
  revalidatePath('/admin/payouts');
  return r.ok ? { ok: `Reversed ${(r.cents / 100).toFixed(2)} USD.` } : { error: r.error };
}

export async function resolveReportAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const a = str(fd, 'action');
  const r = await resolveReport(admin.id, str(fd, 'reportId'), a === 'hide' ? 'hide' : a === 'ban' ? 'ban' : 'dismiss', str(fd, 'note'));
  revalidatePath('/admin/reports');
  return r.ok ? { ok: 'Handled.' } : { error: r.error };
}

export async function resolveRefundAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await resolveRefund(admin.id, str(fd, 'id'), str(fd, 'approve') === '1', str(fd, 'resolution'));
  revalidatePath('/admin/payments');
  return r.ok ? { ok: 'Done.' } : { error: r.error };
}

export async function identityAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await setIdentityVerified(admin.id, str(fd, 'userId'), str(fd, 'on') === '1');
  revalidatePath('/admin/users');
}

export async function payoutFailedAction(fd: FormData): Promise<void> {
  const admin = await requireAdmin();
  await markPayoutFailed(admin.id, str(fd, 'payoutId'));
  revalidatePath('/admin/payouts');
}

export async function confirmSaleAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const r = await confirmSaleManually(admin.id, str(fd, 'ref'), str(fd, 'saleId').trim(), env());
  revalidatePath('/admin/payments');
  return r.ok ? { ok: `Done: ${r.message}.` } : { error: r.message };
}

export async function reviewSignalAction(_: FormState, fd: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const outcome = str(fd, 'outcome') === 'confirm' ? 'confirm' : 'dismiss';
  const r = await reviewSignal(admin.id, str(fd, 'signalId'), outcome, str(fd, 'note'));
  revalidatePath('/admin/signals');
  return r.ok ? { ok: outcome === 'confirm' ? 'Violation confirmed and recorded.' : 'Signal dismissed.' } : { error: r.error };
}
