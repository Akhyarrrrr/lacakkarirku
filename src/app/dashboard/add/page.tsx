import { redirect } from 'next/navigation';
import AddFromLink from '@/components/AddFromLink';
import { BackButton } from '@/components/BackButton';
import { PageHeader } from '@/components/PageHeader';
import { auth } from '@/lib/auth-session';
import { isDemoUser } from '@/lib/demo';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Add a job' };

export default async function AddPage() {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  return (
    <>
      <BackButton fallback="/dashboard/jobs" />
      <div className="mt-2"><PageHeader title="Add a job" note="Found one somewhere? Drop the link here." /></div>
      <p className="meta mt-4 max-w-prose">Paste a link from any job site. On iPhone, share it here from any app with the shortcut in Me.</p>
      {(await isDemoUser(userId)) ? <p className="box mt-5 p-4">Adding jobs is off in the demo.</p> : <AddFromLink />}
    </>
  );
}
