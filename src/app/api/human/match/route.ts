// GET /api/human/match?c=a,b&env=&prefs=&industry=&limit= — ranked roles and future professions for a capability combination.
import { budget, capLabel, matchRoles } from '@/lib/human/store.ts';
import { envList, list, prefList } from '@/lib/human/params.ts';
import { CLASS_LABEL, OUTLOOK_LABEL } from '@/lib/human/mapping.ts';
import { IMPORTANCE } from '@/lib/human/families.ts';
import { STRENGTH_LABEL } from '@/lib/human/match.ts';
import { FUTURE_CLASS, HORIZONS, type FutureClass } from '@/lib/human/futureSeed.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { clientKey } from '@/lib/session.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  if (!(await hitRateLimit(await clientKey('hxmatch'), 240, 600)).allowed) return Response.json({ error: 'Too many requests. Wait a minute.' }, { status: 429 });
  const caps = list(u.searchParams.get('c'));
  const industry = u.searchParams.get('industry') ?? '';
  try {
    const m0 = await budget('match api', matchRoles({
      caps,
      env: envList(u.searchParams.get('env')),
      prefs: prefList(u.searchParams.get('prefs')),
      industry: /^[a-z0-9-]{2,80}$/.test(industry) ? industry : undefined,
      limit: Math.min(40, Number(u.searchParams.get('limit')) || 24),
    }), 9000);
    if (!m0) return Response.json({ error: 'Matching is taking longer than usual. Try again in a moment.' }, { status: 503 });
    const m = m0;
    const role = (r: (typeof m.results)[number]) => ({
      id: r.role.id,
      title: r.role.title,
      industry: r.role.industry,
      group: r.role.grp,
      level: r.role.level,
      cls: CLASS_LABEL[r.role.classification],
      outlook: OUTLOOK_LABEL[r.role.outlook],
      outlookKey: r.role.outlook,
      exposure: r.role.exposure,
      evidence: r.role.evidence,
      remote: Boolean(Number(r.role.remote)),
      strength: r.strength,
      strengthLabel: STRENGTH_LABEL[r.strength],
      summary: r.summary,
      owns: r.owns,
      alsoIn: r.alsoIn.slice(0, 4),
      direct: r.direct.map((d) => ({ id: d.capabilityId, name: capLabel(d.capabilityId), importance: IMPORTANCE[d.importance].label, importanceKey: d.importance, why: d.explanation })),
      related: r.related.map((d) => ({ id: d.capabilityId, name: capLabel(d.capabilityId) })),
      envHits: r.envHits,
      prefHits: r.prefHits,
      prefMisses: r.prefMisses,
    });
    return Response.json({
      caps,
      total: m.total ?? m.results.length,
      results: m.results.map(role),
      unexpected: m.unexpected.map(role),
      develop: m.develop,
      futures: m.futures.map((f) => ({
        id: f.future.id,
        title: f.future.title,
        industry: f.future.industry,
        cls: FUTURE_CLASS[f.future.classification as FutureClass]?.label ?? f.future.classification,
        horizon: HORIZONS.find((h) => h.key === f.future.horizon)?.label ?? f.future.horizon,
        confidence: f.future.confidence,
        summary: f.summary,
        direct: f.direct.map((d) => ({ id: d.capabilityId, name: capLabel(d.capabilityId) })),
      })),
    });
  } catch {
    return Response.json({ error: 'Matching failed. Try again.' }, { status: 500 });
  }
}
