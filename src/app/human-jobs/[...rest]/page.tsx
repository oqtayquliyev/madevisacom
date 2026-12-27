// Unknown addresses under /human-jobs are a normal 404 (this exists because the filters slot has a catch-all).
import { notFound } from 'next/navigation';

export default function UnknownHumanJobsPage() {
  notFound();
}
