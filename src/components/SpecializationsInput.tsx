'use client';
// Pick from a list (roles, languages…) or add your own. Selected items show as removable chips.
// `joined` submits one hidden field (one item per line); otherwise one hidden field per item.
import { useState } from 'react';
import { RoleSearch } from './RoleSearch.tsx';

export function TagPicker({ name, initial, options, max = 12, placeholder, joined = false, suggestions = [] }: { name: string; initial: string[]; options: string[]; max?: number; placeholder?: string; joined?: boolean; suggestions?: string[] }) {
  const [list, setList] = useState<string[]>(initial);
  const add = (t: string) => {
    if (list.length >= max || list.some((x) => x.toLowerCase() === t.toLowerCase())) return;
    setList([...list, t]);
  };
  return (
    <div className="tp">
      {joined ? <input type="hidden" name={name} value={list.join('\n')} /> : list.map((t) => <input key={t} type="hidden" name={name} value={t} />)}
      {list.length ? (
        <ul className="tp-list">
          {list.map((t) => (
            <li key={t}>
              {t}
              <button type="button" onClick={() => setList(list.filter((x) => x !== t))} aria-label={`Remove ${t}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <RoleSearch titles={options} onAdd={add} exclude={list} disabled={list.length >= max} placeholder={placeholder} />
      {suggestions.filter((x) => !list.some((l) => l.toLowerCase() === x.toLowerCase())).length ? (
        <div className="tp-sugg">
          <span>Recommended</span>
          {suggestions
            .filter((x) => !list.some((l) => l.toLowerCase() === x.toLowerCase()))
            .slice(0, 6)
            .map((x) => (
              <button key={x} type="button" onClick={() => add(x)} disabled={list.length >= max}>
                + {x}
              </button>
            ))}
        </div>
      ) : null}
    </div>
  );
}

/** Roles you work as: every core role and Role Market title, or your own. */
export function SpecializationsInput({ name, initial, specs, suggestions = [] }: { name: string; initial: string[]; specs: string[]; suggestions?: string[] }) {
  return <TagPicker name={name} initial={initial} options={specs} max={12} joined suggestions={suggestions} placeholder="Search roles, e.g. UI Designer, Translator" />;
}
