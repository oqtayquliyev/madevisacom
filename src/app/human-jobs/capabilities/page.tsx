import type { Metadata } from 'next';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { CapabilityExplorer } from '@/components/human/CapabilityExplorer.tsx';
import { budget, hxIndex, toCard } from '@/lib/human/store.ts';
import { list } from '@/lib/human/params.ts';

export const metadata: Metadata = {
  title: 'Explore human capabilities',
  description: 'Browse, search and combine 570+ human capabilities in 15 families, and see which professions need your combination.',
  alternates: { canonical: '/human-jobs/capabilities' },
};
export const dynamic = 'force-dynamic';

export default async function CapabilitiesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const idx = await budget('capabilities page', hxIndex());
  if (!idx) return <HxSlow active="capabilities" href="/human-jobs/capabilities" />;
  const f = idx.families.some((x) => x.id === sp.f) ? sp.f! : '';
  const selected = list(sp.c)
    .map((id) => idx.caps.get(id))
    .filter((c) => c && c.status === 'published')
    .map((c) => toCard(c!, idx));
  return (
    <>
      <div className="ha" style={{ gap: 18 }}>
        <header>
          <p className="ha-eyebrow">Explore by human capabilities</p>
          <h1 className="ha-h2" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
            Which human capabilities do you bring?
          </h1>
          <p className="ha-lead" style={{ fontSize: '0.98rem' }}>
            Select the capabilities you have or want to develop. The combination decides the matches: roles that need several of your capabilities together rank first.
          </p>
        </header>
        <CapabilityExplorer
          families={idx.families.map((x) => ({ id: x.id, name: x.name, icon: x.icon, color: x.color, count: x.count, summary: x.summary, why: x.why }))}
          initial={{ f, q: (sp.q ?? '').slice(0, 60), page: Math.max(1, Number(sp.p) || 1), selected }}
          total={idx.list.length}
        />
      </div>
    </>
  );
}
