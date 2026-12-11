import { isDemoUser } from '@/lib/demo';
import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-session';
import { getSearchProfile } from '@/lib/profile';
import { runSources, serverSources } from '@/lib/sources';
import { scoreJobsForUser } from '@/lib/fit/run';

export const maxDuration = 300;

async function runManualScrape() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (await isDemoUser(userId)) return NextResponse.json({ error: 'Collecting is off in the demo' }, { status: 403 });

  const started = new Date();
  await runSources(serverSources, await getSearchProfile());
  await scoreJobsForUser(userId, started);
  return NextResponse.json({ success: true, timestamp: new Date().toISOString() });
}

export async function GET() {
  return runManualScrape();
}

export async function POST() {
  return runManualScrape();
}
