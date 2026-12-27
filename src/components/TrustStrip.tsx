// What protects both sides, in plain words. Shown on the project page and the talent directory.
import Link from 'next/link';
import { ICheck, IMessage, IWallet } from './Icons.tsx';

export function TrustStrip({ compact = false }: { compact?: boolean }) {
  return (
    <ul className={`trust3${compact ? ' trust3-compact' : ''}`} aria-label="How working here is protected">
      <li>
        <IWallet size={18} />
        <span>
          <b>Budget held, paid per role</b>
          {compact ? null : <i>The client pays up front. Each role is paid when its work is approved.</i>}
        </span>
      </li>
      <li>
        <IMessage size={18} />
        <span>
          <b>Team chat on the project</b>
          {compact ? null : <i>Every conversation stays with the project. Contact details are hidden.</i>}
        </span>
      </li>
      <li>
        <ICheck size={18} />
        <span>
          <b>Reviewed projects and profiles</b>
          {compact ? null : (
            <i>
              Every project and profile is checked before it goes live. Payments stay on MadeVisa (<Link href="/terms#off-platform">terms</Link>).
            </i>
          )}
        </span>
      </li>
    </ul>
  );
}
