'use server';
// The table workspace: board, moth, order, replacing people, roles, time, milestones, chat, meetings, company.
import { revalidatePath } from 'next/cache';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { getDb } from '@/lib/db.ts';
import {
  setMoth, setWorking, startMany, spinStart, promoteSeat, reorderSeats, removeFromSeat, addSeat, removeOpenSeat, logTime, decideTime, deleteTime,
  addMilestone, moveMilestone, postChat, scheduleMeeting, cancelMeeting, setCompany, type NewSeat, type ChatLine,
} from '@/lib/workspace.ts';

type R = { ok: true } | { ok: false; error: string };

async function slugOf(productId: string): Promise<string | null> {
  const p = await (await getDb()).get<{ slug: string }>('SELECT slug FROM products WHERE id = ?', [productId]);
  return p?.slug ?? null;
}
async function productOfSeat(seatId: string): Promise<string | null> {
  const s = await (await getDb()).get<{ product_id: string }>('SELECT product_id FROM seats WHERE id = ?', [seatId]);
  return s?.product_id ?? null;
}
async function refresh(productId: string | null) {
  const slug = productId ? await slugOf(productId) : null;
  if (slug) {
    revalidatePath(`/p/${slug}`);
    revalidatePath(`/p/${slug}/workspace`);
  }
}
const signIn = { ok: false as const, error: 'Sign in first.' };

export async function setMothAction(productId: string, seatId: string | null): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await setMoth(u.id, String(productId), seatId ? String(seatId) : null);
  if (r.ok) await refresh(productId);
  return r;
}

export async function reorderSeatsAction(productId: string, ids: string[]): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await reorderSeats(u.id, String(productId), Array.isArray(ids) ? ids.map(String) : []);
  if (r.ok) await refresh(productId);
  return r;
}

export async function removeFromSeatAction(seatId: string, reason: string): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await removeFromSeat(u.id, String(seatId), String(reason ?? ''));
  if (r.ok) await refresh(await productOfSeat(seatId));
  return r;
}

export async function addSeatAction(productId: string, input: NewSeat): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await addSeat(u.id, String(productId), input ?? {});
  if (r.ok) await refresh(productId);
  return r.ok ? { ok: true } : r;
}

export async function removeOpenSeatAction(seatId: string): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const pid = await productOfSeat(seatId);
  const r = await removeOpenSeat(u.id, String(seatId));
  if (r.ok) await refresh(pid);
  return r;
}

export async function logTimeAction(seatId: string, input: { hours?: string; minutes?: string; date?: string; note?: string }): Promise<{ ok: true; cents: number } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await logTime(u.id, String(seatId), input ?? {});
  if (r.ok) await refresh(await productOfSeat(seatId));
  return r;
}

export async function decideTimeAction(entryId: string, approve: boolean): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const e = await (await getDb()).get<{ product_id: string }>('SELECT product_id FROM time_entries WHERE id = ?', [String(entryId)]);
  const r = await decideTime(u.id, String(entryId), Boolean(approve));
  if (r.ok) await refresh(e?.product_id ?? null);
  return r;
}

export async function deleteTimeAction(entryId: string): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const e = await (await getDb()).get<{ product_id: string }>('SELECT product_id FROM time_entries WHERE id = ?', [String(entryId)]);
  const r = await deleteTime(u.id, String(entryId));
  if (r.ok) await refresh(e?.product_id ?? null);
  return r;
}

export async function addMilestoneAction(productId: string, input: { title?: string; details?: string; dueAt?: string; amountCents?: number | string; seatId?: string }): Promise<{ ok: true; id: string; needsPayment: boolean } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await addMilestone(u.id, String(productId), input ?? {});
  if (r.ok) await refresh(productId);
  return r;
}

export async function moveMilestoneAction(id: string, action: string): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const m = await (await getDb()).get<{ product_id: string }>('SELECT product_id FROM milestones WHERE id = ?', [String(id)]);
  const r = await moveMilestone(u.id, String(id), String(action));
  if (r.ok) await refresh(m?.product_id ?? null);
  return r;
}

export async function postChatAction(productId: string, body: string, attachmentId?: string | null): Promise<{ ok: true; line: ChatLine } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return signIn;
  return postChat({ id: u.id, name: u.name }, String(productId), await isAdmin(u), body, new Date(), attachmentId ? String(attachmentId) : null);
}

export async function setWorkingAction(seatId: string, on: boolean): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await setWorking(u.id, String(seatId), Boolean(on));
  if (r.ok) await refresh(await productOfSeat(seatId));
  return r;
}

export async function startManyAction(productId: string, seatIds: string[]): Promise<{ ok: true; started: number } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await startMany(u.id, String(productId), Array.isArray(seatIds) ? seatIds.map(String) : []);
  if (r.ok) await refresh(productId);
  return r;
}

export async function spinStartAction(productId: string): Promise<{ ok: true; seatId: string; kind: 'started' | 'promoted' } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await spinStart(u.id, String(productId));
  if (r.ok) await refresh(productId);
  return r;
}

export async function promoteSeatAction(seatId: string, on: boolean): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await promoteSeat(u.id, String(seatId), Boolean(on));
  if (r.ok) {
    await refresh(await productOfSeat(seatId));
    revalidatePath('/');
  }
  return r;
}

export async function scheduleMeetingAction(productId: string, input: { title?: string; startsAt?: string; minutes?: number | string; link?: string; agenda?: string }): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await scheduleMeeting({ id: u.id, name: u.name }, String(productId), await isAdmin(u), { ...input, minutes: Number(input?.minutes ?? 30) });
  if (r.ok) await refresh(productId);
  return r;
}

export async function cancelMeetingAction(meetingId: string): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const m = await (await getDb()).get<{ product_id: string }>('SELECT product_id FROM meetings WHERE id = ?', [String(meetingId)]);
  const r = await cancelMeeting(u.id, String(meetingId), await isAdmin(u));
  if (r.ok) await refresh(m?.product_id ?? null);
  return r;
}

export async function setCompanyAction(productId: string, name: string): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const r = await setCompany(u.id, String(productId), name);
  if (r.ok) await refresh(productId);
  return r;
}

/** Starts the checkout for a milestone (or, for an admin on their own or a test project, records a test payment). */
export async function payMilestoneAction(id: string, simulate = false): Promise<{ ok: true; url?: string } | { ok: false; error: string }> {
  const u = await currentUser();
  if (!u) return signIn;
  const { env } = await import('@/lib/env.ts');
  const { startMilestoneFunding, simulateMilestonePayment } = await import('@/lib/milestonePay.ts');
  const admin = await isAdmin(u);
  const m = await (await getDb()).get<{ product_id: string }>('SELECT product_id FROM milestones WHERE id = ?', [String(id)]);
  if (simulate) {
    if (!admin) return { ok: false, error: 'Only admins can record a test payment.' };
    const r = await simulateMilestonePayment(u.id, String(id));
    if (r.ok) await refresh(m?.product_id ?? null);
    return r;
  }
  const r = await startMilestoneFunding(String(id), u.id, env(), new Date(), { isAdmin: admin });
  return r.ok ? { ok: true, url: r.url } : r;
}

export async function editBriefAction(productId: string, input: { description: string; question: string }): Promise<R> {
  const u = await currentUser();
  if (!u) return signIn;
  const { editBrief } = await import('@/lib/workspace.ts');
  const r = await editBrief(u.id, String(productId), input ?? {});
  if (r.ok) await refresh(productId);
  return r;
}
