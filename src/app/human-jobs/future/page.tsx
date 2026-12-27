import type { Metadata } from 'next';
import Link from 'next/link';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { HxIcon } from '@/components/human/HxIcon.tsx';
import { budget, listFutures } from '@/lib/human/store.ts';
import { FUTURE_CLASS, HORIZONS, type FutureClass } from '@/lib/human/futureSeed.ts';

export const metadata: Metadata = {
  title: 'Jobs that don’t exist yet',
  description: 'Professions that could emerge as AI, robotics, autonomous systems and new economic needs reshape work. Forecasts with evidence, uncertainties and alternative outcomes.',
  alternates: { canonical: '/human-jobs/future' },
};
export const dynamic = 'force-dynamic';

export default async function FuturePage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const all = await budget('future jobs', listFutures());
  if (!all) return <HxSlow active="future" href="/human-jobs/future" />;
  const cls = sp.cls && sp.cls in FUTURE_CLASS ? (sp.cls as FutureClass) : '';
  const theme = sp.theme ?? '';
  const themes = [...new Set(all.map((f) => f.theme))].sort();
  const list = all.filter((f) => (!cls || f.classification === cls) && (!theme || f.theme === theme));
  const href = (o: Record<string, string>) => {
    const p = new URLSearchParams({ ...(cls ? { cls } : {}), ...(theme ? { theme } : {}), ...o });
    for (const [k, v] of [...p.entries()]) if (!v) p.delete(k);
    return `/human-jobs/future${p.toString() ? `?${p}` : ''}`;
  };
  return (
    <>
      <div className="ha">
        <header>
          <p className="ha-eyebrow" style={{ color: '#6741d9' }}>Explore the future</p>
          <h1 className="ha-h1">Jobs That Don’t Exist Yet</h1>
          <p className="ha-lead">Explore professions that could emerge as AI, robotics, autonomous systems, and new economic needs reshape the world of work.</p>
        </header>
        <div className="ha-fut-intro">
          <HxIcon name="info" />
          <span>
            These are forecasts, not job openings. Each profile explains the economic problem that could create demand, who would pay and why, the evidence behind it, the main uncertainties, and what happens if the demand never appears. Time horizons are forecasting windows, not appearance dates. No salaries, vacancy counts or demand percentages are given, because none exist yet.
          </span>
        </div>
        <div style={{ display: 'grid', gap: 10 }}>
          <nav className="rm-groups" aria-label="Classification">
            <Link className="chip" aria-current={!cls ? 'page' : undefined} href={href({ cls: '' })}>
              All classifications
            </Link>
            {(Object.keys(FUTURE_CLASS) as FutureClass[]).filter((k) => all.some((f) => f.classification === k)).map((k) => (
              <Link key={k} className="chip" aria-current={cls === k ? 'page' : undefined} href={href({ cls: k })} title={FUTURE_CLASS[k].text}>
                [{FUTURE_CLASS[k].label.toUpperCase()}]
              </Link>
            ))}
          </nav>
          <nav className="rm-groups" aria-label="Theme">
            <Link className="chip" aria-current={!theme ? 'page' : undefined} href={href({ theme: '' })}>
              All themes
            </Link>
            {themes.map((t) => (
              <Link key={t} className="chip" aria-current={theme === t ? 'page' : undefined} href={href({ theme: t })}>
                {t}
              </Link>
            ))}
          </nav>
        </div>
        <div>
          {HORIZONS.map((h) => {
            const items = list.filter((f) => f.horizon === h.key);
            return (
              <section key={h.key} className="ha-horizon" aria-label={h.label}>
                <div className="ha-horizon-k">
                  <b>{h.label}</b>
                  <span>{items.length ? `${items.length} candidate${items.length === 1 ? '' : 's'}` : 'None yet'}</span>
                </div>
                {items.length ? (
                  <div className="ha-futs">
                    {items.map((f) => (
                      <Link key={f.id} href={`/human-jobs/future/${f.id}`} className={`ha-fut${f.classification === 'speculative' ? ' speculative' : ''}`}>
                        <div className="ha-fut-meta">
                          <span className={`ha-pill${f.classification === 'speculative' ? ' spec' : ' ember'}`}>[{FUTURE_CLASS[f.classification as FutureClass].label.toUpperCase()}]</span>
                          <span className="ha-pill">Confidence: {f.confidence}</span>
                        </div>
                        <h3>{f.title}</h3>
                        <p>
                          {f.industry} · {f.theme}
                        </p>
                        <p>{f.profile.problem}</p>
                        <span className="hsk-chips hsk-xs" style={{ display: 'flex' }}>
                          {f.caps.filter((c) => c.importance === 'essential').slice(0, 3).map((c) => (
                            <span key={c.id} style={{ display: 'inline-flex', height: 22, padding: '0 8px', borderRadius: 999, background: 'var(--ember-soft)', color: '#a3360a', fontSize: '0.74rem', alignItems: 'center' }}>
                              {c.name}
                            </span>
                          ))}
                        </span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="ha-muted">No candidate in this window{cls || theme ? ' for these filters' : ''}.</p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </>
  );
}
