'use client';
// Tabs over a few roles, each showing its prompt-box brief. Used on the homepage and the /hire index.
import { useState } from 'react';
import Link from 'next/link';
import { PromptBox } from './PromptBox.tsx';

export function RoleBriefPicker({ roles }: { roles: { slug: string; title: string; context: string; questions: string[] }[] }) {
  const [i, setI] = useState(0);
  const r = roles[i];
  if (!r) return null;
  return (
    <div className="rbp">
      <div className="rbp-tabs" role="tablist" aria-label="Choose a role">
        {roles.map((x, k) => (
          <button key={x.slug} type="button" role="tab" aria-selected={k === i} className={k === i ? 'on' : ''} onClick={() => setI(k)}>
            {x.title}
          </button>
        ))}
      </div>
      <PromptBox key={r.slug} role={r.title} context={r.context} questions={r.questions.slice(0, 5)} />
      <Link href={`/hire/${r.slug}`} className="rbp-more">
        Full brief and budget for {r.title} →
      </Link>
    </div>
  );
}
