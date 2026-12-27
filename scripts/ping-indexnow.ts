// Push fresh sitemap URLs to IndexNow (Bing, Yandex, Seznam, Naver) using the site's existing key file.
// Run manually or automatically after each jobs sync:
//   npx tsx scripts/ping-indexnow.ts
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SITE_URL = (process.env.APP_URL || 'https://madevisa.com').replace(/\/+$/, '');
const KEY_FILE = '84e9f4b90e7c61edfddd15291d004d6c.txt';

async function main() {
  const host = new URL(SITE_URL).host;
  const key = readFileSync(resolve(process.cwd(), 'public', KEY_FILE), 'utf8').trim();
  const keyLocation = `${SITE_URL}/${KEY_FILE}`;

  const sitemapRes = await fetch(`${SITE_URL}/sitemap.xml`, { signal: AbortSignal.timeout(15_000) });
  if (!sitemapRes.ok) throw new Error(`Failed to fetch sitemap.xml: HTTP ${sitemapRes.status}`);
  const xml = await sitemapRes.text();
  const allUrls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
    .map((m) => m[1])
    .filter((u) => u.startsWith(SITE_URL));

  // Prioritize core pages, newest jobs, and top role pages (IndexNow accepts up to 10,000 URLs per batch).
  const batch = [...new Set(allUrls)].slice(0, 10_000);
  if (!batch.length) {
    console.log('[indexnow] No URLs found to submit.');
    return;
  }

  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key, keyLocation, urlList: batch }),
    signal: AbortSignal.timeout(15_000),
  });
  console.log(`[indexnow] Submitted ${batch.length} URLs -> HTTP ${res.status}`);
  if (!res.ok && res.status !== 202) {
    const text = await res.text().catch(() => '');
    throw new Error(`IndexNow error ${res.status}: ${text.slice(0, 200)}`);
  }
}

main().catch((err) => {
  console.error('[indexnow] failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
