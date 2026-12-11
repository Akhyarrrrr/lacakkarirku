import { NextResponse } from 'next/server';
import { rejectUnlessCron } from '@/lib/cron/authorized';
import { expireJobs } from '@/lib/jobs/freshness';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;
  const expired = await expireJobs();
  return NextResponse.json({ ok: true, expired });
}
