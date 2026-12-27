// Proof that the person who put up a table owns the thing a Security tester will probe.
// Three ways to prove it: a DNS TXT record, a file under /.well-known/, or a <meta> tag on the home page.
// Fetching the creator's site is server-side request forgery territory, so every request is made over
// HTTPS to a public address that we resolve ourselves and then pin, with a size and time limit.
import dns from 'node:dns/promises';
import https from 'node:https';
import net from 'node:net';
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';

export const PROOF_PREFIX = 'whoismoth-verify=';
export const PROOF_FILE = '/.well-known/whoismoth-verify.txt';
export const PROOF_DNS_LABEL = '_whoismoth';
export const PROOF_META = 'whoismoth-verify';

// ---------- addresses we must never connect to ----------

export function isPrivateAddress(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return (
      a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  if (net.isIPv6(ip)) {
    const v = ip.toLowerCase();
    if (v === '::' || v === '::1') return true;
    const mapped = v.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    if (mapped) return isPrivateAddress(mapped[1]);
    return /^f[cd]/.test(v) || /^fe[89ab]/.test(v) || v.startsWith('ff');
  }
  return true;
}

/** The host a proof is for: lower case, no port, no leading www. null when the link is not a public hostname. */
export function proofHost(url: string): string | null {
  try {
    const h = new URL(url).hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, '');
    if (!h.includes('.') || net.isIP(h) || h.length > 253 || h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return null;
    return h;
  } catch {
    return null;
  }
}

// ---------- injectable network (tests replace it) ----------

export interface ProofNet {
  txt(name: string): Promise<string[]>;
  /** GET an https URL, return the body (capped) or null on any failure. */
  fetchText(url: string): Promise<string | null>;
}

const MAX_BYTES = 200_000;
const TIMEOUT_MS = 5000;

async function fetchPinned(url: string, hops = 2): Promise<string | null> {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' || (u.port && u.port !== '443') || net.isIP(u.hostname) || u.username || u.password) return null;
  let addrs: { address: string; family: number }[];
  try {
    addrs = await dns.lookup(u.hostname, { all: true });
  } catch {
    return null;
  }
  if (!addrs.length || addrs.some((a) => isPrivateAddress(a.address))) return null;
  const pick = addrs[0];
  return new Promise((resolve) => {
    const req = https.request(
      { host: u.hostname, servername: u.hostname, path: u.pathname + u.search, method: 'GET', timeout: TIMEOUT_MS, headers: { 'user-agent': 'whoismoth-verify/1.0', accept: 'text/html,text/plain' }, lookup: (_h, _o, cb) => (cb as (e: null, a: string, f: number) => void)(null, pick.address, pick.family) },
      (res) => {
        const loc = res.headers.location;
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && loc) {
          res.resume();
          if (hops <= 0) return resolve(null);
          let next: URL;
          try {
            next = new URL(loc, u);
          } catch {
            return resolve(null);
          }
          // Redirects may only stay on the same site (a www / apex hop is fine).
          const strip = (h: string) => h.replace(/^www\./, '');
          if (strip(next.hostname) !== strip(u.hostname)) return resolve(null);
          return resolve(fetchPinned(next.toString(), hops - 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return resolve(null);
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on('data', (c: Buffer) => {
          size += c.length;
          if (size > MAX_BYTES) {
            req.destroy();
            return resolve(null);
          }
          chunks.push(c);
        });
        res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        res.on('error', () => resolve(null));
      },
    );
    req.on('timeout', () => {
      req.destroy();
      resolve(null);
    });
    req.on('error', () => resolve(null));
    req.end();
  });
}

export const realNet: ProofNet = {
  async txt(name) {
    try {
      return (await dns.resolveTxt(name)).map((parts) => parts.join(''));
    } catch {
      return [];
    }
  },
  fetchText: (url) => fetchPinned(url),
};

// ---------- proofs ----------

export interface Proof {
  id: string;
  host: string;
  token: string;
  method: string | null;
  verified_at: string | null;
}

export async function getOrCreateProof(userId: string, host: string, now = new Date()): Promise<Proof> {
  const db = await getDb();
  const have = await db.get<Proof>('SELECT id, host, token, method, verified_at FROM domain_proofs WHERE user_id = ? AND host = ?', [userId, host]);
  if (have) return have;
  const token = randomId(20);
  await db.run('INSERT INTO domain_proofs (id, user_id, host, token, created_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (user_id, host) DO NOTHING', [randomId(), userId, host, token, nowIso(now)]);
  return (await db.get<Proof>('SELECT id, host, token, method, verified_at FROM domain_proofs WHERE user_id = ? AND host = ?', [userId, host]))!;
}

export function proofInstructions(p: Pick<Proof, 'host' | 'token'>): { dns: { name: string; value: string }; file: { url: string; body: string }; meta: string } {
  return {
    dns: { name: `${PROOF_DNS_LABEL}.${p.host}`, value: `${PROOF_PREFIX}${p.token}` },
    file: { url: `https://${p.host}${PROOF_FILE}`, body: `${PROOF_PREFIX}${p.token}` },
    meta: `<meta name="${PROOF_META}" content="${p.token}">`,
  };
}

export type VerifyOutcome = { ok: true; method: 'dns' | 'file' | 'meta' } | { ok: false; error: string };

export async function verifyProof(userId: string, host: string, net_: ProofNet = realNet, now = new Date()): Promise<VerifyOutcome> {
  const db = await getDb();
  const p = await db.get<Proof>('SELECT id, host, token, method, verified_at FROM domain_proofs WHERE user_id = ? AND host = ?', [userId, host]);
  if (!p) return { ok: false, error: 'Start the verification first.' };
  if (p.verified_at) return { ok: true, method: (p.method as 'dns') ?? 'dns' };
  const want = `${PROOF_PREFIX}${p.token}`;
  let method: 'dns' | 'file' | 'meta' | null = null;
  if ((await net_.txt(`${PROOF_DNS_LABEL}.${host}`)).some((t) => t.trim() === want)) method = 'dns';
  if (!method) {
    for (const h of [host, `www.${host}`]) {
      const body = await net_.fetchText(`https://${h}${PROOF_FILE}`);
      if (body && body.trim().slice(0, 200).includes(want)) {
        method = 'file';
        break;
      }
    }
  }
  if (!method) {
    for (const h of [host, `www.${host}`]) {
      const html = await net_.fetchText(`https://${h}/`);
      const m = html?.match(/<meta\s+[^>]*name=["']whoismoth-verify["'][^>]*>/i)?.[0];
      if (m && m.includes(p.token)) {
        method = 'meta';
        break;
      }
    }
  }
  await db.run('UPDATE domain_proofs SET last_checked_at = ? WHERE id = ?', [nowIso(now), p.id]);
  if (!method) return { ok: false, error: 'We could not find the proof yet. DNS changes can take a few minutes. Check the value and try again.' };
  await db.run('UPDATE domain_proofs SET method = ?, verified_at = ? WHERE id = ?', [method, nowIso(now), p.id]);
  return { ok: true, method };
}

export async function isHostVerified(userId: string, host: string | null): Promise<boolean> {
  if (!host) return false;
  const db = await getDb();
  return Boolean(await db.get('SELECT 1 AS x FROM domain_proofs WHERE user_id = ? AND host = ? AND verified_at IS NOT NULL', [userId, host]));
}
