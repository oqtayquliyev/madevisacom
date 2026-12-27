import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCertificateByCode } from '@/lib/human/development.ts';
import { CertificateActions } from '@/components/human/CertificateActions.tsx';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const { code } = await params;
  const cert = await getCertificateByCode(code);
  if (!cert) return { title: 'Certificate not found · MadeVisa' };
  return {
    title: `${cert.holderName} — ${cert.capabilityName} Certificate · MadeVisa`,
    description: `Verified MadeVisa Certificate of Assessment Completion (${cert.certCode}): ${cert.holderName} achieved Level ${cert.levelNum} (${cert.achievedLevel}) with ${cert.score}/100.`,
    alternates: { canonical: `/certificates/${cert.certCode}` },
  };
}

export default async function CertificateVerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = await getCertificateByCode(code);
  if (!cert) notFound();

  const formattedDate = new Date(cert.issuedAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="wrap cert-page">
      <div className="cert-top-nav">
        <Link href="/assessments">← Human Capability Development Platform</Link>
        <span className="cert-verified-pill">✓ Verified MadeVisa Record</span>
      </div>

      <article className="cert-sheet">
        <header className="cert-sheet-head">
          <div className="cert-brand">
            <strong>MadeVisa</strong>
            <span>Certificate of Assessment Completion</span>
          </div>
          <div className="cert-code-box tnum">
            <span>Verification Code</span>
            <strong>{cert.certCode}</strong>
          </div>
        </header>

        <div className="cert-sheet-body">
          <p className="cert-recipient-label">This certifies that</p>
          <h1 className="cert-holder">{cert.holderName}</h1>
          <p className="cert-statement">
            completed the interactive behavioral assessment <strong>{cert.assessmentTitle}</strong> ({cert.assessmentVersion}) measuring{' '}
            <Link href={`/human-jobs/capabilities/${cert.capabilityId}`}>{cert.capabilityName}</Link>.
          </p>

          <dl className="cert-metrics-grid tnum">
            <div>
              <dt>Achieved Level</dt>
              <dd>Level {cert.levelNum} · {cert.achievedLevel}</dd>
            </div>
            <div>
              <dt>Observed Score</dt>
              <dd>{cert.score} / 100</dd>
            </div>
            <div>
              <dt>Methodology</dt>
              <dd>{cert.methodology}</dd>
            </div>
            <div>
              <dt>Date Issued</dt>
              <dd>{formattedDate}</dd>
            </div>
          </dl>
        </div>

        <footer className="cert-sheet-foot">
          <p>
            <strong>Transparency notice:</strong> This record verifies observed performance on a MadeVisa interactive capability assessment ({cert.assessmentVersion}). It represents a MadeVisa Certificate of Assessment Completion and is distinct from an externally accredited academic degree or government-regulated license.
          </p>
        </footer>
      </article>

      <CertificateActions
        certCode={cert.certCode}
        capabilityName={cert.capabilityName}
        achievedLevel={cert.achievedLevel}
        levelNum={cert.levelNum}
        issuedAt={cert.issuedAt}
      />
    </div>
  );
}
