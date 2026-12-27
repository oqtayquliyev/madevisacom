// GET /api/human/development — role search, personalized development pathway, trending infographics, and dashboard summary
// POST /api/human/development — save caller's chosen current/target profession
import { currentUser } from '@/lib/session.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { listAssessmentAttempts } from '@/lib/human/assessments.ts';
import { hxIndex, roleBrief } from '@/lib/human/store.ts';
import {
  buildDashboardSummary,
  buildRoleDevelopmentPath,
  buildTrendingInfographicsData,
  getFeaturedRoles,
  getUserDevPath,
  listCertificates,
  saveUserDevPath,
  searchRolesForPathway,
} from '@/lib/human/development.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get('q') ?? '').trim();
  const sessionKey = (u.searchParams.get('session') ?? '').trim().slice(0, 64);
  const roleIdParam = Number(u.searchParams.get('roleId') ?? 0) || null;
  const targetRoleIdParam = Number(u.searchParams.get('targetRoleId') ?? 0) || null;

  try {
    // Fast path for live role autocomplete search
    if (u.searchParams.get('mode') === 'search') {
      const roles = await searchRolesForPathway(q, 18);
      return Response.json({ roles });
    }

    const user = await currentUser();
    const [idx, attempts, certificates, savedPath, featuredRoles] = await Promise.all([
      hxIndex(),
      listAssessmentAttempts({ userId: user?.id ?? null, sessionKey, limit: 80 }),
      listCertificates({ userId: user?.id ?? null, sessionKey, limit: 30 }),
      getUserDevPath({ userId: user?.id ?? null, sessionKey }),
      getFeaturedRoles(),
    ]);

    const currentRoleId = roleIdParam ?? savedPath?.currentRoleId ?? featuredRoles[0]?.id ?? null;
    const targetRoleId =
      u.searchParams.has('targetRoleId')
        ? targetRoleIdParam
        : savedPath?.targetRoleId ?? null;

    const pathway = await buildRoleDevelopmentPath({
      currentRoleId,
      targetRoleId,
      attempts,
    });

    const [infographics, dashboard] = await Promise.all([
      buildTrendingInfographicsData(pathway, idx),
      Promise.resolve(buildDashboardSummary(attempts, certificates, pathway, idx)),
    ]);

    return Response.json({
      featuredRoles,
      pathway,
      infographics,
      dashboard,
      certificates,
    });
  } catch (err) {
    console.error('[api/human/development] GET error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not load capability development data.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const currentRoleId = Number(body.currentRoleId ?? 0);
  const targetRoleId = body.targetRoleId ? Number(body.targetRoleId) : null;
  const sessionKey = typeof body.sessionKey === 'string' ? body.sessionKey.trim().slice(0, 64) : 'anon';

  if (!Number.isFinite(currentRoleId) || currentRoleId <= 0) {
    return Response.json({ error: 'Valid currentRoleId is required.' }, { status: 400 });
  }

  try {
    const user = await currentUser();
    const rlKey = user ? `dev_path:${user.id}` : `dev_path:${sessionKey || 'anon'}`;
    if (!(await hitRateLimit(rlKey, 80, 3600)).allowed) {
      return Response.json({ error: 'Too many path updates right now.' }, { status: 429 });
    }

    const current = await roleBrief(currentRoleId);
    if (!current) {
      return Response.json({ error: 'Selected profession not found.' }, { status: 404 });
    }
    const target = targetRoleId && targetRoleId !== currentRoleId ? await roleBrief(targetRoleId) : undefined;

    await saveUserDevPath({
      userId: user?.id ?? null,
      sessionKey,
      currentRoleId: Number(current.id),
      currentRoleTitle: current.title,
      targetRoleId: target ? Number(target.id) : null,
      targetRoleTitle: target ? target.title : null,
    });

    const [idx, attempts, certificates] = await Promise.all([
      hxIndex(),
      listAssessmentAttempts({ userId: user?.id ?? null, sessionKey, limit: 80 }),
      listCertificates({ userId: user?.id ?? null, sessionKey, limit: 30 }),
    ]);

    const pathway = await buildRoleDevelopmentPath({
      currentRoleId: Number(current.id),
      targetRoleId: target ? Number(target.id) : null,
      attempts,
    });
    const infographics = await buildTrendingInfographicsData(pathway, idx);
    const dashboard = buildDashboardSummary(attempts, certificates, pathway, idx);

    return Response.json({ ok: true, pathway, infographics, dashboard });
  } catch (err) {
    console.error('[api/human/development] POST error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not update development path.' }, { status: 500 });
  }
}
