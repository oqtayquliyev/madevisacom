'use client';
// Search the capability taxonomy (server-side) and pick one. Keyboard: ↑ ↓ Enter Esc.
import { useEffect, useId, useState } from 'react';
import { HxIcon } from './HxIcon.tsx';

export interface CapPick {
  id: string;
  name: string;
  family?: string;
  familyName?: string;
  color?: string;
  icon?: string;
}

export function CapSearch({ onPick, exclude = [], placeholder = 'Search any human capability', disabled = false }: { onPick: (c: CapPick) => void; exclude?: string[]; placeholder?: string; disabled?: boolean }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [items, setItems] = useState<CapPick[]>([]);
  const [loading, setLoading] = useState(false);
  const id = useId();
  // As soon as the box is opened it lists capabilities (the most used first); typing narrows the list.
  useEffect(() => {
    if (!open) return;
    const t = q.trim();
    let live = true;
    setLoading(true);
    const h = setTimeout(() => {
      fetch(`/api/human/capabilities?q=${encodeURIComponent(t)}&size=${t ? 10 : 12}${t ? '' : '&sort=relevance'}`)
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((j: { items: CapPick[] }) => live && setItems(j.items))
        .catch(() => live && setItems([]))
        .finally(() => live && setLoading(false));
    }, t ? 180 : 0);
    return () => {
      live = false;
      clearTimeout(h);
    };
  }, [q, open]);
  const shown = items.filter((i) => !exclude.includes(i.id));
  const pick = (c: CapPick) => {
    onPick(c);
    setQ('');
    setItems([]);
    setOpen(false);
    setHi(0);
  };
  return (
    <div className="rs" onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}>
      <div className="rs-field">
        <HxIcon name="search" size={16} />
        <input
          value={q}
          disabled={disabled}
          placeholder={placeholder}
          role="combobox"
          aria-expanded={open && shown.length > 0}
          aria-controls={id}
          aria-autocomplete="list"
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
            setHi(0);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setHi((h) => Math.min(shown.length - 1, h + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHi((h) => Math.max(0, h - 1));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              if (shown[hi]) pick(shown[hi]);
            } else if (e.key === 'Escape') setOpen(false);
          }}
        />
      </div>
      {open ? (
        <ul className="rs-list" id={id} role="listbox">
          {!q.trim() && shown.length ? <li className="rs-hint">Popular capabilities · type to search all</li> : null}
          {shown.map((c, i) => (
            <li key={c.id} role="option" aria-selected={i === hi}>
              <button type="button" tabIndex={-1} onMouseEnter={() => setHi(i)} onClick={() => pick(c)}>
                <span>{c.name}</span>
                {c.familyName ? <i style={{ marginLeft: 'auto', fontStyle: 'normal', fontSize: '0.75rem', color: 'var(--muted)' }}>{c.familyName}</i> : null}
              </button>
            </li>
          ))}
          {!shown.length ? <li style={{ padding: '10px 12px', fontSize: '0.85rem', color: 'var(--muted)' }}>{loading ? 'Searching…' : 'No capability matches.'}</li> : null}
        </ul>
      ) : null}
    </div>
  );
}
