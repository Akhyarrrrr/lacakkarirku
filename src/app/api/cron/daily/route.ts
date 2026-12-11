import { NextResponse } from 'next/server';
import { rejectUnlessCron } from '@/lib/cron/authorized';
import { eachSettled } from '@/lib/cron/each';
import { db } from '@/lib/db';
import { briefTopJobs } from '@/lib/fit/brief';
import { scoreJobsForUser } from '@/lib/fit/run';
import { expireJobs } from '@/lib/jobs/freshness';
import { sendDigest, sendFollowUps } from '@/lib/push';
import { demoEmail } from '@/lib/demo';
import { resetDemo } from '@/lib/demo/reset';
import { authUsers } from '@/lib/schema';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;
  const expired = await expireJobs();
  const since = new Date(Date.now() - 26 * 3_600_000);
  // A failed demo reset must not cost the real users their morning digest.
  const demoReset = await resetDemo().catch((e: unknown) => `failed: ${e instanceof Error ? e.message : e}`);
  const demoAddress = demoEmail();
  const scored: Record<string, number> = {};
  const briefed: Record<string, number> = {};
  const pushed: Record<string, number> = {};
  const users = await db.select({ id: authUsers.id, email: authUsers.email }).from(authUsers);
  const failed = await eachSettled(users, (u) => u.id, async (user) => {
    const demo = Boolean(demoAddress) && user.email.toLowerCase() === demoAddress;
    scored[user.id] = await scoreJobsForUser(user.id, since, { demo });
    if (!demo && process.env.GROQ_API_KEY) briefed[user.id] = await briefTopJobs(user.id);
    if (!demo) pushed[user.id] = (await sendDigest(user.id, new Date(Date.now() - 24 * 3_600_000))) + (await sendFollowUps(user.id));
  });
  for (const [id, message] of Object.entries(failed)) console.error(`daily: user ${id} failed: ${message}`);
  return NextResponse.json({ ok: true, expired, demoReset, scored, briefed, pushed, failed });
}
