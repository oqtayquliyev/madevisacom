import type { Metadata } from 'next';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { DiscoverFlow } from '@/components/human/DiscoverFlow.tsx';
import { SHORTCUTS } from '@/lib/human/discover.ts';
import { ENVIRONMENTS, PREFERENCES } from '@/lib/human/match.ts';
import { envList, list, prefList } from '@/lib/human/params.ts';
import { budget, getProfile, hxIndex } from '@/lib/human/store.ts';
import { currentUser } from '@/lib/session.ts';

export const metadata: Metadata = {
  title: 'Discover your fit',
  description: 'Pick your strongest human capabilities and how you like to work, and see the professions that match, with the reasons.',
  alternates: { canonical: '/human-jobs/discover' },
};
export const dynamic = 'force-dynamic';

export default async function DiscoverPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const [idx, user] = await Promise.all([budget('discover page', hxIndex()), currentUser()]);
  if (!idx) return <HxSlow active="discover" href="/human-jobs/discover" />;
  let caps = list(sp.c).filter((c) => idx.caps.get(c)?.status === 'published');
  let env = envList(sp.env);
  let prefs = prefList(sp.prefs);
  // A signed-in person with a saved profile picks up where they left off (unless the link says otherwise).
  if (!caps.length && user) {
    const saved = await budget('saved profile', getProfile(user.id), 3000);
    if (saved?.caps.length) {
      caps = saved.caps;
      env = envList(saved.env);
      prefs = prefList(saved.prefs);
    }
  }
  const step = Math.min(4, Math.max(0, (Number(sp.step) || 1) - 1));
  const names = Object.fromEntries(caps.map((c) => [c, idx.caps.get(c)!.name]));
  return (
    <>
      <div className="ha" style={{ gap: 20 }}>
        <header>
          <p className="ha-eyebrow">Discover your fit</p>
          <h1 className="ha-h2" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
            Find professions you may never have considered
          </h1>
          <p className="ha-lead" style={{ fontSize: '0.98rem' }}>
            Five short steps. Change anything at any time and the matches update immediately. This is a way to explore careers, not a psychological test.
          </p>
        </header>
        <DiscoverFlow
          shortcuts={SHORTCUTS.map((s) => ({ ...s, caps: [...s.caps] }))}
          envs={ENVIRONMENTS.map((e) => ({ key: e.key, label: e.label }))}
          prefs={PREFERENCES.map((p) => ({ key: p.key, label: p.label }))}
          initial={{ caps, env, prefs, step: caps.length ? step : 0 }}
          names={names}
          signedIn={Boolean(user)}
        />
      </div>
    </>
  );
}
