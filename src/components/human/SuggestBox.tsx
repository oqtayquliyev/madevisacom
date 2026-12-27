'use client';
// One search box for the whole Human Advantage section. As soon as it is clicked it lists what can be searched
// (popular roles, capabilities, industries, future jobs); typing narrows the list. Keyboard: ↑ ↓ Enter Esc.
// A pick either calls onPick (for example to open it in the explorer) or goes to the item's page.
import { useEffect, useId, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { GHit, GKind } from '@/lib/human/graph.ts';
import { HxIcon } from './HxIcon.tsx';
import { pageHref } from './graphLinks.ts';

const GROUP: Record<GKind, string> = { role: 'Roles', capability: 'Capabilities', industry: 'Industries', future: 'Future jobs', family: 'Capability families', market: 'Market' };
const ICON: Record<GKind, string> = { role: 'briefcase', capability: 'heart', industry: 'layers', future: 'telescope', family: 'sparkles', market: 'layers' };
const memo = new Map<string, GHit[]>();

export function SuggestBox({
  value,
  onChange,
  onPick,
  onSubmit,
  placeholder = 'Search roles, capabilities, industries…',
  kinds,
  size = 'md',
  name,
  ariaLabel,
  per = 5,
  className = '',
  defaultValue = '',
}: {
  value?: string;
  onChange?: (v: string) => void;
  onPick?: (h: GHit) => void;
  onSubmit?: (text: string) => void;
  placeholder?: string;
  kinds?: GKind[];
  size?: 'md' | 'lg';
  name?: string;
  ariaLabel?: string;
  per?: number;
  className?: string;
  defaultValue?: string;
}) {
  const router = useRouter();
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const setText = (v: string) => (onChange ? onChange(v) : setOwn(v));
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<GHit[]>([]);
  const [hi, setHi] = useState(-1);
  const [loading, setLoading] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const k = (kinds ?? []).join(',');

  useEffect(() => {
    if (!open) return;
    const q = text.trim();
    const key = `${k}|${per}|${q.toLowerCase()}`;
    const hit = memo.get(key);
    if (hit) {
      setHits(hit);
      return;
    }
    let live = true;
    setLoading(true);
    const t = setTimeout(() => {
      fetch(`/api/human/search?q=${encodeURIComponent(q)}${k ? `&k=${k}` : ''}&n=${per}`)
        .then((r) => (r.ok ? r.json() : { hits: [] }))
        .then((j: { hits: GHit[] }) => {
          memo.set(key, j.hits);
          if (live) setHits(j.hits);
        })
        .catch(() => live && setHits([]))
        .finally(() => live && setLoading(false));
    }, q ? 160 : 0);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [open, text, k, per]);

  const pick = (h: GHit) => {
    setOpen(false);
    setHi(-1);
    if (onPick) onPick(h);
    else router.push(pageHref(h.kind, h.id));
  };
  const groups = hits.reduce<{ kind: GKind; items: { h: GHit; i: number }[] }[]>((acc, h, i) => {
    const g = acc.find((x) => x.kind === h.kind);
    if (g) g.items.push({ h, i });
    else acc.push({ kind: h.kind, items: [{ h, i }] });
    return acc;
  }, []);

  return (
    <div className={`sg sg-${size} ${className}`} ref={box} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setOpen(false)}>
      <label className="sg-field">
        <HxIcon name="search" size={size === 'lg' ? 20 : 16} />
        <input
          name={name}
          value={text}
          placeholder={placeholder}
          aria-label={ariaLabel ?? placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={id}
          aria-autocomplete="list"
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setText(e.target.value);
            setOpen(true);
            setHi(-1);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setHi((h) => Math.min(hits.length - 1, h + 1));
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setHi((h) => Math.max(-1, h - 1));
            } else if (e.key === 'Enter') {
              if (hi >= 0 && hits[hi]) {
                e.preventDefault();
                pick(hits[hi]);
              } else if (onSubmit) {
                e.preventDefault();
                setOpen(false);
                onSubmit(text.trim());
              } else if (!name && hits[0]) {
                e.preventDefault();
                pick(hits[0]);
              }
            } else if (e.key === 'Escape') setOpen(false);
          }}
        />
        {text ? (
          <button type="button" className="sg-clear" onClick={() => (setText(''), onSubmit?.(''))} aria-label="Clear search">
            <HxIcon name="x" size={14} />
          </button>
        ) : null}
      </label>
      {open ? (
        <div className="sg-list" id={id} role="listbox">
          {onSubmit && text.trim() ? (
            <button type="button" className="sg-opt sg-all" tabIndex={-1} onClick={() => (setOpen(false), onSubmit(text.trim()))}>
              <HxIcon name="search" size={14} />
              <span>
                Search for “<b>{text.trim()}</b>”
              </span>
            </button>
          ) : null}
          {!text.trim() && hits.length ? <p className="sg-hint">Popular right now</p> : null}
          {groups.map((g) => (
            <div key={g.kind} className="sg-group">
              <p className="sg-gt">{GROUP[g.kind]}</p>
              {g.items.map(({ h, i }) => (
                <button
                  key={`${h.kind}${h.id}`}
                  type="button"
                  role="option"
                  aria-selected={i === hi}
                  tabIndex={-1}
                  className="sg-opt"
                  onMouseEnter={() => setHi(i)}
                  onClick={() => pick(h)}
                >
                  <span className="sg-i">
                    <HxIcon name={ICON[h.kind]} size={13} />
                  </span>
                  <span className="sg-l">{h.label}</span>
                  <span className="sg-m">{h.meta}</span>
                </button>
              ))}
            </div>
          ))}
          {!hits.length ? <p className="sg-hint">{loading ? 'Searching…' : 'Nothing matches. Try another word.'}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
