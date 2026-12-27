// GET /api/human/search?mode=roles|projects&q=&k=... — unified search across Roles/Capabilities/Industries
// and Project Templates/Open Projects. Preserves backward compatibility with ?q=&k=role,capability,...
import { budget } from '@/lib/human/store.ts';
import { G_KINDS, type GKind } from '@/lib/human/graph.ts';
import { cachedSearch } from '@/lib/human/cache.ts';
import { searchProjectsAndTemplates } from '@/lib/human/projectIntelligence.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const mode = (u.searchParams.get('mode') ?? '').toLowerCase();
  const q = (u.searchParams.get('q') ?? '').slice(0, 80);
  const per = Math.max(2, Math.min(12, Number(u.searchParams.get('n')) || 5));

  try {
    if (mode === 'projects') {
      const projectHits = await budget('search projects api', searchProjectsAndTemplates(q, per), 6000);
      if (!projectHits) return Response.json({ error: 'Taking longer than usual.' }, { status: 503 });
      return Response.json(
        {
          mode: 'projects',
          hits: projectHits,
          popular: ['SaaS Product & MVP', 'AI Assistant & Evaluation', 'Website Redesign', 'Security & Compliance', 'Brand Identity'],
        },
        { headers: { 'Cache-Control': 'public, max-age=30, s-maxage=120, stale-while-revalidate=600' } },
      );
    }

    const k = (u.searchParams.get('k') ?? '').split(',').filter((x): x is GKind => (G_KINDS as string[]).includes(x));
    const hits = await budget('search api', cachedSearch(q, k.join(','), per), 6000);
    if (!hits) return Response.json({ error: 'Taking longer than usual.' }, { status: 503 });
    return Response.json(
      {
        mode: 'roles',
        hits,
        popular: ['UX Researcher', 'AI Evaluation Engineer', 'Product Manager', 'Critical Thinking', 'Healthcare'],
      },
      { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=600, stale-while-revalidate=86400' } },
    );
  } catch {
    return Response.json({ error: 'Search failed.' }, { status: 500 });
  }
}
