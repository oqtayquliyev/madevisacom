// Optional: shows WhoIsMoth accounts in Supabase → Authentication → Users.
// It is a read-only mirror. Login and sessions are still handled by this app.
// Off unless SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are both set. Never throws.

export function mirrorConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
}

export async function mirrorUser(u: { id: string; email: string; name: string; verified: boolean }): Promise<'created' | 'exists' | 'skipped' | 'failed'> {
  if (!mirrorConfigured()) return 'skipped';
  const base = process.env.SUPABASE_URL!.trim().replace(/\/+$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!.trim();
  try {
    const res = await fetch(`${base}/auth/v1/admin/users`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: u.email, email_confirm: u.verified, user_metadata: { name: u.name, whoismoth_id: u.id } }),
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) return 'created';
    if (res.status === 422 || res.status === 409) return 'exists';
    return 'failed';
  } catch {
    return 'failed';
  }
}
