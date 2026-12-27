// Shown the instant Role Market is opened, before the page itself arrives: the same progress card the page
// continues with, so loading reads as one steady progress bar.
import { LoadCard } from '@/components/human/LoadGate.tsx';

export default function Loading() {
  return (
    <>
      <div className="nav-progress on" aria-hidden="true" />
      <LoadCard
        title="Role Market"
        pct={4}
        done={[]}
        steps={[
          { id: 'open', label: 'Opening Role Market' },
          { id: 'graph', label: 'Building the explorer and outlook charts' },
          { id: 'list', label: 'Loading the role list' },
        ]}
      />
    </>
  );
}
