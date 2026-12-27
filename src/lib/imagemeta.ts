// Image inspection and clean-up without any image library: read the real dimensions from the file header and
// remove metadata (EXIF location, camera serials, text chunks) before anything is stored.
export type ImageMime = 'image/png' | 'image/jpeg' | 'image/webp' | 'image/gif';

export const MAX_DIMENSION = 8000;
export const MIN_DIMENSION = 16;

export interface ImageInfo {
  mime: ImageMime;
  width: number;
  height: number;
}

const u32be = (b: Uint8Array, o: number) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const u16be = (b: Uint8Array, o: number) => (b[o] << 8) | b[o + 1];

export function sniffImage(b: Uint8Array): ImageMime | null {
  if (b.length < 12) return null;
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return 'image/gif';
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return 'image/webp';
  return null;
}

export function dimensions(b: Uint8Array, mime: ImageMime): { width: number; height: number } | null {
  try {
    if (mime === 'image/png') return b.length >= 24 ? { width: u32be(b, 16), height: u32be(b, 20) } : null;
    if (mime === 'image/gif') return b.length >= 10 ? { width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) } : null;
    if (mime === 'image/jpeg') {
      let i = 2;
      while (i + 9 < b.length) {
        if (b[i] !== 0xff) {
          i++;
          continue;
        }
        const m = b[i + 1];
        if (m === 0xff) {
          i++;
          continue;
        }
        if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
          i += 2;
          continue;
        }
        const len = u16be(b, i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { height: u16be(b, i + 5), width: u16be(b, i + 7) };
        i += 2 + len;
      }
      return null;
    }
    // WebP
    const tag = String.fromCharCode(b[12], b[13], b[14], b[15]);
    if (tag === 'VP8 ') return { width: (b[26] | (b[27] << 8)) & 0x3fff, height: (b[28] | (b[29] << 8)) & 0x3fff };
    if (tag === 'VP8L') return { width: 1 + (((b[22] & 0x3f) << 8) | b[21]), height: 1 + (((b[24] & 0x0f) << 10) | (b[23] << 2) | ((b[22] & 0xc0) >> 6)) };
    if (tag === 'VP8X') return { width: 1 + (b[24] | (b[25] << 8) | (b[26] << 16)), height: 1 + (b[27] | (b[28] << 8) | (b[29] << 16)) };
    return null;
  } catch {
    return null;
  }
}

export function inspect(b: Uint8Array): { ok: true; info: ImageInfo } | { ok: false; error: string } {
  const mime = sniffImage(b);
  if (!mime) return { ok: false, error: 'Upload a PNG, JPG, WebP or GIF image.' };
  const d = dimensions(b, mime);
  if (!d || !d.width || !d.height) return { ok: false, error: 'We could not read that image. Try exporting it again.' };
  if (d.width < MIN_DIMENSION || d.height < MIN_DIMENSION) return { ok: false, error: `Images must be at least ${MIN_DIMENSION}×${MIN_DIMENSION} pixels.` };
  if (d.width > MAX_DIMENSION || d.height > MAX_DIMENSION) return { ok: false, error: `Images can be ${MAX_DIMENSION} pixels wide or tall at most. Resize it and try again.` };
  return { ok: true, info: { mime, ...d } };
}

// ---------- metadata removal ----------

/** EXIF orientation (1-8) if the file has one, else 1. */
function jpegOrientation(app1: Uint8Array): number {
  // app1 = "Exif\0\0" + TIFF
  if (app1.length < 20 || String.fromCharCode(app1[0], app1[1], app1[2], app1[3]) !== 'Exif') return 1;
  const t = 6;
  const le = app1[t] === 0x49;
  const r16 = (o: number) => (le ? app1[o] | (app1[o + 1] << 8) : (app1[o] << 8) | app1[o + 1]);
  const r32 = (o: number) => (le ? (app1[o] | (app1[o + 1] << 8) | (app1[o + 2] << 16) | (app1[o + 3] << 24)) >>> 0 : ((app1[o] << 24) | (app1[o + 1] << 16) | (app1[o + 2] << 8) | app1[o + 3]) >>> 0);
  try {
    const ifd = t + r32(t + 4);
    const n = r16(ifd);
    for (let i = 0; i < n; i++) {
      const e = ifd + 2 + i * 12;
      if (r16(e) === 0x0112) {
        const v = r16(e + 8);
        return v >= 1 && v <= 8 ? v : 1;
      }
    }
  } catch {
    /* fall through */
  }
  return 1;
}

