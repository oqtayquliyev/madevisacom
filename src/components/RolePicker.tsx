'use client';
// Role boxes: pick the roles you contribute as. The first eight are shown, the rest sit behind "Show more roles".
import { useState } from 'react';
import { RoleIcon } from './RoleIcon.tsx';
import { ROLES, ROLE_KEYS, ROLE_ORDER, type RoleKey } from '@/lib/roles.ts';

export function RolePicker({ name = 'roles', main, initial = [], max = 8, value, onChange }: { name?: string; main: RoleKey[]; initial?: RoleKey[]; max?: number; value?: RoleKey[]; onChange?: (v: RoleKey[]) => void }) {
  const [own, setOwn] = useState<RoleKey[]>(initial);
  const picked = value ?? own;
  const setPicked = (f: (p: RoleKey[]) => RoleKey[]) => {
    const n = f(picked);
    if (value === undefined) setOwn(n);
    onChange?.(n);
  };
  const [more, setMore] = useState(false);
  const rest = ROLE_KEYS.filter((r) => !main.includes(r));
  const shown = more ? [...main, ...rest] : main;
  const toggle = (r: RoleKey) => setPicked((p) => (p.includes(r) ? p.filter((x) => x !== r) : p.length >= max ? p : [...p, r]));
  return (
    <div>
      <div className="rp-grid" role="group" aria-label="Roles you contribute as">
        {shown.map((r) => {
          const on = picked.includes(r);
          const full = !on && picked.length >= max;
          return (
            <label key={r} className={`rp-box${on ? ' on' : ''}${full ? ' off' : ''}`} style={{ ['--c' as string]: ROLES[r].color }}>
              <input type="checkbox" name={onChange ? undefined : name} value={r} checked={on} disabled={full} onChange={() => toggle(r)} />
              <span className="rp-dot" aria-hidden="true">
                <RoleIcon role={r} size={22} />
              </span>
              <span className="rp-t">
                <b>{ROLES[r].name}</b>
                <span>{ROLES[r].asks}</span>
                <i>{ROLE_ORDER[r].step}</i>
              </span>
            </label>
          );
        })}
      </div>
      {!more && rest.length ? (
        <button type="button" className="btn btn-sm" style={{ marginTop: 12 }} onClick={() => setMore(true)}>
          Show {rest.length} more roles
        </button>
      ) : null}
      <p className="tiny muted" style={{ marginTop: 10 }}>
        {picked.length ? `${picked.length} selected` : 'Pick at least one'} · up to {max}
      </p>
    </div>
  );
}
