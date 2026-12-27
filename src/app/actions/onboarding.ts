'use server';
import { redirect } from 'next/navigation';
import type { FormState } from './types.ts';
import { requireUser, safeNext } from '@/lib/session.ts';
import { completeOnboarding } from '@/lib/onboarding.ts';

/** Kept for old links and forms: clients go to the submit form, professionals to the tables page. */
export async function chooseAction(fd: FormData): Promise<void> {
  await requireUser('/tables');
  redirect(fd.get('as') === 'client' ? '/submit' : '/tables?start=1');
}

export async function welcomeAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser('/tables');
  const roles = fd.get('intent') === 'skip' ? [] : fd.getAll('roles');
  await completeOnboarding(user.id, roles);
  const next = safeNext(fd.get('next'));
  redirect(next === '/' ? '/tables' : next);
}
