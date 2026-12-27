import { ARTICLES } from '@/lib/content/articles.ts';
import { siteBase } from '@/lib/content/jsonld.ts';

export const revalidate = 3600;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/[{}]/g, '');

export function GET() {
  const base = siteBase();
  const items = ARTICLES.map(
    (a) => `<item><title>${esc(a.title)}</title><link>${base}/blog/${a.slug}</link><guid>${base}/blog/${a.slug}</guid><pubDate>${new Date(`${a.published}T12:00:00Z`).toUTCString()}</pubDate><category>${esc(a.category)}</category><description>${esc(a.description.replace(/\{(\w+)\}/g, ''))}</description></item>`,
  ).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>MadeVisa blog</title><link>${base}/blog</link><description>Hiring guides, platform comparisons and the future of work.</description><language>en</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
