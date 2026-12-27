import { NextResponse } from 'next/server';
import { getLiveJobsList, getLiveJobsStats } from '@/lib/madevisaJobs.ts';

export const dynamic = 'force-dynamic';

export async function GET() {
  const [list, stats] = await Promise.all([getLiveJobsList(), getLiveJobsStats()]);
  return NextResponse.json({ updated: list.updated, stats, total: list.jobs.length, jobs: list.jobs });
}
