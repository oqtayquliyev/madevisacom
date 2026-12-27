// GET /api/human/capabilities?q=&family=&page=&size=&ids=a,b — paged capability cards (server-side search).
import { budget, hxIndex, listCapabilities, toCard } from '@/lib/human/store.ts';
import { list } from '@/lib/human/params.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  try {
    const ids = list(u.searchParams.get('ids'), 40);
    if (ids.length) {
      const idx = await hxIndex();
      return Response.json({ items: ids.map((id) => idx.caps.get(id)).filter((c) => c && c.status === 'published').map((c) => toCard(c!, idx)) });
    }
    const family = u.searchParams.get('family') ?? '';
    const r = await budget('capabilities api', listCapabilities({
      q: u.searchParams.get('q') ?? '',
      family: /^[a-z-]{3,60}$/.test(family) ? family : undefined,
      page: Number(u.searchParams.get('page')) || 1,
      size: Number(u.searchParams.get('size')) || 24,
      sort: u.searchParams.get('sort') === 'name' ? 'name' : 'relevance',
    }), 9000);
    if (!r) return Response.json({ error: 'Taking longer than usual. Try again in a moment.' }, { status: 503 });
    return Response.json(r, { headers: { 'Cache-Control': 'public, max-age=30' } });
  } catch {
    return Response.json({ error: 'Could not load capabilities. Try again.' }, { status: 500 });
  }
}
