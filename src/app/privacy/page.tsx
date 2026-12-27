import type { Metadata } from 'next';
import { LegalPage } from '@/components/Legal.tsx';

export const metadata: Metadata = { title: 'Privacy' };

export default function Privacy() {
  return (
    <LegalPage title="Privacy">
      <h2>What we store</h2>
      <ul>
        <li>Account: name, email, handle, bio, skills; a scrypt hash of your password if you set one; your Google account id if you use Google.</li>
        <li>Activity: tables, seats, takes, upvotes, XP, notifications.</li>
        <li>Money: Whop payment ids and amounts, your reward ledger, payout records and the payout details you enter.</li>
        <li>Security: hashed session ids, rate-limit counters keyed by a one-way hash of your IP address, and an audit log of sensitive actions.</li>
      </ul>
      <h2>Who sees what</h2>
      <p>Your profile, seats and approved-take count are public. Take contents are visible to you, the table’s creator, anyone they share the private report link with, and admins. Payout details are visible only to admins.</p>
      <h2>Processors</h2>
      <p>Google (sign-in), Resend (email), Whop (payments), Cloudflare/Vercel and Supabase (hosting and database), Google Fonts (typefaces).</p>
      <h2>Cookies</h2>
      <p>One session cookie to keep you signed in, and a short-lived cookie during Google sign-in. No advertising or analytics cookies.</p>
      <h2>Your choices</h2>
      <p>You can edit your profile at any time. To export or delete your account, contact us from the email on your account.</p>
    </LegalPage>
  );
}
