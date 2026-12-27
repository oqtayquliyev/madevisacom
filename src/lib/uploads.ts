// Screenshot uploads for a table. Images only, 5 MB at most, checked by file signature
// (never by file name), rate limited per person, and unattached files are purged after a day.
import { getDb, nowIso } from './db.ts';
import { randomId } from './crypto.ts';
import { hitRateLimit } from './ratelimit.ts';
import { env } from './env.ts';
import type { AppEnv } from './env.ts';
import { inspect, sniffImage, stripMetadata, type ImageMime } from './imagemeta.ts';
import { trustFor } from './trust.ts';
import { canViewProduct, type ProductRow } from './tables.ts';
import { canSeeThread } from './workflow.ts';

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_UNATTACHED = 5;

export type { ImageMime };
export { sniffImage };

let storageFetch: typeof fetch = fetch;
/** Tests replace the network used for object storage. */
export function setStorageFetch(f: typeof fetch | null): void {
  storageFetch = f ?? fetch;
}

function objectUrl(e: AppEnv, id: string): string {
  return `${e.storage!.url}/storage/v1/object/${e.storage!.bucket}/${id}`;
}


/**
 * Puts a file into Supabase Storage. If the bucket does not exist yet it is created (private) and the upload is
 * retried. Returns false when storage still refuses, after logging Supabase's answer so the cause is visible in
 * the server logs; the caller then keeps the file in the database instead, so the person's upload still works.
 */
