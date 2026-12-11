import { NextResponse } from 'next/server';
import { rejectUnlessCron } from '@/lib/cron/authorized';
import { db } from '@/lib/db';
import { scoreJobsForUser } from '@/lib/fit/run';
import { expireJobs } from '@/lib/jobs/freshness';
import { authUsers } from '@/lib/schema';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;
  const expired = await expireJobs();
  const since = new Date(Date.now() - 26 * 3_600_000);
  const demoEmail = (process.env.DEMO_EMAIL || '').toLowerCase();
  const scored: Record<string, number> = {};
  for (const user of await db.select({ id: authUsers.id, email: authUsers.email }).from(authUsers)) {
    scored[user.id] = await scoreJobsForUser(user.id, since, { demo: user.email.toLowerCase() === demoEmail });
  }
  return NextResponse.json({ ok: true, expired, scored });
}
