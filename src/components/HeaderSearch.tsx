'use client';
// Header search with Roles / Projects / Professionals switch and smooth focus expansion.
import { useState } from 'react';
import { ISearch } from './Icons.tsx';

type HeaderScope = 'roles' | 'projects' | 'pros';

export function HeaderSearch({ defaultScope = 'roles' }: { defaultScope?: HeaderScope }) {
  const [scope, setScope] = useState<HeaderScope>(defaultScope);
  const action = scope === 'roles' ? '/human-jobs/roles' : scope === 'pros' ? '/pros' : '/tables';
  const placeholder =
    scope === 'roles' ? 'Search roles & capabilities' : scope === 'pros' ? 'Search professionals' : 'Search open projects';

  return (
    <form className="hsearch m-search-exp" action={action} method="get" role="search">
      <ISearch size={17} />
      <label className="sr-only" htmlFor="hq">
        {placeholder}
      </label>
      <input id="hq" name="q" placeholder={placeholder} autoComplete="off" maxLength={60} />
      <span className="hsearch-sep" aria-hidden="true" />
      <label className="sr-only" htmlFor="hscope">
        Search in
      </label>
      <select
        id="hscope"
        value={scope}
        onChange={(e) => {
          const v = e.target.value;
          setScope(v === 'projects' || v === 'pros' ? v : 'roles');
        }}
      >
        <option value="roles">Roles</option>
        <option value="projects">Projects</option>
        <option value="pros">Professionals</option>
      </select>
    </form>
  );
}
