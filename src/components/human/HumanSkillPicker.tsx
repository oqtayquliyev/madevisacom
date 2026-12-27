'use client';
// Pick the human strengths you bring (professional profiles). Submits one hidden field, one capability id per line.
import Link from 'next/link';
import { useState } from 'react';
import { CapSearch } from './CapSearch.tsx';

export function HumanSkillPicker({ name = 'humanSkills', initial, suggestions, max = 12 }: { name?: string; initial: { id: string; name: string }[]; suggestions: { id: string; name: string }[]; max?: number }) {
  const [list, setList] = useState(initial);
  const add = (s: { id: string; name: string }) => setList((l) => (l.length >= max || l.some((x) => x.id === s.id) ? l : [...l, s]));
  const left = suggestions.filter((s) => !list.some((l) => l.id === s.id));
  return (
    <div className="tp">
      <input type="hidden" name={name} value={list.map((x) => x.id).join('\n')} />
      <input type="hidden" name="_humanSkills" value="1" />
      {list.length ? (
        <ul className="tp-list">
          {list.map((t) => (
            <li key={t.id}>
              {t.name}
              <button type="button" onClick={() => setList(list.filter((x) => x.id !== t.id))} aria-label={`Remove ${t.name}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <CapSearch onPick={(c) => add({ id: c.id, name: c.name })} exclude={list.map((x) => x.id)} disabled={list.length >= max} placeholder="Search human capabilities, e.g. negotiation, mentoring" />
      {left.length ? (
        <div className="tp-sugg">
          <span>Common in your roles</span>
          {left.slice(0, 8).map((x) => (
            <button key={x.id} type="button" onClick={() => add(x)} disabled={list.length >= max}>
              + {x.name}
            </button>
          ))}
        </div>
      ) : null}
      <p className="tiny muted" style={{ marginTop: 6 }}>
        Up to {max}. Shown on your profile as your own description of your strengths, next to your roles. Pick the ones your work and reviews can back up. <Link className="link" href="/human-jobs/capabilities" target="_blank">Browse all capabilities</Link>
      </p>
    </div>
  );
}
