'use server';
// Table workspace actions: seat requests, tasks and brand. (The chat, meetings, milestones, time logs, start order
// and contributor board live in workspaceTable.ts.)
import { revalidatePath } from 'next/cache';
import { currentUser, isAdmin } from '@/lib/session.ts';
import { requestSeat, cancelRequest, decideRequest } from '@/lib/requests.ts';
import { addTask, updateTask, deleteTask, setBrand, type TaskInput, type BrandInput } from '@/lib/tasks.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';

export async function requestSeatAction(seatId: string, proposal?: { text: string; link?: string; uploadId?: string | null }): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: 'Sign in to ask for a seat.' };
  const r = await requestSeat(user.id, String(seatId), proposal ? { text: String(proposal.text ?? ''), link: typeof proposal.link === 'string' ? proposal.link : '', uploadId: proposal.uploadId ? String(proposal.uploadId) : null } : undefined);
  return r.ok ? { ok: true, status: r.request.status } : r;
}

export async function cancelRequestAction(requestId: string): Promise<{ ok: boolean }> {
  const user = await currentUser();
  if (!user) return { ok: false };
  return { ok: await cancelRequest(user.id, String(requestId)) };
}

export async function decideRequestAction(requestId: string, approve: boolean): Promise<{ ok: true; status: string } | { ok: false; error: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: 'Sign in first.' };
  const r = await decideRequest(user.id, await isAdmin(user), String(requestId), Boolean(approve));
  return r.ok ? { ok: true, status: r.status } : r;
}

export async function addTaskAction(productId: string, input: TaskInput, back?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: 'Sign in first.' };
  if (!(await hitRateLimit(`task:${user.id}`, 60, 3600)).allowed) return { ok: false, error: 'That is a lot of tasks in an hour. Take a break.' };
  const r = await addTask(user.id, await isAdmin(user), String(productId), input);
  if (!r.ok) return r;
  if (back) revalidatePath(back);
  return { ok: true };
}

export async function updateTaskAction(taskId: string, patch: TaskInput, back?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: 'Sign in first.' };
  if (!(await hitRateLimit(`taskup:${user.id}`, 200, 3600)).allowed) return { ok: false, error: 'Slow down a little.' };
  const r = await updateTask(user.id, await isAdmin(user), String(taskId), patch);
  if (!r.ok) return r;
  if (back) revalidatePath(back);
  return { ok: true };
}

export async function deleteTaskAction(taskId: string, back?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: 'Sign in first.' };
  const r = await deleteTask(user.id, await isAdmin(user), String(taskId));
  if (r.ok && back) revalidatePath(back);
  return r;
}

export async function setBrandAction(productId: string, input: BrandInput, back?: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await currentUser();
  if (!user) return { ok: false, error: 'Sign in first.' };
  const r = await setBrand(user.id, await isAdmin(user), String(productId), input);
  if (r.ok && back) revalidatePath(back);
  return r;
}
