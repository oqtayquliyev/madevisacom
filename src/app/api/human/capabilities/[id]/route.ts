// GET /api/human/capabilities/:id — definition, AI vs human, and the roles where it matters (for the tag popover).
import { capabilityDetail } from '@/lib/human/store.ts';
import { CLASS_LABEL } from '@/lib/human/mapping.ts';
import { IMPORTANCE } from '@/lib/human/families.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{2,80}$/.test(id)) return Response.json({ error: 'Not found' }, { status: 404 });
  try {
    const d = await capabilityDetail(id);
    if (!d) return Response.json({ error: 'Not found' }, { status: 404 });
    const seen = new Set<string>();
    const roles = d.roles.filter((r) => (seen.has(r.title) ? false : (seen.add(r.title), true))).slice(0, 8);
    return Response.json({
      ...d.card,
      basisText: d.basis,
      family: { name: d.family.name, why: d.family.why },
      roles: roles.map((r) => ({ id: r.id, title: r.title, industry: r.industry, importance: IMPORTANCE[r.importance].label, cls: CLASS_LABEL[r.classification] })),
      totalRoles: d.card.roles,
    });
  } catch {
    return Response.json({ error: 'Could not load this capability.' }, { status: 500 });
  }
}
