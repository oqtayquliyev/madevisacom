// Sign-up and account abuse controls. Everything here is a speed bump or a flag for a human,
// never a silent ban: honest newcomers share networks, use new mail providers and travel.
import { getDb, nowIso, type Db } from './db.ts';
import { randomId, keyedHash } from './crypto.ts';
import type { AppEnv } from './env.ts';

// ---------- Cloudflare Turnstile ----------

export type TurnstileResult = { ok: true; skipped: boolean } | { ok: false; error: string };

/** Verifies the token the widget put in the form. With no keys configured the check is skipped (local development). */
export async function verifyTurnstile(token: unknown, ip: string | null, e: AppEnv, fetchImpl: typeof fetch = fetch): Promise<TurnstileResult> {
  if (!e.turnstile) return { ok: true, skipped: true };
  if (typeof token !== 'string' || token.length < 10 || token.length > 4096) return { ok: false, error: 'Please complete the human check and try again.' };
  try {
    const body = new URLSearchParams({ secret: e.turnstile.secretKey, response: token });
    if (ip) body.set('remoteip', ip);
    const res = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body, signal: AbortSignal.timeout(5000) });
    const json = (await res.json()) as { success?: boolean };
    return json.success ? { ok: true, skipped: false } : { ok: false, error: 'The human check failed. Please try again.' };
  } catch {
    // If Cloudflare is unreachable we do not lock everyone out; the rate limits still apply.
    return { ok: true, skipped: true };
  }
}

// ---------- disposable addresses ----------

const DISPOSABLE = new Set([
  'mailinator.com', 'guerrillamail.com', 'guerrillamail.net', 'guerrillamail.org', 'sharklasers.com', 'grr.la', '10minutemail.com', '10minutemail.net',
  'tempmail.com', 'temp-mail.org', 'temp-mail.io', 'tempmailo.com', 'throwawaymail.com', 'yopmail.com', 'yopmail.net', 'trashmail.com', 'trashmail.net',
  'getnada.com', 'nada.email', 'dispostable.com', 'maildrop.cc', 'mailnesia.com', 'mintemail.com', 'mohmal.com', 'moakt.com', 'fakeinbox.com',
  'emailondeck.com', 'burnermail.io', 'spamgourmet.com', 'tempinbox.com', 'mytemp.email', 'discard.email', 'e4ward.com', 'jetable.org', 'mailcatch.com',
  'inboxkitten.com', 'tmail.ws', 'tmpmail.net', 'tmpmail.org', 'emailfake.com', 'fakemail.net', 'owlymail.com', 'spambox.us', 'trbvm.com', 'dropmail.me',
  'harakirimail.com', 'mailtemp.info', 'luxusmail.org', '1secmail.com', '1secmail.net', 'wegwerfmail.de', 'cock.li',
]);

export function isDisposableEmail(email: string): boolean {
  const domain = email.toLowerCase().split('@')[1] ?? '';
  return DISPOSABLE.has(domain) || [...DISPOSABLE].some((d) => domain.endsWith(`.${d}`));
}

// ---------- per-network signal ----------

/** Coarse network id (IPv4 /24, IPv6 /48) so one office or one script farm is one key. Keyed hash, never the address. */
export function networkId(ip: string): string {
  if (ip.includes(':')) return keyedHash(ip.split(':').slice(0, 3).join(':')).slice(0, 24);
  return keyedHash(ip.split('.').slice(0, 3).join('.')).slice(0, 24);
}

/** Notes the signals of a new account: a disposable address, and other accounts created from the same network + browser. */
export async function recordSignupSignals(userId: string, email: string, signupKey: string | null, now = new Date()): Promise<{ disposable: boolean; sameKey: number }> {
  const db = await getDb();
  const disposable = isDisposableEmail(email);
  if (disposable) await db.run("UPDATE users SET email_flag = 'disposable' WHERE id = ?", [userId]);
  let same = 0;
  if (signupKey) {
    await db.run('UPDATE users SET signup_key = ? WHERE id = ?', [signupKey, userId]);
    const others = await db.all<{ id: string }>('SELECT id FROM users WHERE signup_key = ? AND id <> ? ORDER BY created_at DESC LIMIT 20', [signupKey, userId]);
    same = others.length;
    // Many accounts from one network is common (a school, an office). It is only a signal for an admin.
    if (others.length >= 2) {
      for (const o of others) {
        const [a, b] = o.id < userId ? [o.id, userId] : [userId, o.id];
        await db.run("INSERT INTO account_links (id, user_a, user_b, kind, created_at) VALUES (?, ?, ?, 'signup', ?) ON CONFLICT (user_a, user_b, kind) DO NOTHING", [randomId(), a, b, nowIso(now)]);
      }
    }
  }
  return { disposable, sameKey: same };
}

// ---------- linked accounts ----------

export function normalizePayout(details: string): string {
  return details.toLowerCase().replace(/[^a-z0-9@._+-]/g, '');
}

export function payoutFingerprint(details: string): string | null {
  const n = normalizePayout(details);
  return n.length >= 4 ? keyedHash(`payout:${n}`) : null;
}

/** Two accounts that pay out to the same place are the same person for the purposes of self-dealing. */
export async function areLinked(a: string, b: string, tx?: Db): Promise<boolean> {
  if (a === b) return true;
  const db = tx ?? (await getDb());
  const x = await db.get<{ payout_hash: string | null }>('SELECT payout_hash FROM users WHERE id = ?', [a]);
  const y = await db.get<{ payout_hash: string | null }>('SELECT payout_hash FROM users WHERE id = ?', [b]);
  return Boolean(x?.payout_hash && x.payout_hash === y?.payout_hash);
}
