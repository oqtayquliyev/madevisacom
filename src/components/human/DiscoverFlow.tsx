'use client';
// Discover Your Fit: five short steps, live results the whole way. State in the URL (?c=&env=&prefs=&step=),
// saved to the account when signed in.
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { HxIcon } from './HxIcon.tsx';
import { CapSearch, type CapPick } from './CapSearch.tsx';

export interface Shortcut {
  key: string;
  label: string;
  icon: string;
  color: string;
  caps: string[];
}
interface Opt {
  key: string;
  label: string;
}
interface RoleR {
  id: number;
  title: string;
  industry: string;
  group: string;
  level: string;
  cls: string;
  outlook: string;
  outlookKey: string;
  exposure: string;
  remote: boolean;
  strength: 'strong' | 'good' | 'partial';
  strengthLabel: string;
  summary: string;
  owns: string;
  alsoIn: string[];
  direct: { id: string; name: string; importance: string; importanceKey: string; why: string }[];
  related: { id: string; name: string }[];
  envHits: string[];
  prefHits: string[];
  prefMisses: string[];
}
interface Result {
  total: number;
  results: RoleR[];
  unexpected: RoleR[];
  develop: { capabilityId: string; name: string }[];
  futures: { id: string; title: string; industry: string; cls: string; horizon: string; confidence: string; summary: string }[];
}

const STEPS = ['Strengths', 'Environment', 'Preferences', 'Matches', 'Possibilities'];

