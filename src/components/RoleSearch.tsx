'use client';
// Search every role (core roles + the Role Market) or add your own. Used by the publish form and the profile editor.
import { useId, useMemo, useState } from 'react';
import { IPlus, ISearch } from './Icons.tsx';

export function RoleSearch({ titles, onAdd, placeholder = 'Search roles, e.g. UI Designer, Translator', disabled = false, exclude = [] }: { titles: string[]; onAdd: (title: string) => void; placeholder?: string; disabled?: boolean; exclude?: string[] }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const id = useId();
  const taken = useMemo(() => new Set(exclude.map((x) => x.toLowerCase())), [exclude]);
  const query = q.replace(/\s+/g, ' ').trim();
  const matches = useMemo(() => {
    const t = query.toLowerCase();
    const pool = titles.filter((x) => !taken.has(x.toLowerCase()));
    if (!t) return pool.slice(0, 8);
    const starts = pool.filter((x) => x.toLowerCase().startsWith(t));
    const has = pool.filter((x) => !x.toLowerCase().startsWith(t) && x.toLowerCase().includes(t));
    return [...starts, ...has].slice(0, 8);
  }, [query, titles, taken]);
  const exact = matches.some((m) => m.toLowerCase() === query.toLowerCase());
  const options = [...matches, ...(query.length >= 2 && !exact ? [`__own__${query}`] : [])];

  const pick = (v: string) => {
    const title = v.startsWith('__own__') ? v.slice(7) : v;
    if (title.length < 2) return;
    onAdd(title.slice(0, 70));
    setQ('');
    setHi(0);
    setOpen(false);
  };

  return (
    <div className="rs" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}>
      <div className="rs-field">
        <ISearch size={17} />
        <input
          value={q}
          disabled={disabled}
          maxLength={70}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open && options.length > 0}
          aria-controls={id}
          aria-autocomplete="list"
          onFocus={() => q && setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setHi(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHi((h) => Math.min(options.length - 1, h + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHi((h) => Math.max(0, h - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (options[hi]) pick(options[hi]);
            } else if (e.key === 'Escape') setOpen(false);
          }}
        />
      </div>
      {open && options.length ? (
        <ul className="rs-list" id={id} role="listbox">
          {options.map((o, i) => (
            <li key={o} role="option" aria-selected={i === hi}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setHi(i)} onClick={() => pick(o)}>
                {o.startsWith('__own__') ? (
                  <>
                    <IPlus size={16} /> Add your own: <b>{o.slice(7)}</b>
                  </>
                ) : (
                  o
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
