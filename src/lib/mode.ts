// The "Professional or Client" switch (stored as contributor / creator for existing cookies), like a seller/buyer switch: it only changes what the app leads with
// (the header button, the dashboard, the profile). Everyone can do both at any time. Kept in a plain cookie.
// With no cookie yet, people who signed up as a client start in Client mode; everyone else starts as a Professional.
import { cookies } from 'next/headers';
import { cache } from 'react';

export type Mode = 'creator' | 'contributor';
export const MODE_COOKIE = 'wm_mode';

/** The side a person registered as: 'client' leads with Client, anything else with Professional. */
export const registeredSide = cache(async (): Promise<'client' | 'pro'> => {
  try {
    const { currentUser } = await import('./session.ts');
    const u = await currentUser();
    if (!u) return 'pro';
    const { getDb } = await import('./db.ts');
    const row = await (await getDb()).get<{ account_type: string }>('SELECT account_type FROM users WHERE id = ?', [u.id]);
    return row?.account_type === 'client' ? 'client' : 'pro';
  } catch {
    return 'pro';
  }
});

export async function getMode(): Promise<Mode> {
  try {
    const v = (await cookies()).get(MODE_COOKIE)?.value;
    if (v === 'contributor' || v === 'creator') return v;
  } catch {
    return 'contributor';
  }
  return (await registeredSide()) === 'client' ? 'creator' : 'contributor';
}
