import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { HxIcon } from '@/components/human/HxIcon.tsx';
import { budget, capabilityDetail, getSources } from '@/lib/human/store.ts';
import { IMPORTANCE } from '@/lib/human/families.ts';
import { CLASS_LABEL, OUTLOOK_LABEL } from '@/lib/human/mapping.ts';
import { FUTURE_CLASS, HORIZONS, type FutureClass } from '@/lib/human/futureSeed.ts';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const d = await budget('capability metadata', capabilityDetail(id), 4000);
  if (!d) return { title: 'Human capability' };
  return { title: `${d.cap.name} · Human capability`, description: d.cap.definition, alternates: { canonical: `/human-jobs/capabilities/${id}` } };
}

// Family-level evidence: where the case for human involvement is grounded.
const FAMILY_SOURCES: Record<string, string[]> = {
  'accountability-and-responsibility': ['eu-ai-act', 'nist-ai-rmf', 'iso-42001'],
  'investigation-and-verification': ['c2pa', 'eu-ai-act', 'onet'],
  'judgment-and-ethics': ['gdpr-art22', 'nist-ai-rmf', 'wef-foj-2025'],
  'physical-intervention-and-dexterity': ['ifr-world-robotics', 'onet', 'ilo-wp96'],
  'real-world-consequence-management': ['ntsb-hwy18mh010', 'eu-ai-act', 'onet'],
};

