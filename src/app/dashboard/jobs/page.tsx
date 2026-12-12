import { Link2 } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { FitRing } from '@/components/FitRing';
import JobsFilterBar from '@/components/JobsFilterBar';
import { PageHeader } from '@/components/PageHeader';
import { auth } from '@/lib/auth-session';
import { ago, placeLine } from '@/lib/job-display';
import { jobSources, readFilters, searchJobs } from '@/lib/search-jobs';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Search' };

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  const filters = readFilters(await searchParams);
  const [results, sources] = await Promise.all([searchJobs(userId, filters), jobSources(userId)]);
  const now = new Date();

  return (
    <>
      <PageHeader title="Search" mark="mark mark-pink">
        <Link className="btn btn-quiet -mr-3 shrink-0" href="/dashboard/add">
          <Link2 size={18} aria-hidden /> Add from link
        </Link>
      </PageHeader>
      <JobsFilterBar filters={filters} sources={sources} />

      <p className="meta num mt-4" aria-live="polite">
        {results.length === 60 ? 'Top 60 jobs' : `${results.length} ${results.length === 1 ? 'job' : 'jobs'}`}, best fit first
      </p>
      {results.length ? (
        <ul className="mt-3 flex flex-col gap-3">
          {results.map((j) => (
            <li key={j.id}>
              <Link href={`/dashboard/jobs/${j.id}`} className="box grid grid-cols-[1fr_auto] gap-4 p-4 transition-transform active:translate-y-0.5">
                <div className="min-w-0">
                  <p className={`head text-[length:var(--text-lg)] ${j.skipped ? 'text-ink-faint line-through decoration-ink-faint decoration-2' : ''}`}>
                    {j.status ? <span className="mark mark-mint">{j.title}</span> : j.title}
                  </p>
                  <p className="mt-1 truncate font-semibold">{j.company}</p>
                  <p className="meta truncate">
                    {placeLine(j.location ?? '', j.workMode)} · <span className="num">{ago(j.postedAt, now)}</span>
                  </p>
                </div>
                <div className="flex flex-col items-end justify-between gap-2">
                  <FitRing fit={j.fit} size={44} label={false} />
                  <span className="sr-only">{j.status ? `${j.status}` : ''}{j.skipped ? ', skipped' : ''}</span>
                  <p className="text-xs font-semibold text-ink-faint">{j.sources[0]}{j.sources.length > 1 ? ` +${j.sources.length - 1}` : ''}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="box mt-3 p-5">
          <p className="font-semibold">No jobs match.</p>
          <p className="meta mt-1">Try fewer filters or a shorter word. Jobs older than 30 days are cleared out.</p>
        </div>
      )}
    </>
  );
}
