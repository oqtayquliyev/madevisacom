'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { FormState } from './types.ts';
import { requireUser, currentUser, safeNext, clientKey } from '@/lib/session.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { postMessage, requestInfo, resumeSeat, skipSeat } from '@/lib/workflow.ts';
import { rateCreator, fileReport, saveReviewer, inviteSaved, tipReviewer, deleteAccount } from '@/lib/records.ts';
import { requestCashRefund } from '@/lib/settlement.ts';
import { getOrCreateProof, proofHost, verifyProof } from '@/lib/ownership.ts';
import { getProduct } from '@/lib/tables.ts';
import { beginTotp, confirmTotp } from '@/lib/totp.ts';
import { fileBugReport } from '@/lib/errors.ts';
import { endSession } from '@/lib/session.ts';

const str = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v : '';
};
const slow = (retry: number) => `You are going fast. Try again in ${Math.max(1, Math.ceil(retry / 60))} minute${retry > 60 ? 's' : ''}.`;

export async function postMessageAction(_: FormState, fd: FormData): Promise<FormState> {
  const seatId = str(fd, 'seatId');
  const user = await requireUser(`/seat/${seatId}`);
  const r = await postMessage(user.id, seatId, str(fd, 'body'), str(fd, 'attachmentId') || null);
  if (!r.ok) return { error: r.error };
  revalidatePath(safeNext(str(fd, 'back')));
  return { ok: r.masked ? 'Sent. Contact details were hidden: keep the conversation on MadeVisa so both sides stay protected.' : 'Sent.' };
}

export async function requestInfoAction(_: FormState, fd: FormData): Promise<FormState> {
  const seatId = str(fd, 'seatId');
  const user = await requireUser(`/seat/${seatId}`);
  const r = await requestInfo(user.id, seatId, str(fd, 'question'));
  if (!r.ok) return { error: r.error };
  revalidatePath(`/seat/${seatId}`);
  return { ok: 'Sent. Your hold clock is paused until the creator replies (5 days at most).' };
}

export async function resumeAction(fd: FormData): Promise<void> {
  const user = await requireUser();
  const seatId = str(fd, 'seatId');
  await resumeSeat(user.id, seatId);
  revalidatePath(safeNext(str(fd, 'back')));
}

export async function skipSeatAction(fd: FormData): Promise<void> {
  const user = await requireUser();
  await skipSeat(user.id, str(fd, 'seatId'), str(fd, 'skip') === '1');
  revalidatePath(safeNext(str(fd, 'back')));
}

export async function rateCreatorAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = await rateCreator(user.id, str(fd, 'seatId'), Number(str(fd, 'briefClear')), Number(str(fd, 'fair')), str(fd, 'comment'));
  if (!r.ok) return { error: r.error };
  revalidatePath(`/seat/${str(fd, 'seatId')}`);
  return { ok: 'Thanks. Your rating is part of the creator’s public record.' };
}

export async function reportAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser(safeNext(str(fd, 'back')));
  const r = await fileReport(user.id, str(fd, 'kind'), str(fd, 'targetId'), str(fd, 'reason'), str(fd, 'detail'));
  return r.ok ? { ok: 'Reported. A person reviews every report, usually within 48 hours.' } : { error: r.error };
}

export async function saveReviewerAction(fd: FormData): Promise<void> {
  const user = await requireUser();
  await saveReviewer(user.id, str(fd, 'reviewerId'), str(fd, 'save') !== '0');
  revalidatePath(safeNext(str(fd, 'back')));
}

export async function inviteSavedAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = await inviteSaved(user.id, str(fd, 'reviewerId'), str(fd, 'seatId'));
  return r.ok ? { ok: 'Invitation sent.' } : { error: r.error };
}

export async function tipAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const r = await tipReviewer(user.id, str(fd, 'seatId'), Math.round(Number(str(fd, 'amount')) * 100));
  if (!r.ok) return { error: r.error };
  revalidatePath(safeNext(str(fd, 'back')));
  return { ok: 'Tip sent from your credit.' };
}

export async function requestRefundAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/earnings');
  const r = await requestCashRefund(user.id, Math.round(Number(str(fd, 'amount')) * 100), str(fd, 'note'));
  if (!r.ok) return { error: r.error };
  revalidatePath('/earnings');
  return { ok: 'Request sent. We refund to your original payment method, usually within 5 business days.' };
}

// ---------- ownership proof ----------

export async function startProofAction(fd: FormData): Promise<void> {
  const user = await requireUser();
  const p = await getProduct(str(fd, 'productId'));
  if (p && p.owner_id === user.id) {
    const host = proofHost(p.url);
    if (host) await getOrCreateProof(user.id, host);
  }
  revalidatePath(safeNext(str(fd, 'back')));
}

export async function verifyProofAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const p = await getProduct(str(fd, 'productId'));
  if (!p || p.owner_id !== user.id) return { error: 'Not found.' };
  const rl = await hitRateLimit(`proof:${user.id}`, 12, 3600);
  if (!rl.allowed) return { error: slow(rl.retryAfterSeconds) };
  const host = proofHost(p.url);
  if (!host) return { error: 'This table’s link is not a public domain we can verify.' };
  const r = await verifyProof(user.id, host);
  if (!r.ok) return { error: r.error };
  revalidatePath(`/p/${p.slug}`);
  return { ok: `Verified by ${r.method === 'dns' ? 'DNS record' : r.method === 'file' ? 'file' : 'meta tag'}. Security testers can now take their seat.` };
}

// ---------- account ----------

export async function begin2faAction(_: FormState): Promise<FormState> {
  const user = await requireUser('/settings');
  const secret = await beginTotp(user.id);
  return { ok: `Add this key to your authenticator app, then enter a code below to finish. Key: ${secret}` };
}

export async function confirm2faAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/settings');
  const rl = await hitRateLimit(`totp:${user.id}`, 10, 900);
  if (!rl.allowed) return { error: slow(rl.retryAfterSeconds) };
  const ok = await confirmTotp(user.id, str(fd, 'code'));
  if (!ok) return { error: 'That code is not right. Check the time on your phone and try again.' };
  revalidatePath('/settings');
  return { ok: 'Two-factor authentication is on.' };
}

export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/settings');
  if (str(fd, 'confirm').trim().toLowerCase() !== 'delete my account') return { error: 'Type “delete my account” to confirm.' };
  const r = await deleteAccount(user.id);
  if (!r.ok) return { error: r.error };
  await endSession();
  redirect('/?deleted=1');
}

export async function bugReportAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser();
  const rl = await hitRateLimit(await clientKey('bug'), 6, 3600);
  if (!rl.allowed) return { error: slow(rl.retryAfterSeconds) };
  const r = await fileBugReport(user?.id ?? null, str(fd, 'page'), str(fd, 'detail'));
  return r.ok ? { ok: 'Thank you. We read every report.' } : { error: r.error };
}
