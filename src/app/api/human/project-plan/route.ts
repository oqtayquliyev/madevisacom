// /api/human/project-plan — Employer Project Requirements Intelligence & Interactive Project Table API.
// GET: returns project blueprints, objective/outcome options, or loads a saved plan (?plan=<id>)
// POST:
//   action='generate' (default) -> generates full role/specialization/tiered-capability graph + edges + missing specializations + matched pros
//   action='enrich-role' -> enriches any role title added to the interactive table with tiered human capabilities, technical skills & matched pros
//   action='analyze' -> recomputes perspective coverage, missing specializations & synergies for an edited team
//   action='save' -> persists the edited Interactive Project Table into hx_project_plans (ready to launch into /submit?plan=<id>)
//   action='invite' -> sends a recruitment invitation to a matched platform professional for a specific role
import { currentUser } from '@/lib/session.ts';
import { hitRateLimit } from '@/lib/ratelimit.ts';
import { OBJECTIVE_OPTIONS, OUTCOME_OPTIONS, type ProjectPhaseDef } from '@/lib/human/projectBlueprints.ts';
import {
  analyzeTeamComposition,
  enrichRoleIntelligence,
  generateProjectPlan,
  getProjectPlan,
  inviteProToPlanRole,
  listProjectBlueprints,
  saveProjectPlan,
  type ProjectPlanEdge,
  type ProjectPlanRole,
} from '@/lib/human/projectIntelligence.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const planId = (u.searchParams.get('plan') ?? '').trim();
  const q = (u.searchParams.get('q') ?? '').trim().toLowerCase();
  const cat = (u.searchParams.get('category') ?? '').trim();
  try {
    const blueprints = await listProjectBlueprints();
    const filtered = blueprints.filter((b) => {
      if (cat && b.category !== cat) return false;
      if (q) {
        const hay = `${b.name} ${b.category} ${b.summary} ${b.keywords}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
    const summaries = filtered.map((b) => ({
      slug: b.slug,
      name: b.name,
      category: b.category,
      summary: b.summary,
      roleCount: b.roles.length,
      typicalBudgetCents: b.typicalBudgetCents,
      typicalWeeks: b.typicalWeeks,
      workOrder: b.workOrder,
    }));

    if (planId) {
      const saved = await getProjectPlan(planId);
      if (!saved) return Response.json({ error: 'Project plan not found.' }, { status: 404 });
      const bp = blueprints.find((b) => b.slug === saved.blueprintSlug);
      const analysis = analyzeTeamComposition(saved.roles, bp, `${saved.objectives.join(' ')} ${saved.outcomes.join(' ')} ${saved.brief}`);
      return Response.json({
        plan: {
          planId: saved.id,
          blueprintSlug: saved.blueprintSlug,
          title: saved.title,
          projectType: saved.projectType,
          category: saved.category,
          summary: bp?.summary ?? 'Custom interactive project team workspace.',
          workOrder: saved.workOrder,
          objectives: saved.objectives,
          outcomes: saved.outcomes,
          brief: saved.brief,
          constraints: saved.constraints,
          targetBudgetCents: saved.targetBudgetCents,
          deadline: saved.deadline,
          typicalWeeks: bp?.typicalWeeks ?? 6,
          totalBudgetCents: saved.roles.reduce((s, r) => s + (Number(r.budgetCents) || 0), 0),
          phases: saved.phases.length ? saved.phases : (bp?.phases ?? []),
          roles: saved.roles,
          edges: saved.edges,
          invites: saved.invites,
          ...analysis,
        },
        blueprints: summaries,
        totalTemplates: blueprints.length,
        objectives: OBJECTIVE_OPTIONS,
        outcomes: OUTCOME_OPTIONS,
      });
    }
    return Response.json({
      blueprints: summaries,
      totalTemplates: blueprints.length,
      objectives: OBJECTIVE_OPTIONS,
      outcomes: OUTCOME_OPTIONS,
    });
  } catch (err) {
    console.error('[api/human/project-plan] GET error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not load project intelligence catalog.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }
  const action = typeof body.action === 'string' ? body.action : 'generate';

  try {
    if (action === 'enrich-role') {
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 80) : '';
      if (!title) return Response.json({ error: 'Role title is required.' }, { status: 400 });
      const role = await enrichRoleIntelligence({
        title,
        specialization: typeof body.specialization === 'string' ? body.specialization.slice(0, 90) : undefined,
        budgetCents: typeof body.budgetCents === 'number' ? body.budgetCents : undefined,
        responsibilities: typeof body.responsibilities === 'string' ? body.responsibilities.slice(0, 400) : undefined,
        requirements: typeof body.requirements === 'string' ? body.requirements.slice(0, 400) : undefined,
        deliverables: typeof body.deliverables === 'string' ? body.deliverables.slice(0, 400) : undefined,
      });
      return Response.json({ role });
    }

    if (action === 'analyze') {
      const roles = Array.isArray(body.roles) ? (body.roles as ProjectPlanRole[]) : [];
      const blueprintSlug = typeof body.blueprintSlug === 'string' ? body.blueprintSlug : '';
      const brief = typeof body.brief === 'string' ? body.brief : '';
      const blueprints = await listProjectBlueprints();
      const bp = blueprints.find((b) => b.slug === blueprintSlug);
      const analysis = analyzeTeamComposition(roles, bp, brief);
      return Response.json(analysis);
    }

    if (action === 'save') {
      const user = await currentUser();
      const rlKey = user ? `plan_save:${user.id}` : 'plan_save:anon';
      if (!(await hitRateLimit(rlKey, 40, 3600)).allowed) {
        return Response.json({ error: 'Too many saves right now. Try again shortly.' }, { status: 429 });
      }
      const roles = Array.isArray(body.roles) ? (body.roles as ProjectPlanRole[]) : [];
      if (!roles.length) return Response.json({ error: 'Add at least one professional role before saving.' }, { status: 400 });
      const saved = await saveProjectPlan(user?.id ?? null, {
        id: typeof body.planId === 'string' ? body.planId : undefined,
        blueprintSlug: typeof body.blueprintSlug === 'string' ? body.blueprintSlug : '',
        title: typeof body.title === 'string' && body.title.trim() ? body.title.trim() : 'Custom Project Plan',
        projectType: typeof body.projectType === 'string' ? body.projectType : 'Custom project',
        category: typeof body.category === 'string' ? body.category : 'Software development',
        objectives: Array.isArray(body.objectives) ? body.objectives.map(String) : [],
        outcomes: Array.isArray(body.outcomes) ? body.outcomes.map(String) : [],
        brief: typeof body.brief === 'string' ? body.brief : '',
        constraints: typeof body.constraints === 'string' ? body.constraints : '',
        targetBudgetCents: typeof body.targetBudgetCents === 'number' ? body.targetBudgetCents : undefined,
        deadline: typeof body.deadline === 'string' ? body.deadline : '',
        workOrder: body.workOrder === 'parallel' ? 'parallel' : 'sequential',
        phases: Array.isArray(body.phases) ? (body.phases as ProjectPhaseDef[]) : [],
        roles,
        edges: Array.isArray(body.edges) ? (body.edges as ProjectPlanEdge[]) : [],
      });
      return Response.json({ ok: true, planId: saved.id, publishUrl: `/submit?plan=${encodeURIComponent(saved.id)}` });
    }

    if (action === 'invite') {
      const user = await currentUser();
      if (!user) return Response.json({ error: 'Sign in to invite professionals directly.', requireAuth: true }, { status: 401 });
      if (!(await hitRateLimit(`plan_invite:${user.id}`, 30, 3600)).allowed) {
        return Response.json({ error: 'You have sent many invites recently. Try again shortly.' }, { status: 429 });
      }
      const planId = typeof body.planId === 'string' ? body.planId.trim() : '';
      const roleUid = typeof body.roleUid === 'string' ? body.roleUid.trim() : '';
      const roleTitle = typeof body.roleTitle === 'string' ? body.roleTitle.trim() : '';
      const proUserId = typeof body.proUserId === 'string' ? body.proUserId.trim() : '';
      const projectTitle = typeof body.projectTitle === 'string' ? body.projectTitle.trim() : 'New Project';
      const note = typeof body.note === 'string' ? body.note.trim() : '';
      if (!planId || !roleUid || !roleTitle || !proUserId) {
        return Response.json({ error: 'Missing required invite details.' }, { status: 400 });
      }
      const res = await inviteProToPlanRole({
        planId,
        roleUid,
        roleTitle,
        proUserId,
        inviterId: user.id,
        inviterName: user.name,
        projectTitle,
        note,
      });
      if (!res.ok) return Response.json({ error: res.error }, { status: 404 });
      return Response.json({ ok: true, inviteId: res.id });
    }

    // Default: generate a full Project Plan with phases, roles, capabilities, edges, and budget allocation
    const plan = await generateProjectPlan({
      blueprintSlug: typeof body.blueprintSlug === 'string' ? body.blueprintSlug : undefined,
      projectType: typeof body.projectType === 'string' ? body.projectType : undefined,
      title: typeof body.title === 'string' ? body.title : undefined,
      objectives: Array.isArray(body.objectives) ? body.objectives.map(String) : undefined,
      outcomes: Array.isArray(body.outcomes) ? body.outcomes.map(String) : undefined,
      brief: typeof body.brief === 'string' ? body.brief : undefined,
      constraints: typeof body.constraints === 'string' ? body.constraints : undefined,
      targetBudgetCents: typeof body.targetBudgetCents === 'number' ? body.targetBudgetCents : undefined,
      deadline: typeof body.deadline === 'string' ? body.deadline : undefined,
      workOrder: body.workOrder === 'parallel' ? 'parallel' : body.workOrder === 'sequential' ? 'sequential' : undefined,
    });
    return Response.json({ plan });
  } catch (err) {
    console.error('[api/human/project-plan] POST error:', err instanceof Error ? err.message : err);
    return Response.json({ error: 'Could not process project plan request.' }, { status: 500 });
  }
}
