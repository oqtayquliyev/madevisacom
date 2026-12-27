// GET /api/human/graph?x=<kind.id>&b=<branch>&p=<page> — one view of the explorer graph (focus, branches, items).
// The same data for everyone, so it is cached at the edge; it changes only when the research data is updated.
import { budget } from '@/lib/human/store.ts';
import { parseFocus } from '@/lib/human/graph.ts';
import { cachedGraph } from '@/lib/human/cache.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const { kind, id } = parseFocus(u.searchParams.get('x'));
  const branch = (u.searchParams.get('b') ?? '').slice(0, 20) || undefined;
  const page = Math.max(1, Math.min(200, Number(u.searchParams.get('p')) || 1));
  try {
    const v = await budget('graph api', cachedGraph(kind, id, branch ?? '', page).then((r) => r ?? ('missing' as const)), 9000);
    if (v === null) return Response.json({ error: 'Taking longer than usual. Try again in a moment.' }, { status: 503 });
    if (v === 'missing') return Response.json({ error: 'Not found.' }, { status: 404 });
    return Response.json(v, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=600, stale-while-revalidate=86400' } });
  } catch {
    return Response.json({ error: 'Could not load this view. Try again.' }, { status: 500 });
  }
}
