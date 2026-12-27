// Role Market filters, under the menu in the right-hand column. The panel is a client component that reads and
// writes the address itself, so it keeps its state (open groups, search text) while the results change.
import { Suspense } from 'react';
import { RoleFilterPanel } from '@/components/human/RoleFilters.tsx';
import { budget, getProfile, hxIndex, industryList } from '@/lib/human/store.ts';
import { FAMILIES } from '@/lib/human/families.ts';
import { CAP_SEED_BY_ID } from '@/lib/human/capabilitySeed.ts';
import { currentUser } from '@/lib/session.ts';

export default async function RoleRail({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [idx, inds, user] = (await budget('role filters', Promise.all([hxIndex(), industryList(), currentUser().catch(() => null)]), 6000)) ?? [null, [], null];
  const saved = user ? ((await budget('saved filters', getProfile(user.id), 3000))?.filters ?? null) || null : null;
  const caps = (sp.c ?? '').split(',').filter(Boolean).slice(0, 20);
  const capNames = Object.fromEntries(caps.map((c) => [c, idx?.caps.get(c)?.name ?? CAP_SEED_BY_ID.get(c)?.name ?? c]));
  return (
    <Suspense>
      <RoleFilterPanel
        options={{
          families: (idx?.families ?? FAMILIES).map((x) => ({ v: x.id, label: x.name })),
          industries: inds.map((i) => ({ v: i.industry_slug, label: i.industry, n: Number(i.n) })),
          capNames,
        }}
        signedIn={Boolean(user)}
        saved={saved}
      />
    </Suspense>
  );
}