export function DiscoverFlow({ shortcuts, envs, prefs, initial, names, signedIn }: { shortcuts: Shortcut[]; envs: Opt[]; prefs: Opt[]; initial: { caps: string[]; env: string[]; prefs: string[]; step: number }; names: Record<string, string>; signedIn: boolean }) {
  const [step, setStep] = useState(initial.step);
  const [caps, setCaps] = useState<string[]>(initial.caps);
  const [label, setLabel] = useState<Record<string, string>>(names);
  const [env, setEnv] = useState<string[]>(initial.env);
  const [pref, setPref] = useState<string[]>(initial.prefs);
  const [res, setRes] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');
  const [saved, setSaved] = useState('');

  const add = (ids: string[], names?: Record<string, string>) => {
    if (names) setLabel((l) => ({ ...l, ...names }));
    setCaps((c) => [...c, ...ids.filter((i) => !c.includes(i))].slice(0, 15));
  };
  const remove = (id: string) => setCaps((c) => c.filter((x) => x !== id));
  const toggleShortcut = (s: Shortcut) => {
    const on = s.caps.every((c) => caps.includes(c));
    if (on) setCaps((c) => c.filter((x) => !s.caps.includes(x)));
    else add(s.caps);
  };
  const flip = (list: string[], set: (v: string[]) => void, k: string) => set(list.includes(k) ? list.filter((x) => x !== k) : [...list, k]);
  // onsite and remote exclude each other
  const flipPref = (k: string) => {
    let n = pref.includes(k) ? pref.filter((x) => x !== k) : [...pref, k];
    if (k === 'remote' && n.includes('remote')) n = n.filter((x) => x !== 'onsite');
    if (k === 'onsite' && n.includes('onsite')) n = n.filter((x) => x !== 'remote');
    if (k === 'entry' && n.includes('entry')) n = n.filter((x) => x !== 'experienced');
    if (k === 'experienced' && n.includes('experienced')) n = n.filter((x) => x !== 'entry');
    setPref(n);
  };

  useEffect(() => {
    const p = new URLSearchParams();
    if (caps.length) p.set('c', caps.join(','));
    if (env.length) p.set('env', env.join(','));
    if (pref.length) p.set('prefs', pref.join(','));
    if (step) p.set('step', String(step + 1));
    window.history.replaceState(null, '', `/human-jobs/discover${p.toString() ? `?${p}` : ''}`);
  }, [caps, env, pref, step]);

  useEffect(() => {
    if (!caps.length) {
      setRes(null);
      return;
    }
    let live = true;
    setLoading(true);
    setErr('');
    const t = setTimeout(() => {
      fetch(`/api/human/match?c=${caps.join(',')}&env=${env.join(',')}&prefs=${pref.join(',')}&limit=30`)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error())))
        .then((j: Result) => {
          if (!live) return;
          setRes(j);
          const n: Record<string, string> = {};
          for (const r of [...j.results, ...j.unexpected]) for (const d of r.direct) n[d.id] = d.name;
          setLabel((l) => ({ ...n, ...l }));
        })
        .catch(() => live && setErr('Could not load matches. Try again.'))
        .finally(() => live && setLoading(false));
    }, 220);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [caps, env, pref]);

  // names for capabilities added by shortcuts
  useEffect(() => {
    const missing = caps.filter((c) => !label[c]);
    if (!missing.length) return;
    fetch(`/api/human/capabilities?ids=${missing.join(',')}`)
      .then((r) => r.json())
      .then((j: { items: CapPick[] }) => setLabel((l) => ({ ...l, ...Object.fromEntries(j.items.map((i) => [i.id, i.name])) })))
      .catch(() => undefined);
  }, [caps, label]);

  const save = async () => {
    setSaved('Saving…');
    const r = await fetch('/api/human/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ caps, env, prefs: pref }) }).catch(() => null);
    setSaved(r && r.ok ? 'Saved to your account.' : 'Could not save. Try again.');
  };

  const groups = useMemo(() => {
    const r = res?.results ?? [];
    return {
      existing: r.filter((x) => x.cls === 'Existing role').slice(0, 6),
      evolved: r.filter((x) => x.cls === 'Evolved role').slice(0, 6),
      emerging: r.filter((x) => x.cls === 'Emerging role' || x.cls === 'New role').slice(0, 6),
      industries: [...r.reduce((m, x) => m.set(x.industry, (m.get(x.industry) ?? 0) + 1), new Map<string, number>()).entries()].sort((a, b) => b[1] - a[1]).slice(0, 8),
    };
  }, [res]);

  const best = res?.results[0];
  const next = () => setStep((s) => Math.min(4, s + 1));

  const live = (
    <aside className="ha-sel" aria-live="polite" style={{ position: 'sticky', top: 72 }}>
      <div className="ha-sel-top">
        <h2 style={{ margin: 0 }}>Live matches</h2>
        {loading ? <span className="ha-muted">Updating…</span> : null}
      </div>
      {!caps.length ? <p className="ha-sel-empty">Pick a few strengths to see matching professions.</p> : null}
      {err ? <p className="ha-error">{err}</p> : null}
      {res ? (
        <>
          <div className="ha-sel-count">
            <div>
              <b>{caps.length}</b>
              <span>capabilities</span>
            </div>
            <div>
              <b>{res.total}</b>
              <span>matching roles</span>
            </div>
            <div>
              <b>{res.futures.length}</b>
              <span>future jobs</span>
            </div>
          </div>
          <ul className="ha-minis">
            {res.results.slice(0, 5).map((r) => (
              <li key={r.id}>
                <Link href={`/human-jobs?role=${r.id}`}>
                  <b>{r.title}</b>
                  <span>
                    {r.strengthLabel} · {r.industry}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {!res.results.length ? <p className="ha-sel-empty">No role relies on this combination yet. Remove one capability or add a related one.</p> : null}
        </>
      ) : null}
    </aside>
  );

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <ol className="ha-steps" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button type="button" aria-current={i === step ? 'step' : undefined} className={i < step ? 'done' : ''} onClick={() => setStep(i)}>
              <span>{i < step ? <HxIcon name="check" size={12} /> : i + 1}</span>
              {s}
            </button>
          </li>
        ))}
      </ol>

      {step < 3 ? (
        <div className="ha-disc">
          <div style={{ display: 'grid', gap: 16 }}>
            {step === 0 ? (
              <>
                <div>
                  <h2 className="ha-h2">Select your strongest capabilities</h2>
                  <p className="ha-muted">Start with a shortcut, then fine-tune with any of the 570+ capabilities.</p>
                </div>
                <div className="ha-shortcuts">
                  {shortcuts.map((s) => (
                    <button key={s.key} type="button" className="ha-shortcut" aria-pressed={s.caps.every((c) => caps.includes(c))} onClick={() => toggleShortcut(s)}>
                      <span className="ha-fico" style={{ ['--fc' as string]: s.color }}>
                        <HxIcon name={s.icon} size={16} />
                      </span>
                      {s.label}
                    </button>
                  ))}
                </div>
                <CapSearch onPick={(c) => add([c.id], { [c.id]: c.name })} exclude={caps} disabled={caps.length >= 15} />
                {caps.length ? (
                  <ul className="ha-sel-list" aria-label="Selected capabilities">
                    {caps.map((c) => (
                      <li key={c}>
                        {label[c] ?? c}
                        <button type="button" onClick={() => remove(c)} aria-label={`Remove ${label[c] ?? c}`}>
                          <HxIcon name="x" size={12} />
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </>
            ) : null}
            {step === 1 ? (
              <>
                <div>
                  <h2 className="ha-h2">Where do you like to work?</h2>
                  <p className="ha-muted">Optional. Roles that fit these settings move up; nothing is hidden.</p>
                </div>
                <div className="ha-opts">
                  {envs.map((o) => (
                    <button key={o.key} type="button" className="ha-opt" aria-pressed={env.includes(o.key)} onClick={() => flip(env, setEnv, o.key)}>
                      {env.includes(o.key) ? <HxIcon name="check" size={14} /> : null}
                      {o.label}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            {step === 2 ? (
              <>
                <div>
                  <h2 className="ha-h2">Career preferences</h2>
                  <p className="ha-muted">Optional. Working hours and hybrid arrangements are not in the role data yet, so they are not offered here.</p>
                </div>
                <div className="ha-opts">
                  {prefs.map((o) => (
                    <button key={o.key} type="button" className="ha-opt" aria-pressed={pref.includes(o.key)} onClick={() => flipPref(o.key)}>
                      {pref.includes(o.key) ? <HxIcon name="check" size={14} /> : null}
                      {o.label}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            <div className="row" style={{ gap: 10, display: 'flex', flexWrap: 'wrap' }}>
              {step > 0 ? (
                <button type="button" className="btn" onClick={() => setStep((s) => s - 1)}>
                  Back
                </button>
              ) : null}
              <button type="button" className="btn btn-ink" onClick={next} disabled={!caps.length}>
                {step === 2 ? 'See my matches' : 'Continue'} <HxIcon name="arrowRight" size={15} />
              </button>
              {step > 0 ? (
                <button type="button" className="btn btn-ghost" onClick={() => setStep(3)} disabled={!caps.length}>
                  Skip to matches
                </button>
              ) : null}
            </div>
          </div>
          {live}
        </div>
      ) : null}

      {step >= 3 ? (
        <div style={{ display: 'grid', gap: 18 }}>
          <div className="ha-sec-head">
            <div>
              <h2 className="ha-h2">{step === 3 ? 'Matching professions' : 'Your career possibilities'}</h2>
              <p>
                Ranked by how central your {caps.length} capabilities are to each role, whether the role needs them together, your settings, and the employment outlook.{' '}
                <Link className="ha-link" href="/human-jobs/methodology#matching">
                  How matching works
                </Link>
              </p>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm" onClick={() => setStep(0)}>
                Change capabilities
              </button>
              {signedIn ? (
                <button type="button" className="btn btn-sm" onClick={save}>
                  <HxIcon name="bookmark" size={14} /> Save profile
                </button>
              ) : (
                <Link className="btn btn-sm" href={`/login?next=${encodeURIComponent(`/human-jobs/discover?c=${caps.join(',')}&step=4`)}`}>
                  Sign in to save
                </Link>
              )}
            </div>
          </div>
          {saved ? <p className="ha-muted" role="status">{saved}</p> : null}
          <div className="ha-taglist" aria-label="Your capabilities">
            {caps.map((c) => (
              <span key={c} className="ha-pill ember">
                {label[c] ?? c}
              </span>
            ))}
            {env.map((e) => (
              <span key={e} className="ha-pill">{envs.find((x) => x.key === e)?.label}</span>
            ))}
            {pref.map((p) => (
              <span key={p} className="ha-pill">{prefs.find((x) => x.key === p)?.label}</span>
            ))}
          </div>
          {err ? <p className="ha-error">{err}</p> : null}
          {loading && !res ? <div className="ha-skel" /> : null}
          {res && !res.results.length ? <div className="ha-empty">No role in the database relies on this combination yet. Go back and remove a capability, or add a related one.</div> : null}

          {step === 3 && res && best ? (
            <>
              <RoleCard r={best} best label={label} envs={envs} prefs={prefs} />
              <div className="ha-results">
                {res.results.slice(1, 12).map((r) => (
                  <RoleCard key={r.id} r={r} label={label} envs={envs} prefs={prefs} />
                ))}
              </div>
              {res.unexpected.length ? (
                <section>
                  <div className="ha-sec-head">
                    <div>
                      <h3 className="ha-h3">Options you may not have considered</h3>
                      <p>Strong fits from industries outside your top results.</p>
                    </div>
                  </div>
                  <div className="ha-results">
                    {res.unexpected.map((r) => (
                      <RoleCard key={r.id} r={r} label={label} envs={envs} prefs={prefs} />
                    ))}
                  </div>
                </section>
              ) : null}
              <div>
                <button type="button" className="btn btn-ink" onClick={() => setStep(4)}>
                  Explore your career possibilities <HxIcon name="arrowRight" size={15} />
                </button>
              </div>
            </>
          ) : null}

          {step === 4 && res && res.results.length ? (
            <div style={{ display: 'grid', gap: 22 }}>
              <Group title="Best matching existing professions" items={groups.existing} />
              <Group title="Evolving professions" note="Existing jobs taking on substantially different responsibilities." items={groups.evolved} />
              <Group title="Emerging specializations" note="Early hiring evidence or a growing specialization." items={groups.emerging} />
              <section>
                <div className="ha-sec-head">
                  <div>
                    <h3 className="ha-h3">Speculative future professions</h3>
                    <p>Forecasts, not job openings.</p>
                  </div>
                  <Link className="ha-link" href="/human-jobs/future">
                    All future jobs
                  </Link>
                </div>
                {res.futures.length ? (
                  <div className="ha-futs">
                    {res.futures.map((f) => (
                      <Link key={f.id} href={`/human-jobs/future/${f.id}`} className={`ha-fut${f.cls === 'Speculative' ? ' speculative' : ''}`}>
                        <div className="ha-fut-meta">
                          <span className="ha-pill spec">{f.cls}</span>
                          <span className="ha-pill">{f.horizon}</span>
                        </div>
                        <h3>{f.title}</h3>
                        <p>
                          {f.industry} · {f.summary}
                        </p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="ha-muted">No forecast profession relies on these capabilities.</p>
                )}
              </section>
              <div className="ha-two">
                <section className="ha-box">
                  <h3 className="ha-h3">Relevant industries</h3>
                  <ul className="ha-why" style={{ marginTop: 6 }}>
                    {groups.industries.map(([n, c]) => (
                      <li key={n}>
                        <HxIcon name="briefcase" size={13} />
                        <span>
                          <b>{n}</b> · {c} matching role{c === 1 ? '' : 's'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section className="ha-box">
                  <h3 className="ha-h3">Capabilities to develop</h3>
                  <p className="ha-muted" style={{ marginTop: 0 }}>They recur in your best matches. Add one to see how results change.</p>
                  <div className="ha-develop">
                    {res.develop.map((d) => (
                      <button key={d.capabilityId} type="button" onClick={() => add([d.capabilityId], { [d.capabilityId]: d.name })}>
                        <HxIcon name="plus" size={13} /> {d.name}
                      </button>
                    ))}
                  </div>
                </section>
              </div>
              {best ? (
                <section className="ha-box">
                  <h3 className="ha-h3">Potential transition paths</h3>
                  <p className="ha-muted" style={{ marginTop: 0 }}>Compare your strongest matches side by side to see what transfers and what you would need to build.</p>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <Link className="btn btn-sm" href={`/human-jobs/compare?roles=${res.results.slice(0, 3).map((r) => r.id).join(',')}`}>
                      <HxIcon name="columns" size={14} /> Compare top 3 matches
                    </Link>
                    <Link className="btn btn-sm" href={`/human-jobs?role=${best.id}#transitions`}>
                      <HxIcon name="route" size={14} /> Careers related to {best.title}
                    </Link>
                    <Link className="btn btn-sm" href={`/human-jobs/roles?c=${caps.slice(0, 6).join(',')}&mode=any`}>
                      Browse every match in the role market
                    </Link>
                  </div>
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function Group({ title, note, items }: { title: string; note?: string; items: RoleR[] }) {
  if (!items.length) return null;
  return (
    <section>
      <div className="ha-sec-head">
        <div>
          <h3 className="ha-h3">{title}</h3>
          {note ? <p>{note}</p> : null}
        </div>
      </div>
      <ul className="ha-mini-roles">
        {items.map((r) => (
          <li key={r.id}>
            <Link href={`/human-jobs?role=${r.id}`}>
              <b>{r.title}</b>
              <span>
                {r.industry} · {r.strengthLabel} · {r.outlook}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function StrengthMeter({ s, label }: { s: 'strong' | 'good' | 'partial'; label: string }) {
  return (
    <span className={`ha-strength ${s}`} title="How many of your capabilities this role needs, and how central they are. Not a test score.">
      <i aria-hidden="true">
        <b />
        <b />
        <b />
      </i>
      {label}
    </span>
  );
}

function RoleCard({ r, best, label, envs, prefs }: { r: RoleR; best?: boolean; label: Record<string, string>; envs: Opt[]; prefs: Opt[] }) {
  const tone = r.outlookKey === 'growing' || r.outlookKey === 'specialized' ? 'up' : r.outlookKey === 'shrinking' || r.outlookKey === 'displaced' ? 'down' : '';
  return (
    <article className={`ha-role${best ? ' ha-best' : ''}`}>
      {best ? <span className="ha-best-k">Your strongest match</span> : null}
      <div className="ha-role-top">
        <div>
          <h3 style={best ? { fontSize: '1.25rem' } : undefined}>
            <Link href={`/human-jobs?role=${r.id}`}>{r.title}</Link>
          </h3>
          <p className="ha-role-sub">
            {r.industry}
            {r.alsoIn.length ? ` · also in ${r.alsoIn.join(', ')}` : ''} · {r.level}
          </p>
        </div>
        <div className="ha-role-pills">
          <StrengthMeter s={r.strength} label={r.strengthLabel} />
          <span className={`ha-pill ${tone}`}>{r.outlook}</span>
        </div>
      </div>
      <p className="ha-role-why">
        <b>{r.summary}.</b>
        {r.owns ? ` These matter because the professional owns ${r.owns.charAt(0).toLowerCase()}${r.owns.slice(1).replace(/\.$/, '')}.` : ''}
      </p>
      <ul className="ha-why">
        {r.direct.slice(0, best ? 6 : 3).map((d) => (
          <li key={d.id}>
            <HxIcon name="check" size={13} />
            <span>
              <b>{label[d.id] ?? d.name}</b> is {d.importance.toLowerCase()}
              {best ? `: ${d.why}` : ''}
            </span>
          </li>
        ))}
        {r.related.length ? (
          <li>
            <HxIcon name="link" size={13} />
            <span>Related strength for {r.related.map((x) => label[x.id] ?? x.name).join(', ')}</span>
          </li>
        ) : null}
      </ul>
      {r.envHits.length || r.prefHits.length || r.prefMisses.length ? (
        <div className="ha-role-foot">
          <span>
            {[...r.envHits.map((e) => envs.find((x) => x.key === e)?.label), ...r.prefHits.map((p) => prefs.find((x) => x.key === p)?.label)].filter(Boolean).join(' · ')}
            {r.prefMisses.length ? <span className="down"> · Not {r.prefMisses.map((p) => prefs.find((x) => x.key === p)?.label.toLowerCase()).join(', ')}</span> : null}
          </span>
        </div>
      ) : null}
    </article>
  );
}
