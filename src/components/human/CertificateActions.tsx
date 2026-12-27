'use client';

import { useState } from 'react';

interface Props {
  certCode: string;
  capabilityName: string;
  achievedLevel: string;
  levelNum: number;
  issuedAt: string;
}

export function CertificateActions({ certCode, capabilityName, achievedLevel, levelNum, issuedAt }: Props) {
  const [copied, setCopied] = useState(false);

  const issueDate = new Date(issuedAt);
  const issueYear = issueDate.getUTCFullYear();
  const issueMonth = issueDate.getUTCMonth() + 1;

  const linkedInUrl =
    `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME` +
    `&name=${encodeURIComponent(`MadeVisa: ${capabilityName} (Level ${levelNum} ${achievedLevel})`)}` +
    `&organizationName=MadeVisa` +
    `&issueYear=${issueYear}&issueMonth=${issueMonth}` +
    `&certId=${encodeURIComponent(certCode)}` +
    `&certUrl=${encodeURIComponent(typeof window !== 'undefined' ? `${window.location.origin}/certificates/${certCode}` : `https://madevisa.com/certificates/${certCode}`)}`;

  function copyLink() {
    if (typeof window === 'undefined') return;
    navigator.clipboard?.writeText(window.location.href).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    });
  }

  return (
    <div className="cert-actions-bar">
      <button type="button" className="btn btn-orange" onClick={copyLink}>
        {copied ? 'Verification link copied ✓' : 'Copy verification link'}
      </button>
      <a href={linkedInUrl} target="_blank" rel="noreferrer" className="btn btn-ink">
        Add to LinkedIn Profile
      </a>
      <button type="button" className="btn" onClick={() => window.print()}>
        Print / Save PDF
      </button>
    </div>
  );
}