export default async function CapabilityPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-z0-9-]{2,80}$/.test(id)) notFound();
  const d = await budget('capability page', capabilityDetail(id), 9000);
  if (d === null) return <HxSlow active="capabilities" href={`/human-jobs/capabilities/${id}`} />;
  if (!d) notFound();
  const { cap, family, basis } = d;
  const sources = (await budget('capability sources', getSources(FAMILY_SOURCES[family.id] ?? ['wef-foj-2025', 'onet', 'ilo-wp96']), 3000)) ?? [];
  const seen = new Set<string>();
  const roles = d.roles.filter((r) => (seen.has(r.title) ? false : (seen.add(r.title), true)));
  const by = (imp: string) => roles.filter((r) => r.importance === imp);
  return (
    <>
      <div className="ha">
        <Link className="ha-back" href={`/human-jobs/capabilities?f=${family.id}`}>
          ← {family.name}
        </Link>
        <header className="ha-dhead">
          <span className="ha-fico" style={{ ['--fc' as string]: family.color }}>
            <HxIcon name={family.icon} />
          </span>
          <div style={{ flex: 1 }}>
            <p className="ha-eyebrow" style={{ color: family.color }}>{family.name}</p>
            <h1 className="ha-h1" style={{ fontSize: 'clamp(1.7rem, 3.4vw, 2.4rem)', maxWidth: 'none' }}>{cap.name}</h1>
            <p className="ha-lead">{cap.definition}</p>
            <div className="ha-ctas" style={{ marginTop: 14 }}>
              <Link className="btn btn-ink" href={`/human-jobs/capabilities?c=${cap.id}`}>
                <HxIcon name="plus" size={15} /> Add to my selection
              </Link>
              <Link className="btn" href={`/human-jobs/roles?c=${cap.id}`}>
                All roles that need it
              </Link>
            </div>
          </div>
        </header>

        <div className="ha-trio">
          <div>
            <h3>
              <HxIcon name="sparkles" size={14} /> Why it creates human value
            </h3>
            <p>{cap.why_value || family.why}</p>
          </div>
          <div>
            <h3>
              <HxIcon name="bot" size={14} /> Where AI can assist
            </h3>
            <p>{cap.ai_assist || `${basis.ai} ${family.ai_assist}`}</p>
          </div>
          <div className="ha-human">
            <h3>
              <HxIcon name="user" size={14} /> Where human involvement remains important
            </h3>
            <p>{cap.human_remains || `${basis.human} ${family.human_remains}`}</p>
          </div>
        </div>
        <p className="ha-specbar" style={{ background: '#fff', borderColor: 'var(--line-2)', color: 'var(--ink-2)', borderStyle: 'solid' }}>
          <HxIcon name="info" size={16} />
          <span>
            <b>{basis.label}.</b> This describes why people stay involved. It does not mean AI cannot do any part of it.
          </span>
        </p>

        <div className="ha-two">
          <section>
            <div className="ha-sec-head">
              <div>
                <h2 className="ha-h2">Professions where it matters</h2>
                <p>
                  {roles.length} role{roles.length === 1 ? '' : 's'} in the database, by how central the capability is.
                </p>
              </div>
            </div>
            {!roles.length ? <div className="ha-empty">No role in the database is mapped to this capability yet.</div> : null}
            {(['essential', 'valuable', 'complementary'] as const).map((imp) =>
              by(imp).length ? (
                <div key={imp} style={{ marginBottom: 16 }}>
                  <p className={`ha-imp ${imp}`} style={{ marginBottom: 8 }}>
                    {IMPORTANCE[imp].label} · {by(imp).length}
                  </p>
                  <ul className="ha-mini-roles">
                    {by(imp).slice(0, 12).map((r) => (
                      <li key={r.id}>
                        <Link href={`/human-jobs?role=${r.id}`} title={r.explanation}>
                          <b>{r.title}</b>
                          <span>
                            {r.industry} · {OUTLOOK_LABEL[r.outlook]}
                            {r.classification !== 'existing' ? ` · ${CLASS_LABEL[r.classification]}` : ''}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null,
            )}
            {d.indicators.length ? (
              <div className="ha-box" style={{ marginTop: 18 }}>
                <h3 className="ha-h3">Observable behavioral indicators</h3>
                <ul className="ha-why" style={{ marginBottom: 0 }}>
                  {d.indicators.map((ind, i) => (
                    <li key={i}>
                      <HxIcon name="check" size={13} />
                      <span>{ind}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {d.examples.length ? (
              <>
                <h3 className="ha-h3" style={{ margin: '18px 0 8px' }}>
                  In practice
                </h3>
                <ul className="ha-why">
                  {d.examples.map((e) => (
                    <li key={e.id}>
                      <HxIcon name="check" size={13} />
                      <span>
                        <b>{e.role}:</b> {e.text}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>
          <aside style={{ display: 'grid', gap: 14 }}>
            <div className="ha-box">
              <h3 className="ha-h3">Research profile</h3>
              <p className="ha-muted" style={{ marginTop: 4, fontSize: '0.84rem' }}>
                AI exposure: <b style={{ color: 'var(--ink)' }}>{d.aiExposure}</b> · Typical importance:{' '}
                <b style={{ color: 'var(--ink)', textTransform: 'capitalize' }}>{d.importanceTier}</b>
              </p>
              {d.assessmentMethods.length ? (
                <>
                  <p style={{ fontSize: '0.78rem', fontWeight: 600, margin: '10px 0 4px', color: 'var(--ink)' }}>How to assess</p>
                  <ul className="ha-why" style={{ margin: 0 }}>
                    {d.assessmentMethods.map((m, i) => (
                      <li key={i}>
                        <HxIcon name="check" size={12} />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                  <Link href="/assessments" className="btn btn-sm" style={{ marginTop: 10 }}>
                    Measure in Assessments Lab →
                  </Link>
                </>
              ) : null}
              {d.developmentMethods.length ? (
                <>
                  <p style={{ fontSize: '0.78rem', fontWeight: 600, margin: '14px 0 4px', color: 'var(--ink)' }}>How to develop</p>
                  <ul className="ha-why" style={{ margin: 0 }}>
                    {d.developmentMethods.map((m, i) => (
                      <li key={i}>
                        <HxIcon name="sparkles" size={12} />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </>
              ) : null}
            </div>
            {d.industries.length ? (
              <div className="ha-box">
                <h3 className="ha-h3">Relevant industries</h3>
                <div className="ha-taglist">
                  {d.industries.map((i) => (
                    <span key={i} className="ha-pill">
                      {i}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}
            {d.related.length || d.sameFamily.length ? (
              <div className="ha-box">
                <h3 className="ha-h3">Related capabilities</h3>
                <p className="ha-muted" style={{ marginTop: 0 }}>Connected in the taxonomy and co-occurring roles.</p>
                <div className="ha-taglist">
                  {[...d.related, ...d.sameFamily].slice(0, 12).map((r) => (
                    <Link key={r.id} className="ha-tag" href={`/human-jobs/capabilities/${r.id}`}>
                      {r.name}
                    </Link>
                  ))}
                </div>
              </div>
            ) : null}
            {d.futures.length ? (
              <div className="ha-box">
                <h3 className="ha-h3">In future professions</h3>
                <ul className="ha-minis">
                  {d.futures.map((f) => (
                    <li key={f.id}>
                      <Link href={`/human-jobs/future/${f.id}`}>
                        <b>{f.title}</b>
                        <span>
                          {FUTURE_CLASS[f.classification as FutureClass]?.label} · {HORIZONS.find((h) => h.key === f.horizon)?.label}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="ha-box">
              <h3 className="ha-h3">Evidence and references</h3>
              <ul className="ha-sources">
                {sources.map((s) => (
                  <li key={s.id}>
                    <b>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}</b>
                    <span>
                      {s.publisher} · {s.published} · {s.geography} · {s.evidence_type}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="ha-muted" style={{ fontSize: '0.78rem', marginBottom: 0 }}>
                Role mappings come from the MadeVisa role research records. See the <Link className="ha-link" href="/human-jobs/methodology">methodology</Link>.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </>
  );
}
