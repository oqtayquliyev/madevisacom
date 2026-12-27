// First run. Sign-up asks nothing extra: new people land on the tables page, where a small popup asks
// "publish a project, or work as a professional?" plus one or two quick questions. Everything else is
// asked only when it is needed: product details when they put a table up, the professional profile
// (headline, country, experience) when they take their first seat.
import { getDb, nowIso } from './db.ts';
import { isRole } from './roles.ts';

export { MAIN_ROLES } from './roles.ts';

export const MAX_SKILLS = 8;

/** Where to send someone right after they authenticate. People who have not chosen yet see the tables page with the popup. */
export async function afterAuthPath(userId: string, next: string): Promise<string> {
  const db = await getDb();
  const u = await db.get<{ account_type: string; onboarded_at: string | null; skills: string }>('SELECT account_type, onboarded_at, skills FROM users WHERE id = ?', [userId]);
  const done = !u || u.account_type !== '' || u.onboarded_at !== null || u.skills !== '';
  if (done) {
    if (next !== '/' || !u) return next;
    // Professionals go straight to Find work, or to the primary profile fields while those are still empty.
    if (u.account_type === 'pro') {
      const { getProfile } = await import('./users.ts');
      const { proGaps } = await import('./pros.ts');
      const prof = await getProfile(userId);
      return prof && proGaps(prof).length ? '/pro/setup?welcome=1&next=%2Ftables' : '/tables';
    }
    if (u.account_type === 'client') return '/dashboard';
    return next;
  }
  // A specific destination (an invite link, a table, the submit form) wins: the choice is made there, in context.
  if (next !== '/' && !next.startsWith('/welcome')) return next;
  return '/tables?start=1';
}

/** Kept for older callers: saves roles and marks a professional. */
export async function completeOnboarding(userId: string, roles: unknown[], now = new Date()): Promise<void> {
  const skills = [...new Set(roles.filter(isRole))].slice(0, MAX_SKILLS);
  const db = await getDb();
  await db.run("UPDATE users SET skills = ?, onboarded_at = ?, account_type = CASE WHEN ? <> '' THEN 'pro' ELSE account_type END WHERE id = ?", [skills.join(','), nowIso(now), skills.join(','), userId]);
}
