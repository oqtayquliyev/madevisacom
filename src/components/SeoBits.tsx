// Small building blocks for the indexable landing pages.
import Link from 'next/link';
import type { DemandRole } from '@/lib/seo.ts';
import { skillChipsFor } from '@/lib/human/store.ts';

export function DemandGrid({ roles, hrefFor }: { roles: DemandRole[]; hrefFor: (r: DemandRole) => string }) {
  return (
    <ol className="seo-grid">
      {roles.map((r, i) => (
        <li key={r.title}>
          <Link href={hrefFor(r)}>
            <span className="seo-rank">{i + 1}</span>
            <span className="seo-t">
              <b>{r.title}</b>
              <i>{r.industry}</i>
              <em className="seo-hs">{skillChipsFor(r.title).slice(0, 2).map((k) => k.name).join(' · ')}</em>
            </span>
            <span className={`seo-g ${r.growth >= 0 ? 'good' : 'bad'}`}>
              {r.growth > 0 ? '+' : ''}
              {r.growth}%
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export function Faq({ items }: { items: [string, string][] }) {
  return (
    <div className="seo-faq">
      {items.map(([q, a]) => (
        <details key={q}>
          <summary>{q}</summary>
          <p>{a}</p>
        </details>
      ))}
    </div>
  );
}
