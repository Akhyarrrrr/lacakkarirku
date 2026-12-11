import { redirect } from 'next/navigation';
import { CardStack } from '@/components/today/CardStack';
import { FollowUps } from '@/components/today/FollowUps';
import { auth } from '@/lib/auth-session';
import { getInbox } from '@/lib/inbox';
import { dueFollowUps, lastCollection } from '@/lib/today';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Today' };

export default async function TodayPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  const now = new Date();
  const [jobs, followUps, lastRun] = await Promise.all([getInbox(userId), dueFollowUps(userId, now), lastCollection()]);
  const newCount = jobs.filter((j) => j.postedAt && now.getTime() - j.postedAt.getTime() < 86_400_000).length;
  return (
    <CardStack jobs={jobs} newCount={newCount} lastRun={lastRun?.toISOString() ?? null} nowIso={now.toISOString()}>
      <FollowUps items={followUps} now={now} />
    </CardStack>
  );
}
