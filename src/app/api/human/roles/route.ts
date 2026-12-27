// GET /api/human/roles?q= — quick role lookup (compare picker).
import { searchRoles } from '@/lib/human/store.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get('q') ?? '').slice(0, 60);
  try {
    const r = await searchRoles({ q, size: 10, sort: 'title' });
    return Response.json({ items: r.items.map((x) => ({ id: x.id, title: x.title, industry: x.industry })) });
  } catch {
    return Response.json({ items: [] });
  }
}
