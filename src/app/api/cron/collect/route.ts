import { NextResponse } from 'next/server';
import { gte } from 'drizzle-orm';
import { db } from '@/lib/db';
import { rejectUnlessCron } from '@/lib/cron/authorized';
import { getSearchProfile } from '@/lib/profile';
import { sourceRuns } from '@/lib/schema';
import { runSources, serverSources } from '@/lib/sources';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

export async function GET(request: Request) {
  const rejected = rejectUnlessCron(request);
  if (rejected) return rejected;
  const started = new Date();
  await runSources(serverSources, await getSearchProfile());
  const runs = await db
    .select({ source: sourceRuns.source, found: sourceRuns.found, inserted: sourceRuns.inserted, updated: sourceRuns.updated, error: sourceRuns.error })
    .from(sourceRuns)
    .where(gte(sourceRuns.startedAt, started));
  return NextResponse.json({ ok: true, runs });
}
