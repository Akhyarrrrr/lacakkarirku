import { redirect } from 'next/navigation';
import AddFromLink from '@/components/AddFromLink';
import { BackButton } from '@/components/BackButton';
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
      <header className="mt-2">
        <h1 className="head text-[length:var(--text-2xl)]">Add a job</h1>
        <div className="mt-3 h-[var(--rule-heavy)] bg-ink" />
      </header>
      <p className="meta mt-4 max-w-prose">Paste a link from any job site. On iPhone, share it here from any app with the shortcut in Me.</p>
      {(await isDemoUser(userId)) ? <p className="box mt-5 p-4">Adding jobs is off in the demo.</p> : <AddFromLink />}
    </>
  );
}
