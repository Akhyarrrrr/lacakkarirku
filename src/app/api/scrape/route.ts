import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth-session';
import { getSearchProfile } from '@/lib/profile';
import { runSources, serverSources } from '@/lib/sources';
import { runBatchMatch } from '@/lib/matcher';

export const maxDuration = 300;

async function runManualScrape() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  await runSources(serverSources, await getSearchProfile());
  await runBatchMatch(userId);
  return NextResponse.json({ success: true, timestamp: new Date().toISOString() });
}

export async function GET() {
  return runManualScrape();
}

export async function POST() {
  return runManualScrape();
}