let bucketReady: Promise<boolean> | null = null;
async function ensureBucket(e: AppEnv): Promise<boolean> {
  if (!bucketReady) {
    bucketReady = (async () => {
      try {
        const res = await storageFetch(`${e.storage!.url}/storage/v1/bucket`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${e.storage!.serviceKey}`, apikey: e.storage!.serviceKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: e.storage!.bucket, name: e.storage!.bucket, public: false, file_size_limit: MAX_UPLOAD_BYTES }),
        });
        const body = res.ok ? '' : await res.text().catch(() => '');
        // "already exists" counts as ready.
        const ok = res.ok || /already exists|Duplicate/i.test(body);
        if (!ok) console.error(`[uploads] could not create storage bucket "${e.storage!.bucket}": ${res.status} ${body.slice(0, 200)}`);
        else console.warn(`[uploads] storage bucket "${e.storage!.bucket}" is ready`);
        return ok;
      } catch (err) {
        console.error('[uploads] could not reach storage to create the bucket:', err instanceof Error ? err.message : err);
        return false;
      }
    })();
    bucketReady.then((ok) => {
      if (!ok) bucketReady = null; // try again on a later upload
    });
  }
  return bucketReady;
}

async function putObject(e: AppEnv, id: string, mime: string, bytes: Buffer): Promise<boolean> {
  const body = new Uint8Array(bytes) as unknown as BodyInit;
  const send = () =>
    storageFetch(objectUrl(e, id), {
      method: 'POST',
      headers: { Authorization: `Bearer ${e.storage!.serviceKey}`, apikey: e.storage!.serviceKey, 'Content-Type': mime, 'x-upsert': 'true' },
      body,
    });
  try {
    let res = await send();
    if (!res.ok) {
      let text = await res.text().catch(() => '');
      if (/bucket not found|not_found|Bucket not found/i.test(text) || res.status === 404) {
        if (await ensureBucket(e)) {
          res = await send();
          text = res.ok ? '' : await res.text().catch(() => '');
        }
      }
      if (!res.ok) {
        console.error(`[uploads] storage refused the upload: ${res.status} ${text.slice(0, 200)} (bucket "${e.storage!.bucket}", url ${e.storage!.url})`);
        return false;
      }
    }
    return true;
  } catch (err) {
    console.error('[uploads] could not reach storage:', err instanceof Error ? err.message : err);
    return false;
  }
}

export type UploadPurpose = 'table' | 'evidence' | 'message' | 'logo' | 'proposal' | 'chat' | 'avatar' | 'portfolio';

export async function saveUpload(ownerId: string, bytes: Uint8Array, now = new Date(), purpose: UploadPurpose = 'table'): Promise<{ ok: true; id: string } | { ok: false; error: string; status: number }> {
  if (!bytes.length) return { ok: false, error: 'That file is empty.', status: 400 };
  if (bytes.length > MAX_UPLOAD_BYTES) return { ok: false, error: 'Screenshots can be 5 MB at most.', status: 413 };
  // Applications may also carry a PDF (CV, case study). It is stored as is and always served as a download.
  const isPdf = purpose === 'proposal' && bytes.length > 5 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d;
  if (isPdf) return savePdf(ownerId, bytes, now, purpose);
  const seen = inspect(bytes);
  if (!seen.ok) return { ok: false, error: purpose === 'proposal' && seen.error.startsWith('Upload a') ? 'Attach a PNG, JPG, WebP, GIF or PDF file.' : seen.error, status: seen.error.startsWith('Upload a') ? 415 : 422 };
  const mime = seen.info.mime;
  const trust = await trustFor(ownerId, now);
  if (!(await hitRateLimit(`upload:${ownerId}`, trust.limits.uploadsPerDay, 86_400, now.getTime())).allowed) {
    return { ok: false, error: `You have reached today’s upload limit (${trust.limits.uploadsPerDay}) for the ${trust.label} level. It resets in 24 hours.`, status: 429 };
  }
  const db = await getDb();
  const pending = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM uploads WHERE owner_id = ? AND attached = 0', [ownerId]);
  if (Number(pending?.n ?? 0) >= MAX_UNATTACHED) return { ok: false, error: 'Finish or publish your earlier table first: you have screenshots waiting.', status: 429 };
  // Location, camera serials and text chunks never reach storage.
  const clean = stripMetadata(bytes, mime);
  const check = inspect(clean);
  if (!check.ok) return { ok: false, error: check.error, status: 422 };
  const id = randomId(18);
  const e = env();
  let path: string | null = null;
  let b64 = Buffer.from(clean).toString('base64');
  // Object storage when it works; otherwise the image (at most 5 MB) is kept in the database, so the upload succeeds.
  if (e.storage && (await putObject(e, id, mime, Buffer.from(clean)))) {
    path = id;
    b64 = '';
  }
  await db.run('INSERT INTO uploads (id, owner_id, mime, size_bytes, data_b64, attached, created_at, storage_path, width, height, purpose) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)', [
    id,
    ownerId,
    mime,
    clean.length,
    b64,
    nowIso(now),
    path,
    check.info.width,
    check.info.height,
    purpose,
  ]);
  return { ok: true, id };
}

async function savePdf(ownerId: string, bytes: Uint8Array, now: Date, purpose: UploadPurpose): Promise<{ ok: true; id: string } | { ok: false; error: string; status: number }> {
  const trust = await trustFor(ownerId, now);
  if (!(await hitRateLimit(`upload:${ownerId}`, trust.limits.uploadsPerDay, 86_400, now.getTime())).allowed) {
    return { ok: false, error: `You have reached today’s upload limit (${trust.limits.uploadsPerDay}) for the ${trust.label} level. It resets in 24 hours.`, status: 429 };
  }
  const db = await getDb();
  const pending = await db.get<{ n: number }>('SELECT COUNT(*) AS n FROM uploads WHERE owner_id = ? AND attached = 0', [ownerId]);
  if (Number(pending?.n ?? 0) >= MAX_UNATTACHED) return { ok: false, error: 'You have several files waiting already. Send your application first.', status: 429 };
  const id = randomId(18);
  const e = env();
  let path: string | null = null;
  let b64 = Buffer.from(bytes).toString('base64');
  if (e.storage && (await putObject(e, id, 'application/pdf', Buffer.from(bytes)))) {
    path = id;
    b64 = '';
  }
  await db.run('INSERT INTO uploads (id, owner_id, mime, size_bytes, data_b64, attached, created_at, storage_path, width, height, purpose) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)', [
    id,
    ownerId,
    'application/pdf',
    bytes.length,
    b64,
    nowIso(now),
    path,
    0,
    0,
    purpose,
  ]);
  return { ok: true, id };
}

export async function readUpload(id: string): Promise<{ mime: ImageMime; bytes: Buffer; ownerId: string } | null> {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,40}$/.test(id)) return null;
  const db = await getDb();
  const r = await db.get<{ mime: ImageMime; data_b64: string; owner_id: string; storage_path: string | null }>('SELECT mime, data_b64, owner_id, storage_path FROM uploads WHERE id = ?', [id]);
  if (!r) return null;
  if (r.storage_path) {
    const e = env();
    if (!e.storage) return null;
    try {
      // The service key stays on the server: the browser only ever sees /api/uploads/<id>, after our permission check.
      const res = await storageFetch(objectUrl(e, r.storage_path), { headers: { Authorization: `Bearer ${e.storage.serviceKey}`, apikey: e.storage.serviceKey } });
      if (!res.ok) return null;
      return { mime: r.mime, bytes: Buffer.from(await res.arrayBuffer()), ownerId: r.owner_id };
    } catch {
      return null;
    }
  }
  return { mime: r.mime, bytes: Buffer.from(r.data_b64, 'base64'), ownerId: r.owner_id };
}

/** Who may open an upload: the table's audience for table images; the seat's two parties and admins for evidence; the thread for attachments; the uploader for anything unattached. */
export async function mayOpenUpload(id: string, user: { id: string } | null, admin: boolean): Promise<{ allowed: boolean; isPublic: boolean }> {
  const db = await getDb();
  const up = await db.get<{ owner_id: string }>('SELECT owner_id FROM uploads WHERE id = ?', [id]);
  if (!up) return { allowed: false, isPublic: false };
  if (user && (user.id === up.owner_id || admin)) return { allowed: true, isPublic: false };
  const product = await db.get<ProductRow>('SELECT * FROM products WHERE image_id = ? OR logo_id = ?', [id, id]);
  if (product) {
    if (product.status === 'hidden') return { allowed: false, isPublic: false };
    return { allowed: await canViewProduct(product, user, admin), isPublic: product.visibility === 'public' };
  }
  // Portfolio images on a profile are public.
  if (await db.get("SELECT 1 AS x FROM uploads WHERE id = ? AND purpose = 'portfolio' AND attached = 1", [id])) return { allowed: true, isPublic: true };
  // Profile photos are public, like the illustrated portraits they replace.
  if (await db.get('SELECT 1 AS x FROM users WHERE avatar_id = ? AND deleted_at IS NULL', [id])) return { allowed: true, isPublic: true };
  if (!user) return { allowed: false, isPublic: false };
  const chat = await db.get<{ product_id: string }>('SELECT product_id FROM table_messages WHERE attachment_id = ?', [id]);
  if (chat) {
    const { isMember } = await import('./workspace.ts');
    return { allowed: await isMember(chat.product_id, user.id, admin), isPublic: false };
  }
  const proposal = await db.get<{ owner_id: string }>('SELECT p.owner_id AS owner_id FROM seat_requests r JOIN products p ON p.id = r.product_id WHERE r.upload_id = ?', [id]);
  if (proposal) return { allowed: proposal.owner_id === user.id, isPublic: false };
  const take = await db.get<{ seat_id: string }>('SELECT seat_id FROM takes WHERE evidence_image_id = ?', [id]);
  const seatId = take?.seat_id ?? (await db.get<{ seat_id: string }>('SELECT seat_id FROM messages WHERE attachment_id = ?', [id]))?.seat_id;
  if (seatId) return { allowed: await canSeeThread(seatId, user.id, admin), isPublic: false };
  return { allowed: false, isPublic: false };
}

export async function purgeStaleUploads(now = new Date()): Promise<number> {
  const db = await getDb();
  return db.run('DELETE FROM uploads WHERE attached = 0 AND created_at < ?', [nowIso(new Date(now.getTime() - 86_400_000))]);
}
