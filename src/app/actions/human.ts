'use server';
// Admin actions for the Human Advantage data (capabilities, families, role mappings, future professions, sources).
import { revalidatePath, revalidateTag } from 'next/cache';
import { redirect } from 'next/navigation';
import type { FormState } from './types.ts';
import { requireAdmin } from '@/lib/session.ts';
import { deleteRoleCap, FUTURE_FIELDS, reseed, saveCapability, saveFamily, saveFuture, saveRoleCap, saveRoleMeta, saveSource } from '@/lib/human/admin.ts';

const s = (fd: FormData, k: string) => {
  const v = fd.get(k);
  return typeof v === 'string' ? v : '';
};
const done = (r: { ok: true; id?: string } | { ok: false; error: string }, ok: string): FormState => {
  revalidatePath('/admin/human');
  revalidatePath('/human-jobs', 'layout');
  revalidateTag('hx'); // the cached explorer, search and Role Market data
  return r.ok ? { ok } : { error: r.error };
};

export async function saveCapabilityAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  const id = s(fd, 'id') || undefined;
  const r = await saveCapability(a.id, { id, name: fd.get('name'), family: fd.get('family'), basis: fd.get('basis'), definition: fd.get('definition'), why: fd.get('why'), ai: fd.get('ai'), human: fd.get('human'), industries: fd.get('industries'), status: fd.get('status') });
  if (r.ok && !id) redirect(`/admin/human?tab=cap&id=${r.id}&created=1`);
  return done(r, 'Capability saved.');
}

export async function saveFamilyAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  return done(await saveFamily(a.id, s(fd, 'id'), { name: fd.get('name'), summary: fd.get('summary'), why: fd.get('why'), ai: fd.get('ai'), human: fd.get('human'), color: fd.get('color') }), 'Family saved.');
}

export async function saveRoleMetaAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  return done(await saveRoleMeta(a.id, Number(s(fd, 'roleId')), { status: fd.get('status'), classification: fd.get('classification') }), 'Role saved.');
}

export async function saveRoleCapAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  return done(await saveRoleCap(a.id, Number(s(fd, 'roleId')), { capability: fd.get('capability'), importance: fd.get('importance'), explanation: fd.get('explanation'), evidence: fd.get('evidence') }), 'Mapping saved.');
}

export async function deleteRoleCapAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  return done(await deleteRoleCap(a.id, Number(s(fd, 'roleId')), s(fd, 'capability')), 'Mapping removed.');
}

export async function saveFutureAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  const input: Record<string, unknown> & { id?: string } = { id: s(fd, 'id') || undefined };
  for (const k of ['title', 'industry', 'theme', 'classification', 'horizon', 'confidence', 'status', 'sources', 'caps', ...FUTURE_FIELDS]) input[k] = fd.get(k);
  const r = await saveFuture(a.id, input);
  if (r.ok && !input.id) redirect(`/admin/human?tab=future&id=${r.id}&created=1`);
  return done(r, 'Future profession saved.');
}

export async function saveSourceAction(_: FormState, fd: FormData): Promise<FormState> {
  const a = await requireAdmin();
  const input: Record<string, unknown> & { id?: string } = { id: s(fd, 'id') || undefined };
  for (const k of ['title', 'publisher', 'published', 'geography', 'type', 'url', 'note', 'confidence', 'reviewed']) input[k] = fd.get(k);
  return done(await saveSource(a.id, input), 'Source saved.');
}

export async function reseedAction(_: FormState): Promise<FormState> {
  const a = await requireAdmin();
  return done(await reseed(a.id), 'Research data refreshed. Admin edits were kept.');
}
