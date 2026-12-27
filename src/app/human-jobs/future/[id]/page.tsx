import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { HxIcon } from '@/components/human/HxIcon.tsx';
import { CapTag } from '@/components/human/CapTag.tsx';
import { budget, getFuture } from '@/lib/human/store.ts';
import { FUTURE_CLASS, HORIZONS, type FutureClass } from '@/lib/human/futureSeed.ts';
import { IMPORTANCE } from '@/lib/human/families.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const f = await budget('future metadata', getFuture(id), 4000);
  if (!f) return { title: 'Future profession' };
  return { title: `${f.title} · Future profession (forecast)`, description: f.profile.why, alternates: { canonical: `/human-jobs/future/${id}` } };
}

export default async function FutureRole({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{2,90}$/.test(id)) notFound();
  const f = await budget('future profession', getFuture(id), 9000);
  if (f === null) return <HxSlow active="future" href={`/human-jobs/future/${id}`} />;
  if (!f || f.status === 'archived') notFound();
  const c = FUTURE_CLASS[f.classification as FutureClass];
  const p = f.profile;
  const block = (title: string, text: string, cls = '') => (
    <div className={cls}>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
  return (
    <>
      <div className="ha">
        <Link className="ha-back" href="/human-jobs/future">
          ← Jobs that don’t exist yet
        </Link>
        <header style={{ display: 'grid', gap: 10 }}>
          <div className="ha-fut-meta">
            <span className={`ha-pill${f.classification === 'speculative' ? ' spec' : ' ember'}`}>[{c.label.toUpperCase()}]</span>
            <span className="ha-pill">Earliest plausible window: {HORIZONS.find((h) => h.key === f.horizon)?.label}</span>
            <span className="ha-pill">Forecast confidence: {f.confidence}</span>
            {f.status !== 'published' ? <span className="ha-pill down">Draft</span> : null}
          </div>
          <h1 className="ha-h1" style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.4rem)', maxWidth: 'none' }}>
            {f.title}
          </h1>
          <p className="ha-muted" style={{ margin: 0 }}>
            Proposed job title · {f.industry} · {f.theme}
          </p>
          <p className="ha-specbar">
            <HxIcon name="telescope" size={16} />
            <span>
              <b>{c.label}:</b> {c.text} This is not a current job opening.
            </span>
          </p>
        </header>
        <div className="ha-prof">
          {block('Why the role could emerge', p.why, 'wide')}
          {block('New economic problem creating demand', p.problem)}
          {block('Who would hire this professional', p.hirers)}
          {block('What the professional would actually do', p.work, 'wide')}
          {block('What AI and automation would perform', p.aiDoes)}
          {block('What human responsibilities remain', p.humanOwns)}
          {block('Why the organisation would pay for this work', p.whyPay, 'wide')}
          {block('Required skills', p.skills)}
          {block('Possible career entry path', p.entry)}
        </div>
        <section>
          <h2 className="ha-h2" style={{ marginBottom: 10 }}>
            Human capabilities required
          </h2>
          <div className="ha-box ha-capimp">
            {(['essential', 'valuable', 'complementary'] as const).map((imp) =>
              f.caps.some((x) => x.importance === imp) ? (
                <div key={imp} className="ha-capimp-row">
                  <span className={`ha-imp ${imp}`}>{IMPORTANCE[imp].label}</span>
                  <div className="ha-taglist">
                    {f.caps.filter((x) => x.importance === imp).map((x) => (
                      <CapTag key={x.id} id={x.id} name={x.name} importance={imp} />
                    ))}
                  </div>
                </div>
              ) : null,
            )}
          </div>
          <p style={{ marginTop: 10 }}>
            <Link className="ha-link" href={`/human-jobs/discover?c=${f.caps.map((x) => x.id).join(',')}&step=4`}>
              Existing roles that need the same capabilities today
            </Link>
          </p>
        </section>
        <div className="ha-prof">
          {block('Evidence supporting the prediction', p.evidence, 'wide')}
          {block('Major uncertainties', p.uncertainties, 'risk')}
          {block('Alternative outcome if the demand never materialises', p.alternative, 'risk')}
        </div>
        <section className="ha-box">
          <h3 className="ha-h3">Sources</h3>
          <ul className="ha-sources">
            {f.sourceRows.map((s) => (
              <li key={s.id}>
                <b>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}</b>
                <span>
                  {s.publisher} · Published {s.published} · {s.geography} · {s.evidence_type} · Last reviewed {s.reviewed_at}
                </span>
                {s.note ? <span>{s.note}</span> : null}
              </li>
            ))}
          </ul>
          <p className="ha-muted" style={{ fontSize: '0.8rem', marginBottom: 0 }}>
            Sources support the underlying developments (regulation, technology, demographics). They do not establish demand for this title. Profile last reviewed {f.reviewed_at}.
          </p>
        </section>
      </div>
    </>
  );
}
