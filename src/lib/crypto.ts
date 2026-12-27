import crypto from 'node:crypto';

/** URL-safe random identifier with `bytes` bytes of entropy (default 128 bits). */
export function randomId(bytes = 16): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function appSecret(): string {
  const secret = process.env.APP_SECRET;
  if (secret) {
    if (secret.length < 32) {
      throw new Error('APP_SECRET must be set to at least 32 characters');
    }
    return secret;
  }
  const g = globalThis as unknown as { __mvFallbackSecret?: string };
  if (!g.__mvFallbackSecret) {
    g.__mvFallbackSecret = crypto.randomBytes(32).toString('hex');
  }
  return g.__mvFallbackSecret;
}

/** Keyed hash for values we must correlate but never store raw (IP addresses, visitor cookies). */
export function keyedHash(value: string): string {
  return crypto.createHmac('sha256', appSecret()).update(value).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

// ---------- encryption at rest (payout details) ----------
// AES-256-GCM with a key derived from APP_SECRET. Stored as "enc1:<iv>.<tag>.<ciphertext>" (base64url).
// Rotating APP_SECRET makes old values unreadable, so keep it stable (see README).
function dataKey(): Buffer {
  const secret = process.env.APP_SECRET;
  if (!secret || secret.length < 32) throw new Error('APP_SECRET must be set to at least 32 characters');
  return Buffer.from(crypto.hkdfSync('sha256', secret, 'whoismoth-data-key', 'payout-details-v1', 32));
}

export function encryptSecret(plain: string): string {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', dataKey(), iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return `enc1:${iv.toString('base64url')}.${c.getAuthTag().toString('base64url')}.${ct.toString('base64url')}`;
}

/** Returns null when the value is not encrypted by us or fails authentication (tampered or wrong key). */
export function decryptSecret(stored: string | null | undefined): string | null {
  if (!stored || !stored.startsWith('enc1:')) return null;
  try {
    const [iv, tag, ct] = stored.slice(5).split('.');
    const d = crypto.createDecipheriv('aes-256-gcm', dataKey(), Buffer.from(iv, 'base64url'));
    d.setAuthTag(Buffer.from(tag, 'base64url'));
    return Buffer.concat([d.update(Buffer.from(ct, 'base64url')), d.final()]).toString('utf8');
  } catch {
    return null;
  }
}

/** Plain text from before encryption was added still reads; everything new is written encrypted. */
export function readSecret(stored: string | null | undefined): string | null {
  if (!stored) return null;
  return stored.startsWith('enc1:') ? decryptSecret(stored) : stored;
}
