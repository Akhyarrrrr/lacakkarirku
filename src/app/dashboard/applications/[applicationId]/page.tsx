import { and, eq } from 'drizzle-orm';
import { ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import ApplicationDetailForm from '@/components/ApplicationDetailForm';
import { BackButton } from '@/components/BackButton';
import { readEvents } from '@/lib/application-events';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { placeLine } from '@/lib/job-display';
import { applications, cvData, jobs } from '@/lib/schema';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const when = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });

export default async function ApplicationPage({ params }: { params: Promise<{ applicationId: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  const { applicationId } = await params;
  if (!UUID.test(applicationId)) notFound();

  const [row] = await db
    .select({ application: applications, job: jobs, cvName: cvData.name })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .leftJoin(cvData, eq(cvData.id, applications.cvId))
    .where(and(eq(applications.id, applicationId), eq(applications.userId, userId)));
  if (!row) notFound();
  const { application: a, job } = row;
  const events = readEvents(a.events).reverse();

  return (
    <article>
      <BackButton fallback="/dashboard/applications" />
      <p className="meta mt-3">
        <span className="rounded-md bg-sky px-2 py-0.5 text-xs font-bold text-ink">{a.status}</span>
        {row.cvName ? ` · sent ${row.cvName}` : ''}
      </p>
      <h1 className="head mt-3 text-[length:var(--text-2xl)]"><span className="mark">{job.title}</span></h1>
      <p className="mt-3 text-lg font-semibold">{job.company}</p>
      <p className="meta mt-1">{placeLine(job.location ?? '', job.workMode)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Link className="btn" href={`/dashboard/jobs/${job.id}`}>Job details</Link>
        <a className="btn btn-quiet" href={job.link} target="_blank" rel="noopener noreferrer">
          Open posting <ArrowUpRight size={18} aria-hidden />
        </a>
      </div>
      <ApplicationDetailForm
        id={a.id}
        status={a.status}
        followUpDate={a.followUpAt ? a.followUpAt.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' }) : ''}
        contactName={a.contactName ?? ''}
        contactEmail={a.contactEmail ?? ''}
        notes={a.notes ?? ''}
      />

      <section aria-labelledby="timeline" className="mt-4 border-t border-rule-soft pt-6">
        <h2 id="timeline" className="head text-[length:var(--text-lg)]">Timeline</h2>
        {events.length ? (
          <ol className="mt-3">
            {events.map((e, i) => (
              <li key={`${e.at}-${i}`} className="grid grid-cols-[92px_1fr] gap-3 border-b-2 border-dashed border-rule-soft py-3">
                <time dateTime={e.at} className="hand num text-lg text-ink-soft">{when(e.at)}</time>
                <p className={e.kind === 'status' ? 'font-bold' : e.kind === 'follow-up' ? 'hand text-xl text-pen' : ''}>{e.text}</p>
              </li>
            ))}
          </ol>
        ) : (
          <p className="meta mt-2">Status changes, follow-ups and notes will show up here.</p>
        )}
      </section>
    </article>
  );
}
