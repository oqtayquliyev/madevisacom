import type { Metadata } from 'next';
import { currentUser } from '@/lib/session.ts';
import { specializationTitles } from '@/lib/humanJobs.ts';
import {
  analyzeTeamComposition,
  enrichRoleIntelligence,
  generateProjectPlan,
  getProjectPlan,
  listProjectBlueprints,
  type ProjectPlanResponse,
} from '@/lib/human/projectIntelligence.ts';
import { ProjectPlannerWorkspace } from '@/components/human/ProjectPlannerWorkspace.tsx';

export const metadata: Metadata = {
  title: 'Project Requirements Infographic & Team Planner',
  description:
    'Map every professional role, specialization, tiered human capability, and collaboration connection your project needs—then launch an interactive project table.',
  alternates: { canonical: '/project-planner' },
};

export const dynamic = 'force-dynamic';

export default async function ProjectPlannerPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; type?: string; role?: string }>;
}) {
  const sp = await searchParams;
  const [user, blueprints] = await Promise.all([currentUser(), listProjectBlueprints()]);

  let initialPlan: ProjectPlanResponse | null = null;
  let initialStep: 'templates' | 'describe' | 'plan' | 'table' = 'templates';

  if (sp.plan) {
    const saved = await getProjectPlan(sp.plan);
    if (saved) {
      const bp = blueprints.find((b) => b.slug === saved.blueprintSlug);
      const analysis = analyzeTeamComposition(saved.roles, bp, `${saved.objectives.join(' ')} ${saved.outcomes.join(' ')} ${saved.brief}`);
      initialPlan = {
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
        ...analysis,
      };
      initialStep = 'table';
    }
  }

  if (!initialPlan) {
    initialPlan = await generateProjectPlan({
      blueprintSlug: sp.type || 'saas-product',
    });
    if (sp.type) initialStep = 'describe';
    if (sp.role && sp.role.trim()) {
      const want = sp.role.trim();
      initialStep = 'plan';
      if (!initialPlan.roles.some((r) => r.title.toLowerCase() === want.toLowerCase())) {
        const extra = await enrichRoleIntelligence({ title: want });
        const nextRoles = [extra, ...initialPlan.roles.slice(0, 4)];
        const bp = blueprints.find((b) => b.slug === initialPlan!.blueprintSlug);
        const analysis = analyzeTeamComposition(nextRoles, bp, want);
        initialPlan = {
          ...initialPlan,
          title: `${want} Project Team`,
          roles: nextRoles,
          totalBudgetCents: nextRoles.reduce((s, r) => s + r.budgetCents, 0),
          edges: [
            ...(nextRoles[1]
              ? [{ fromUid: extra.uid, toUid: nextRoles[1].uid, fromTitle: extra.title, toTitle: nextRoles[1].title, label: 'Core collaboration', kind: 'collaborates' as const }]
              : []),
            ...initialPlan.edges.filter((e) => nextRoles.some((r) => r.uid === e.fromUid) && nextRoles.some((r) => r.uid === e.toUid)),
          ],
          ...analysis,
        };
      }
    }
  }

  const allRoleTitles = specializationTitles().map((x) => x.title);

  return (
    <ProjectPlannerWorkspace
      initialPlan={initialPlan}
      initialStep={initialStep}
      blueprints={blueprints.map((b) => ({
        slug: b.slug,
        name: b.name,
        category: b.category,
        summary: b.summary,
        roleCount: b.roles.length,
        typicalBudgetCents: b.typicalBudgetCents,
        typicalWeeks: b.typicalWeeks,
        workOrder: b.workOrder,
      }))}
      allRoleTitles={allRoleTitles}
      signedIn={Boolean(user)}
    />
  );
}
