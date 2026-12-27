import type { Metadata } from 'next';
import { currentUser } from '@/lib/session.ts';
import { FORMAT_LABELS, listAssessmentAttempts, listAssessments } from '@/lib/human/assessments.ts';
import { hxIndex } from '@/lib/human/store.ts';
import {
  buildDashboardSummary,
  buildRoleDevelopmentPath,
  buildTrendingInfographicsData,
  getFeaturedRoles,
  getUserDevPath,
  listCertificates,
} from '@/lib/human/development.ts';
import { CapabilityPlatform } from '@/components/human/CapabilityPlatform.tsx';

export const metadata: Metadata = {
  title: 'Human Capability Development Platform · MadeVisa',
  description:
    'Build the human skills that move your career forward: interactive behavioral tests across 15 capability families, personalized role pathways, and verifiable completion certificates.',
  alternates: { canonical: '/assessments' },
};

export const dynamic = 'force-dynamic';

export default async function AssessmentsPage() {
  const user = await currentUser();
  const [assessments, idx, featuredRoles, attempts, certificates, savedPath] = await Promise.all([
    listAssessments(),
    hxIndex(),
    getFeaturedRoles(),
    listAssessmentAttempts({ userId: user?.id ?? null, limit: 80 }),
    listCertificates({ userId: user?.id ?? null, limit: 30 }),
    getUserDevPath({ userId: user?.id ?? null }),
  ]);

  const initialRoleId = savedPath?.currentRoleId ?? featuredRoles[0]?.id ?? null;
  const initialTargetRoleId = savedPath?.targetRoleId ?? null;
  const initialPathway = await buildRoleDevelopmentPath({
    currentRoleId: initialRoleId,
    targetRoleId: initialTargetRoleId,
    attempts,
  });

  const [initialInfographics, initialDashboard] = await Promise.all([
    buildTrendingInfographicsData(initialPathway, idx),
    Promise.resolve(buildDashboardSummary(attempts, certificates, initialPathway, idx)),
  ]);

  return (
    <CapabilityPlatform
      assessments={assessments.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        summary: a.summary,
        methodology: a.methodology,
        validationStatus: a.validationStatus,
        durationMinutes: a.durationMinutes,
        familyId: a.familyId,
        version: a.version ?? 'v2.0',
        format: a.format ?? 'sjt',
        formatLabel: FORMAT_LABELS[a.format ?? 'sjt'],
        difficultyTier: a.difficultyTier ?? 2,
        difficultyLabel: a.difficultyLabel ?? 'Developing',
        timerSecondsPerRound: a.timerSecondsPerRound ?? null,
        feedbackMode: a.feedbackMode ?? 'immediate',
        capabilityIds: a.capabilityIds,
        scenarioCount: a.scenarios.length,
      }))}
      families={idx.families.map((f) => ({ id: f.id, name: f.name, color: f.color }))}
      featuredRoles={featuredRoles}
      initialPathway={initialPathway}
      initialInfographics={initialInfographics}
      initialDashboard={initialDashboard}
      initialAttempts={attempts}
      initialCertificates={certificates}
    />
  );
}
