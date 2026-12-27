'use server';
import { revalidatePath } from 'next/cache';
import type { FormState } from './types.ts';
import { requireUser } from '@/lib/session.ts';
import { getProfile, updateProfile } from '@/lib/users.ts';
import { changePassword } from '@/lib/auth.ts';
import { markAllRead } from '@/lib/notify.ts';
import { cleanSpecializations } from '@/lib/pros.ts';
import { ROLES, lensFor, type RoleKey } from '@/lib/roles.ts';
import { getDb } from '@/lib/db.ts';
import { validSkills } from '@/lib/human/store.ts';
import { MAX_PROFILE_SKILLS } from '@/lib/human/skills.ts';

export async function profileAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/settings');
  // Settings is split into several small forms. A field a form does not carry keeps its saved value.
  const cur = await getProfile(user.id);
  if (!cur) return { error: 'Sign in again.' };
  const pick = (k: string, fallback: unknown) => (fd.has(k) ? fd.get(k) : fallback);
  const flag = (k: string, fallback: boolean) => (fd.has(`_${k}`) ? fd.get(k) === 'on' : fallback);
  // Roles are picked as titles (Role Market or typed); each maps to the core role it works as for matching.
  const specsRaw = fd.get('specializations');
  const specs = typeof specsRaw === 'string' ? cleanSpecializations(specsRaw) : null;
  if (typeof specsRaw === 'string' && specs === null) return { error: 'Roles are up to 70 characters each, without links.' };
  const skills = specs ? [...new Set(specs.map((t) => (Object.keys(ROLES) as RoleKey[]).find((k) => ROLES[k].name.toLowerCase() === t.toLowerCase()) ?? lensFor(t)))] : fd.has('skills') ? fd.getAll('skills') : cur.skills;
  const r = await updateProfile(user.id, {
    name: pick('name', cur.name),
    handle: pick('handle', cur.handle),
    bio: pick('bio', cur.bio),
    skills,
    portfolioUrl: pick('portfolioUrl', cur.portfolio_url ?? ''),
    payoutMethod: pick('payoutMethod', cur.payout_method ?? ''),
    payoutDetails: pick('payoutDetails', cur.payout_details ?? ''),
    notifyEmail: flag('notifyEmail', Boolean(cur.notify_email)),
    legalName: pick('legalName', cur.legal_name ?? ''),
    country: pick('country', cur.country ?? ''),
    matchAlerts: flag('matchAlerts', Boolean(cur.match_alerts)),
  });
  if (!r.ok) return { error: r.error };
  const db = await getDb();
  if (specs) await db.run('UPDATE users SET specializations = ? WHERE id = ?', [specs.join('\n'), user.id]);
  if (fd.has('_humanSkills')) await db.run('UPDATE users SET human_skills = ? WHERE id = ?', [(await validSkills(fd.get('humanSkills') ?? '', MAX_PROFILE_SKILLS)).join('\n'), user.id]);
  if (fd.has('company')) await db.run('UPDATE users SET company = ? WHERE id = ?', [String(fd.get('company') ?? '').replace(/\s+/g, ' ').trim().slice(0, 80), user.id]);
  if (fd.has('headline')) {
    const h = String(fd.get('headline') ?? '').replace(/\s+/g, ' ').trim();
    if (/https?:|www\./i.test(h)) return { error: 'The title cannot contain links.' };
    await db.run('UPDATE users SET headline = ? WHERE id = ?', [h.slice(0, 90), user.id]);
  }
  revalidatePath('/', 'layout');
  return { ok: 'Saved.' };
}

export async function passwordAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/settings');
  const r = await changePassword(user.id, fd.get('current'), fd.get('next'));
  return r.ok ? { ok: 'Password updated.' } : { error: r.error };
}

export async function markReadAction(): Promise<void> {
  const user = await requireUser('/inbox');
  await markAllRead(user.id);
  revalidatePath('/', 'layout');
}

export async function setModeAction(fd: FormData): Promise<void> {
  const { cookies } = await import('next/headers');
  const { redirect } = await import('next/navigation');
  const { safeNext } = await import('@/lib/session.ts');
  const mode = fd.get('mode') === 'contributor' ? 'contributor' : 'creator';
  (await cookies()).set('wm_mode', mode, { path: '/', maxAge: 31_536_000, sameSite: 'lax', httpOnly: true, secure: process.env.NODE_ENV === 'production' });
  const back = safeNext(fd.get('back'));
  // Land somewhere that matches the mode when switching from the dashboard.
  redirect(back.startsWith('/dashboard') ? (mode === 'contributor' ? '/dashboard?tab=seats' : '/dashboard') : back);
}
