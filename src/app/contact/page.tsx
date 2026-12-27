import type { Metadata } from 'next';
import { LegalPage } from '@/components/Legal.tsx';

export const metadata: Metadata = { title: 'Contact' };

export default function Contact() {
  const email = process.env.CONTACT_EMAIL;
  return (
    <LegalPage title="Contact">
      <p>{email ? <>Email <a className="link" href={`mailto:${email}`}>{email}</a> for support, account deletion, payouts or abuse reports.</> : 'A contact address has not been configured yet (CONTACT_EMAIL).'}</p>
    </LegalPage>
  );
}
