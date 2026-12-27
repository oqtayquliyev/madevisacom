// Time-based one-time passwords (RFC 6238, SHA-1, 6 digits, 30 s) for admin 2FA. No dependencies.
import crypto from 'node:crypto';
import { getDb, nowIso } from './db.ts';
import { decryptSecret, encryptSecret } from './crypto.ts';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of buf) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += ALPHABET[(value << (5 - bits)) & 31];
  return out;
}

export function fromBase32(s: string): Buffer {
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of s.replace(/=+$/, '').toUpperCase()) {
    const i = ALPHABET.indexOf(ch);
    if (i < 0) continue;
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
}

export function totpAt(secretB32: string, atMs: number): string {
  const counter = Math.floor(atMs / 1000 / 30);
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const h = crypto.createHmac('sha1', fromBase32(secretB32)).update(msg).digest();
  const off = h[h.length - 1] & 15;
  const code = ((h[off] & 0x7f) << 24) | (h[off + 1] << 16) | (h[off + 2] << 8) | h[off + 3];
  return String(code % 1_000_000).padStart(6, '0');
}

/** Accepts the current code and one step either side (clock drift). */
export function checkTotp(secretB32: string, code: unknown, atMs = Date.now()): boolean {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code.trim())) return false;
  const c = code.trim();
  return [-1, 0, 1].some((d) => {
    const expect = totpAt(secretB32, atMs + d * 30_000);
    return crypto.timingSafeEqual(Buffer.from(expect), Buffer.from(c));
  });
}

export function newSecret(): string {
  return base32(crypto.randomBytes(20));
}

export function otpauthUrl(email: string, secret: string): string {
  return `otpauth://totp/WhoIsMoth:${encodeURIComponent(email)}?secret=${secret}&issuer=WhoIsMoth&digits=6&period=30`;
}

/** Saves a pending secret (not active until confirmed with a valid code). */
export async function beginTotp(userId: string): Promise<string> {
  const secret = newSecret();
  const db = await getDb();
  await db.run('UPDATE users SET totp_secret = ?, totp_enabled_at = NULL WHERE id = ?', [encryptSecret(secret), userId]);
  return secret;
}

export async function confirmTotp(userId: string, code: unknown, now = new Date()): Promise<boolean> {
  const db = await getDb();
  const u = await db.get<{ totp_secret: string | null }>('SELECT totp_secret FROM users WHERE id = ?', [userId]);
  const secret = decryptSecret(u?.totp_secret);
  if (!secret || !checkTotp(secret, code, now.getTime())) return false;
  await db.run('UPDATE users SET totp_enabled_at = ? WHERE id = ?', [nowIso(now), userId]);
  return true;
}

export async function hasTotp(userId: string): Promise<boolean> {
  const db = await getDb();
  return Boolean((await db.get<{ totp_enabled_at: string | null }>('SELECT totp_enabled_at FROM users WHERE id = ?', [userId]))?.totp_enabled_at);
}

/** For sensitive admin actions: 2FA must be on, and the code must be right. */
export async function requireTotp(userId: string, code: unknown, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const db = await getDb();
  const u = await db.get<{ totp_secret: string | null; totp_enabled_at: string | null }>('SELECT totp_secret, totp_enabled_at FROM users WHERE id = ?', [userId]);
  if (!u?.totp_enabled_at) return { ok: false, error: 'Turn on two-factor authentication in Settings before handling payouts.' };
  const secret = decryptSecret(u.totp_secret);
  if (!secret || !checkTotp(secret, code, now.getTime())) return { ok: false, error: 'That authenticator code is not right.' };
  return { ok: true };
}
