// A bar across the top while an admin is looking at the site as a sandbox (test lab) person.
import { cookies } from 'next/headers';
import { currentUser } from '@/lib/session.ts';
import { labReturnAction } from '@/app/actions/market.ts';

export async function LabBanner() {
  const jar = await cookies();
  if (!jar.get('wm_lab_return')?.value) return null;
  const user = await currentUser();
  return (
    <form action={labReturnAction} className="lab-banner">
      <span>
        Test lab: you are viewing the site as <b>{user?.name ?? 'a sandbox person'}</b>. Nothing here is real money.
      </span>
      <button type="submit">Back to admin</button>
    </form>
  );
}
