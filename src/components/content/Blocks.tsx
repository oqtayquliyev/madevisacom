// Renders article/landing content blocks: text, infographics (stat strips, bar charts, donuts, comparison tables,
// timelines), the prompt-box graphic and the interactive fee calculator. Server component; the interactive pieces
// are small client islands.
import Link from 'next/link';
import type { Block } from '@/lib/content/types.ts';
import { slugify } from '@/lib/content/types.ts';
import { feeText, type LiveFees } from '@/lib/content/fees.ts';
import { HIRE_ROLES } from '@/lib/content/hireRoles.ts';
import { Rich } from './Rich.tsx';
import { PromptBox } from './PromptBox.tsx';
import { FeeCompare } from './FeeCompare.tsx';

export function Blocks({ blocks, fees }: { blocks: Block[]; fees: LiveFees }) {
  const f = (s: string) => feeText(s, fees);
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} f={f} fees={fees} />
      ))}
    </>
  );
}

function BlockView({ b, f, fees }: { b: Block; f: (s: string) => string; fees: LiveFees }) {
  switch (b.t) {
    case 'p':
      return (
        <p>
          <Rich text={f(b.text)} />
        </p>
      );
    case 'h2':
      return <h2 id={b.id ?? slugify(b.text)}>{f(b.text)}</h2>;
    case 'h3':
      return <h3>{f(b.text)}</h3>;
    case 'list': {
      const items = b.items.map((x, i) => (
        <li key={i}>
          <Rich text={f(x)} />
        </li>
      ));
      return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case 'stats':
      return (
        <div className="ib-stats">
          {b.items.map((s) => (
            <div key={s.label}>
              <b>{f(s.value)}</b>
              <span>{f(s.label)}</span>
              {s.note ? <i>{f(s.note)}</i> : null}
            </div>
          ))}
        </div>
      );
    case 'bars': {
      const max = b.max ?? Math.max(...b.items.map((x) => x.value));
      return (
        <figure className="ib-bars">
          <figcaption>{f(b.title)}</figcaption>
          <ul>
            {b.items.map((x) => (
              <li key={x.label} className={x.highlight ? 'hl' : ''}>
                <span className="ib-bl">{f(x.label)}</span>
                <span className="ib-bt">
                  <span className="ib-bf" style={{ width: `${Math.max(2, (x.value / max) * 100)}%` }} />
                </span>
                <span className="ib-bv">
                  {x.value}
                  {b.unit ?? ''}
                  {x.note ? <i> {f(x.note)}</i> : null}
                </span>
              </li>
            ))}
          </ul>
          {b.note ? <p className="ib-note">{f(b.note)}</p> : null}
        </figure>
      );
    }
    case 'donut':
      return <Donut b={b} f={f} />;
    case 'compare':
      return (
        <figure className="ib-cmp">
          {b.title ? <figcaption>{f(b.title)}</figcaption> : null}
          <div className="ib-cmp-scroll">
            <table>
              <thead>
                <tr>
                  {b.columns.map((c, i) => (
                    <th key={c + i} className={i === b.highlight ? 'us' : ''} scope="col">
                      {f(c)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri}>
                    {r.map((c, ci) =>
                      ci === 0 ? (
                        <th key={ci} scope="row">
                          {f(c)}
                        </th>
                      ) : (
                        <td key={ci} className={`${ci === b.highlight ? 'us' : ''} ${/^(yes|✓)/i.test(c) ? 'yes' : /^(no|✗)/i.test(c) ? 'no' : ''}`}>
                          {f(c)}
                        </td>
                      ),
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {b.note ? <p className="ib-note">{f(b.note)}</p> : null}
        </figure>
      );
    case 'prompt':
      return (
        <div className="ib-prompt">
          <PromptBox role={b.role} context={b.context} questions={b.questions.map(f)} title={b.title} />
          {b.note ? <p className="ib-note">{f(b.note)}</p> : null}
        </div>
      );
    case 'callout':
      return (
        <aside className={`ib-call ib-${b.tone ?? 'info'}`}>
          <b>{f(b.title)}</b>
          <p>
            <Rich text={f(b.text)} />
          </p>
        </aside>
      );
    case 'steps':
      return (
        <ol className="ib-steps">
          {b.items.map((s, i) => (
            <li key={s.title}>
              <span className="ib-sn">{i + 1}</span>
              <b>{f(s.title)}</b>
              <p>
                <Rich text={f(s.text)} />
              </p>
            </li>
          ))}
        </ol>
      );
    case 'timeline':
      return (
        <ol className="ib-tl">
          {b.items.map((s) => (
            <li key={s.when + s.title}>
              <span className="ib-tw">{s.when}</span>
              <b>{f(s.title)}</b>
              <p>
                <Rich text={f(s.text)} />
              </p>
            </li>
          ))}
        </ol>
      );
    case 'split':
      return (
        <figure className="ib-split">
          {b.title ? <figcaption>{f(b.title)}</figcaption> : null}
          <div>
            <section className="ib-ai">
              <h4>{f(b.left.label)}</h4>
              <ul>
                {b.left.items.map((x) => (
                  <li key={x}>{f(x)}</li>
                ))}
              </ul>
            </section>
            <section className="ib-human">
              <h4>{f(b.right.label)}</h4>
              <ul>
                {b.right.items.map((x) => (
                  <li key={x}>{f(x)}</li>
                ))}
              </ul>
            </section>
          </div>
        </figure>
      );
    case 'feeCalc':
      return (
        <div className="ib-calc">
          <FeeCompare clientPct={fees.clientPct} proPct={fees.proPct} initial={b.budget} />
        </div>
      );
    case 'roleCards': {
      const roles = b.slugs.map((s) => HIRE_ROLES.find((r) => r.slug === s)).filter((r): r is (typeof HIRE_ROLES)[number] => Boolean(r));
      return (
        <ul className="ib-roles">
          {roles.map((r) => (
            <li key={r.slug}>
              <Link href={`/hire/${r.slug}`}>
                {r.emerging ? <span className="badge-new">New role</span> : null}
                <b>{r.title}</b>
                <span>{r.lead.split('. ')[0]}.</span>
                <i>Hire a {r.title} →</i>
              </Link>
            </li>
          ))}
        </ul>
      );
    }
    case 'cta':
      return (
        <aside className="ib-cta">
          <div>
            <b>{f(b.title)}</b>
            <p>{f(b.text)}</p>
          </div>
          <div className="ib-cta-btns">
            <Link className="btn btn-ink btn-lg" href={b.href}>
              {b.label}
            </Link>
            {b.secondary ? (
              <Link className="btn btn-lg" href={b.secondary.href}>
                {b.secondary.label}
              </Link>
            ) : null}
          </div>
        </aside>
      );
  }
}

function Donut({ b, f }: { b: Extract<Block, { t: 'donut' }>; f: (s: string) => string }) {
  const total = b.items.reduce((a, x) => a + x.value, 0) || 1;
  const R = 54;
  const C = 2 * Math.PI * R;
  let off = 0;
  return (
    <figure className="ib-donut">
      <figcaption>{f(b.title)}</figcaption>
      <div>
        <svg viewBox="0 0 140 140" width="180" height="180" role="img" aria-label={b.items.map((x) => `${x.label} ${Math.round((x.value / total) * 100)}%`).join(', ')}>
          <circle cx="70" cy="70" r={R} fill="none" stroke="#efeff1" strokeWidth="22" />
          {b.items.map((x) => {
            const len = (x.value / total) * C;
            const el = <circle key={x.label} cx="70" cy="70" r={R} fill="none" stroke={x.color} strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-off} transform="rotate(-90 70 70)" />;
            off += len;
            return el;
          })}
          {b.center ? (
            <text x="70" y="76" textAnchor="middle" fontSize="18" fontWeight="600" fill="#141416">
              {f(b.center)}
            </text>
          ) : null}
        </svg>
        <ul>
          {b.items.map((x) => (
            <li key={x.label}>
              <i style={{ background: x.color }} />
              <span>{f(x.label)}</span>
              <b>{Math.round((x.value / total) * 100)}%</b>
            </li>
          ))}
        </ul>
      </div>
      {b.note ? <p className="ib-note">{f(b.note)}</p> : null}
    </figure>
  );
}
