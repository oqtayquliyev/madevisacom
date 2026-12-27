// GET /api/human/table?x=<kind.id> — returns detailed structured profession & live project opportunity table
// for any node/focus in the Global Job Market or Employee Profession Outlook infographics.
import { parseFocus } from '@/lib/human/graph.ts';
import { getInfographicTableData } from '@/lib/human/projectIntelligence.ts';
import { budget } from '@/lib/human/store.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const { kind, id } = parseFocus(u.searchParams.get('x'));
  try {
    const data = await budget('infographic table api', getInfographicTableData(kind, id), 9000);
    if (!data) return Response.json({ error: 'Taking longer than usual. Try again in a moment.' }, { status: 503 });
    return Response.json(data, { headers: { 'Cache-Control': 'private, max-age=30' } });
  } catch (err) {
    console.error('[api/human/table] error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not load table data.' }, { status: 500 });
  }
}
