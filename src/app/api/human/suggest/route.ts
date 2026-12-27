// GET /api/human/suggest?title=UI%20Designer — human skills added automatically to a seat, and further suggestions.
import { capLabel, suggestSkills } from '@/lib/human/store.ts';
import { LENS_CONTRIBUTION } from '@/lib/human/skills.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const title = (new URL(req.url).searchParams.get('title') ?? '').slice(0, 80);
  if (title.trim().length < 2) return Response.json({ auto: [], suggested: [] });
  try {
    const s = await suggestSkills(title);
    const named = (ids: string[]) => ids.map((id) => ({ id, name: capLabel(id) }));
    const c = LENS_CONTRIBUTION[s.lens];
    return Response.json({ auto: named(s.auto), suggested: named(s.suggested), owns: s.owns, checks: s.checks, reviews: c.reviews, after: c.after, source: s.source });
  } catch {
    return Response.json({ auto: [], suggested: [] });
  }
}
