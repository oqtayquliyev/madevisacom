'use client';
// Add a role to the comparison. Clicking the box lists roles straight away; typing narrows the list.
import { useRouter } from 'next/navigation';
import { SuggestBox } from './SuggestBox.tsx';

export function ComparePicker({ ids }: { ids: number[] }) {
  const router = useRouter();
  if (ids.length >= 4) return <p className="ha-muted">Up to four roles can be compared.</p>;
  return (
    <div style={{ maxWidth: 420 }}>
      <SuggestBox
        kinds={['role']}
        per={10}
        placeholder="Add a role to compare"
        onPick={(h) => {
          const id = Number(h.id);
          if (!ids.includes(id)) router.push(`/human-jobs/compare?roles=${[...ids, id].join(',')}`);
        }}
      />
    </div>
  );
}
