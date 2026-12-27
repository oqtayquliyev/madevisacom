import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { currentUser } from '@/lib/session.ts';
import {
  FORMAT_LABELS,
  getAssessmentBySlug,
  listAssessmentAttempts,
  listAssessments,
} from '@/lib/human/assessments.ts';
import { hxIndex } from '@/lib/human/store.ts';
import { AssessmentRunner } from '@/components/human/AssessmentRunner.tsx';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const assessment = await getAssessmentBySlug(slug);
  if (!assessment) return { title: 'Assessment not found · MadeVisa' };
  return {
    title: `${assessment.title} · Capability Assessment · MadeVisa`,
    description: assessment.summary,
    alternates: { canonical: `/assessments/${assessment.slug}` },
  };
}

export default async function AssessmentDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ start?: string }>;
}) {
  const [{ slug }, sp, user] = await Promise.all([params, searchParams, currentUser()]);
  const [assessment, allAssessments, idx] = await Promise.all([
    getAssessmentBySlug(slug),
    listAssessments(),
    hxIndex(),
  ]);
  if (!assessment) notFound();

  const history = await listAssessmentAttempts({
    userId: user?.id ?? null,
    assessmentSlug: assessment.slug,
    limit: 12,
  });

  const caps = assessment.capabilityIds
    .map((id) => idx.caps.get(id))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const currentIdx = allAssessments.findIndex((a) => a.slug === assessment.slug);
  const nextDef =
    allAssessments.find((a, i) => i > currentIdx && a.familyId === assessment.familyId) ??
    allAssessments[(currentIdx + 1) % allAssessments.length] ??
    null;

  return (
    <div className="wrap asmt-detail-page">
      <nav className="asmt-crumb" aria-label="Breadcrumb">
        <Link href="/assessments">← Capability Development Platform</Link>
        <div className="asmt-crumb-chips">
          <span className="count-chip">{FORMAT_LABELS[assessment.format ?? 'sjt']}</span>
          <span className="count-chip tnum">
            Level {assessment.difficultyTier ?? 2} · ~{assessment.durationMinutes} min
          </span>
        </div>
      </nav>

      <header className="asmt-detail-head">
        <h1>{assessment.title}</h1>
        <p>{assessment.summary}</p>
      </header>

      <AssessmentRunner
        assessment={assessment}
        initialHistory={history}
        autoStart={sp.start === '1'}
        defaultHolderName={user?.name ?? ''}
        nextAssessment={nextDef && nextDef.slug !== assessment.slug ? { slug: nextDef.slug, title: nextDef.title } : null}
      />

      {/* Related Capabilities & Professions */}
      <section className="asmt-related">
        <div className="asmt-rel-col">
          <h3>Capabilities measured</h3>
          <div className="asmt-rel-chips">
            {caps.map((c) => (
              <Link key={c.id} href={`/human-jobs/capabilities/${c.id}`} className="asmt-rel-chip">
                {c.name}
              </Link>
            ))}
          </div>
        </div>
        <div className="asmt-rel-col">
          <h3>Professions where this capability is critical</h3>
          <div className="asmt-rel-chips">
            {assessment.relatedRoles.map((r) => (
              <Link key={r} href={`/human-jobs/roles?q=${encodeURIComponent(r)}`} className="asmt-rel-chip">
                {r}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
