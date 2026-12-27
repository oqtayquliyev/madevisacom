import type { TakeRow } from '@/lib/takes.ts';
import { fixItems } from '@/lib/takes.ts';
import { AI_USE, ROLES, type RoleKey } from '@/lib/roles.ts';

const BASIS = { tested: 'Tested hands-on', mixed: 'Partly tested', opinion: 'Opinion' } as const;

export function TakeView({ take, role, showFlags = false }: { take: TakeRow; role: RoleKey; showFlags?: boolean }) {
  const r = ROLES[role];
  const fixes = fixItems(take.fixes);
  return (
    <div className="take">
      <div className="row spread" style={{ alignItems: 'flex-start' }}>
        <p className="strong grow">“{take.headline}”</p>
        {take.score !== null ? (
          <span className="score num" aria-label={`Score ${take.score} out of 10`}>
            {take.score}
            <span className="small muted">/10</span>
          </span>
        ) : null}
      </div>
      <div className="row row-wrap" style={{ ['--gap' as string]: '6px', marginTop: 6 }}>
        <span className={`pill ${take.basis === 'opinion' ? '' : 'pill-ok'}`}>{BASIS[take.basis]}</span>
        {take.evidence_image_id ? (
          <a className="pill" href={`/api/uploads/${take.evidence_image_id}`} target="_blank" rel="noopener noreferrer">
            Evidence screenshot
          </a>
        ) : null}
        {take.checklist ? <span className="pill pill-ok">Definition of done: {take.checklist.split(',').filter(Boolean).length} ticked</span> : null}
        {take.evidence_url ? (
          <a className="pill" href={take.evidence_url} target="_blank" rel="noopener noreferrer nofollow ugc">
            Evidence link
          </a>
        ) : null}
        <span className="pill">{take.ai_use === 'none' ? 'No AI used' : take.ai_use === 'editing' ? 'AI for editing only' : 'Human and AI'}</span>
        {showFlags && take.flags.includes('duplicate') ? <span className="pill pill-bad">Matches another take</span> : null}
        {showFlags && take.flags.includes('low_effort') ? <span className="pill pill-warn">Short take</span> : null}
      </div>
      {take.observations ? (
        <>
          <h4>First observations</h4>
          <p className="pre small">{take.observations}</p>
        </>
      ) : null}
      {take.ai_use === 'collab' && take.ai_note ? (
        <>
          <h4>{AI_USE.collab}</h4>
          <p className="pre small">{take.ai_note}</p>
        </>
      ) : null}
      {take.works ? (
        <>
          <h4>{r.form.works}</h4>
          <p className="pre small">{take.works}</p>
        </>
      ) : null}
      {fixes.length ? (
        <>
          <h4>{r.form.fixes}</h4>
          <ol className="small">
            {fixes.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ol>
        </>
      ) : null}
      {take.suggestion ? (
        <>
          <h4>{r.form.suggestion}</h4>
          <p className="pre small">{take.suggestion}</p>
        </>
      ) : null}
    </div>
  );
}
