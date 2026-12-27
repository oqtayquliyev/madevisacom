import type { Metadata } from 'next';
import Link from 'next/link';
import { HxSlow } from '@/components/human/HxSlow.tsx';
import { adminCounts, allSources, budget, hxIndex } from '@/lib/human/store.ts';
import { BASIS, IMPORTANCE } from '@/lib/human/families.ts';
import { FUTURE_CLASS } from '@/lib/human/futureSeed.ts';

export const metadata: Metadata = { title: 'Methodology · Human Advantage Explorer', alternates: { canonical: '/human-jobs/methodology' } };
export const dynamic = 'force-dynamic';

export default async function Methodology() {
  const data = await budget('methodology', Promise.all([allSources(), adminCounts(), hxIndex()]));
  if (!data) return <HxSlow active="methodology" href="/human-jobs/methodology" />;
  const [sources, counts, idx] = data;
  return (
    <>
      <div className="ha" style={{ maxWidth: 880 }}>
        <header>
          <p className="ha-eyebrow">Methodology</p>
          <h1 className="ha-h2" style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)' }}>
            How the Human Advantage Explorer works
          </h1>
          <p className="ha-lead" style={{ fontSize: '0.98rem' }}>
            What the data is, where it comes from, how matching ranks roles, and what it cannot tell you.
          </p>
        </header>

        <section className="ha-box">
          <h2 className="ha-h3">What kind of information you are looking at</h2>
          <ul className="ha-why" style={{ marginTop: 8 }}>
            {[
              ['Existing occupational facts', 'Job titles, typical tasks and levels, drawn from official occupational data (such as O*NET) and employer practice.'],
              ['Observed employer demand', 'Shown as “employer evidence” (strong, moderate, weak, none found). It records whether hiring is visible, not how much.'],
              ['Evidence-based forecasts', 'Outlook, AI exposure and timelines for each role, synthesised from the sources below. Labelled as forecasts.'],
              ['Researcher interpretations', 'Capability mappings and explanations written for this database. They are judgments that can be wrong and are open to correction.'],
              ['Speculative scenarios', 'Future professions and the “2035 and beyond” view. Always labelled, kept separate from established occupations.'],
            ].map(([t, d]) => (
              <li key={t}>
                <span aria-hidden="true">•</span>
                <span>
                  <b>{t}.</b> {d}
                </span>
              </li>
            ))}
          </ul>
          <p className="ha-muted" style={{ marginBottom: 0 }}>MadeVisa does not publish vacancy counts, salaries, employment growth figures or demand percentages for any role here.</p>
        </section>

        <section>
          <h2 className="ha-h2" style={{ marginBottom: 8 }}>The capability taxonomy</h2>
          <p>
            {idx.list.length} individual capabilities in {idx.families.length} families. It starts from a 545-item research list, merges duplicate wordings into one record, and adds industry capabilities for sectors the list did not cover (real estate, journalism, sport, faith and spiritual care, AI oversight, veterinary care, and frontier operations). {counts.unmapped} capabilities are not yet linked to any role; they still appear in search and on their own pages.
          </p>
          <p>Each capability is classified by the main reason people stay involved. This is deliberately not a claim that AI cannot do it:</p>
          <div className="ha-scroll">
            <table className="ha-matrix">
              <tbody>
                {Object.values(BASIS).map((b) => (
                  <tr key={b.label}>
                    <td style={{ fontWeight: 600, width: 220 }}>{b.label}</td>
                    <td>
                      {b.ai} {b.human}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="ha-h2" style={{ marginBottom: 8 }}>How roles are linked to capabilities</h2>
          <p>
            Each role has weighted links to the capabilities it needs ({counts.links.toLocaleString('en-US')} links in total, {counts.curated} curated by an editor). Every link has an importance, an explanation and an evidence type:
          </p>
          <ul className="ha-why">
            {Object.values(IMPORTANCE).map((i) => (
              <li key={i.label}>
                <span aria-hidden="true">•</span>
                <span>
                  <b>{i.label}</b> (weight {i.weight}). {i.text}
                </span>
              </li>
            ))}
          </ul>
          <p>
            <b>Research record:</b> the human strengths recorded for each role in the role research database, mapped to the taxonomy. The first two are essential, the next two highly valuable. <b>Responsibilities match:</b> industry capabilities whose wording matches the role’s described responsibilities. <b>Text match:</b> cross-industry capabilities that strongly match what the professional owns or checks (complementary only). Editors can add, change or remove any link in the admin area; curated links are never overwritten by a data refresh.
          </p>
        </section>

        <section id="matching" style={{ scrollMarginTop: 80 }}>
          <h2 className="ha-h2" style={{ marginBottom: 8 }}>How matching works</h2>
          <ol style={{ paddingLeft: 20, display: 'grid', gap: 6 }}>
            <li><b>Centrality.</b> Each selected capability scores the role’s weight for it (essential 3, highly valuable 2, complementary 1).</li>
            <li><b>Combination.</b> The total is multiplied by the share of your selection the role needs. A role that needs four of your six capabilities ranks above one that needs one of them, even if that one is essential. Roles with none of your capabilities are not shown.</li>
            <li><b>Core coverage.</b> A bonus when your selection covers much of the role’s essential core.</li>
            <li><b>Related strength.</b> A small credit when the role relies on a different capability from the same family.</li>
            <li><b>Your settings.</b> Working environment and career preferences raise or lower a role; they never hide it.</li>
            <li><b>Outlook and evidence.</b> Small adjustments for employment outlook, employer evidence and automation exposure.</li>
          </ol>
          <p>
            Results are labelled <b>strong</b>, <b>good</b> or <b>partial</b> by how many of your capabilities the role needs and whether any is essential. There is no percentage score. It is a relevance ranking for exploring careers, not a psychological assessment and not a prediction of success.
          </p>
        </section>

        <section id="industry" style={{ scrollMarginTop: 80 }}>
          <h2 className="ha-h2" style={{ marginBottom: 8 }}>Industry comparison</h2>
          <p>
            Each role gets 0–3 levels for human responsibility (accountability, judgment and consequence families), interpersonal intensity (emotional, trust and communication) and physical intervention, from the weights of its capability links. Industry figures are averages across their roles. Exposure and outlook shares come from the role forecasts.
          </p>
        </section>

        <section>
          <h2 className="ha-h2" style={{ marginBottom: 8 }}>Role and future classifications</h2>
          <ul className="ha-why">
            {Object.values(FUTURE_CLASS).map((c) => (
              <li key={c.label}>
                <span aria-hidden="true">•</span>
                <span>
                  <b>[{c.label.toUpperCase()}]</b> {c.text}
                </span>
              </li>
            ))}
          </ul>
          <p>Future time horizons are forecasting windows, not guaranteed appearance dates. Every future profile states its evidence, major uncertainties and the alternative outcome if the demand never appears.</p>
        </section>

        <section>
          <h2 className="ha-h2" style={{ marginBottom: 8 }}>Sources</h2>
          <p className="ha-muted">Each source records publisher, publication date, geography, evidence type and the date it was last reviewed for this database. Where a link is missing, the address was not confirmed for this release; search by title.</p>
          <ul className="ha-sources">
            {sources.map((s) => (
              <li key={s.id}>
                <b>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.title}</a> : s.title}</b>
                <span>
                  {s.publisher} · {s.published} · {s.geography} · {s.evidence_type} · Reviewed {s.reviewed_at}
                </span>
                <span>{s.note}</span>
              </li>
            ))}
          </ul>
        </section>
        <p className="ha-muted">
          Found something wrong? <Link className="ha-link" href="/contact">Tell us</Link>. Corrections are applied by editors and recorded in the database.
        </p>
      </div>
    </>
  );
}
