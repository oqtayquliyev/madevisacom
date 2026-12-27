// Server-only: does public/people have a photo for this person? Keeps the page
// from requesting files that do not exist. Uses a build-time list of the files
// (scripts/photo-manifest.mjs) because Cloudflare Workers have no file system.
import manifest from './photo-manifest.json';
import { photoFor } from '../components/Portrait.tsx';

const FILES = new Set<string>(manifest as string[]);

export function hasPhoto(name: string): boolean {
  return FILES.has(photoFor(name));
}

/** Optional real screenshot for a landing-page product: public/products/<id>.jpg */
export function productPhoto(id: string): string | undefined {
  const rel = `/products/${id}.jpg`;
  return FILES.has(rel) ? rel : undefined;
}
