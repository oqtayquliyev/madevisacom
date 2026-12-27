import { redirect } from 'next/navigation';

// The old two-step welcome is now a popup on the tables page.
export default async function Welcome({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  redirect(next && next.startsWith('/i/') ? next : '/tables?start=1');
}
