import { redirect } from 'next/navigation';

// Retired page: kept as a redirect so old links keep working.
export default function Retired() {
  redirect('/tables');
}