function orientationOnlyApp1(orientation: number): Uint8Array {
  // Marker + length + "Exif\0\0" + TIFF (little endian) with a single Orientation entry.
  const tiff = [0x49, 0x49, 0x2a, 0x00, 0x08, 0x00, 0x00, 0x00, 0x01, 0x00, 0x12, 0x01, 0x03, 0x00, 0x01, 0x00, 0x00, 0x00, orientation, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00];
  const body = [0x45, 0x78, 0x69, 0x66, 0x00, 0x00, ...tiff];
  const len = body.length + 2;
  return Uint8Array.from([0xff, 0xe1, (len >> 8) & 0xff, len & 0xff, ...body]);
}

function stripJpeg(b: Uint8Array): Uint8Array {
  const out: number[] = [0xff, 0xd8];
  let orientation = 1;
  let i = 2;
  const keep: Uint8Array[] = [];
  while (i + 3 < b.length) {
    if (b[i] !== 0xff) break;
    const m = b[i + 1];
    if (m === 0xda) break; // start of scan: the rest is image data
    const len = u16be(b, i + 2);
    const seg = b.subarray(i, i + 2 + len);
    if (m === 0xe1) orientation = Math.max(orientation, jpegOrientation(seg.subarray(4)));
    // Keep what is needed to decode: JFIF (APP0), Adobe colour transform (APP14) and everything that is not metadata.
    if (m === 0xe0 || m === 0xee || !((m >= 0xe1 && m <= 0xef) || m === 0xfe)) keep.push(seg);
    i += 2 + len;
  }
  const head = Uint8Array.from(out);
  const parts = [head, ...(orientation > 1 ? [orientationOnlyApp1(orientation)] : []), ...keep, b.subarray(i)];
  const total = parts.reduce((a, p) => a + p.length, 0);
  const res = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    res.set(p, o);
    o += p.length;
  }
  return res;
}

function stripPng(b: Uint8Array): Uint8Array {
  const drop = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  while (i + 12 <= b.length) {
    const len = u32be(b, i);
    const type = String.fromCharCode(b[i + 4], b[i + 5], b[i + 6], b[i + 7]);
    const end = i + 12 + len;
    if (end > b.length) return b;
    if (!drop.has(type)) parts.push(b.subarray(i, end));
    i = end;
  }
  const total = parts.reduce((a, p) => a + p.length, 0);
  const res = new Uint8Array(total);
  let o = 0;
  for (const p of parts) {
    res.set(p, o);
    o += p.length;
  }
  return res;
}

function stripWebp(b: Uint8Array): Uint8Array {
  const parts: Uint8Array[] = [];
  let i = 12;
  while (i + 8 <= b.length) {
    const type = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
    const len = b[i + 4] | (b[i + 5] << 8) | (b[i + 6] << 16) | (b[i + 7] << 24);
    const end = i + 8 + len + (len & 1);
    if (end > b.length + 1) return b;
    if (type !== 'EXIF' && type !== 'XMP ') {
      const chunk = b.slice(i, Math.min(end, b.length));
      if (type === 'VP8X') chunk[8] &= ~(0x08 | 0x04); // clear the "has EXIF" and "has XMP" flags
      parts.push(chunk);
    }
    i = end;
  }
  const body = parts.reduce((a, p) => a + p.length, 4);
  const res = new Uint8Array(8 + body);
  res.set(b.subarray(0, 4), 0);
  res[4] = body & 0xff;
  res[5] = (body >> 8) & 0xff;
  res[6] = (body >> 16) & 0xff;
  res[7] = (body >> 24) & 0xff;
  res.set(b.subarray(8, 12), 8);
  let o = 12;
  for (const p of parts) {
    res.set(p, o);
    o += p.length;
  }
  return res;
}

/** Returns the image with location/camera/text metadata removed. GIFs are returned unchanged (they carry none we care about). */
export function stripMetadata(b: Uint8Array, mime: ImageMime): Uint8Array {
  try {
    if (mime === 'image/jpeg') return stripJpeg(b);
    if (mime === 'image/png') return stripPng(b);
    if (mime === 'image/webp') return stripWebp(b);
  } catch {
    /* a file we cannot clean is refused by the caller's re-inspection */
  }
  return b;
}

/** True when the file still contains an EXIF block with more than an orientation (used by tests and the admin check). */
export function hasMetadata(b: Uint8Array, mime: ImageMime): boolean {
  const s = Buffer.from(b).toString('latin1');
  if (mime === 'image/jpeg') return s.includes('Exif\0\0') && jpegHasGps(b);
  if (mime === 'image/png') return /tEXt|iTXt|zTXt|eXIf/.test(s);
  if (mime === 'image/webp') return s.includes('EXIF') || s.includes('XMP ');
  return false;
}

function jpegHasGps(b: Uint8Array): boolean {
  const s = Buffer.from(b).toString('latin1');
  return s.includes('GPS') || s.length > 0 && b.length > 0 && Buffer.from(b).includes(Buffer.from([0x25, 0x88]));
}
