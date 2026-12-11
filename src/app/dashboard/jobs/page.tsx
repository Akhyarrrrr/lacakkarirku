import { Link2 } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import JobsFilterBar from '@/components/JobsFilterBar';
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
      <header>
        <div className="flex items-end justify-between gap-3">
          <h1 className="head text-[length:var(--text-2xl)]">Search</h1>
          <Link className="btn btn-quiet -mr-3" href="/dashboard/add">
            <Link2 size={18} aria-hidden /> Add from link
          </Link>
        </div>
        <div className="mt-3 h-[var(--rule-heavy)] bg-ink" />
      </header>
      <JobsFilterBar filters={filters} sources={sources} />

      <p className="meta num mt-4" aria-live="polite">
        {results.length === 60 ? 'Top 60 jobs' : `${results.length} ${results.length === 1 ? 'job' : 'jobs'}`}, best fit first
      </p>
      {results.length ? (
        <ul className="mt-2 border-t-2 border-ink">
          {results.map((j) => (
            <li key={j.id} className="border-b border-rule-soft">
              <Link href={`/dashboard/jobs/${j.id}`} className="grid grid-cols-[1fr_auto] gap-4 py-4">
                <div className="min-w-0">
                  <p className={`head text-[length:var(--text-lg)] ${j.skipped ? 'text-ink-faint line-through decoration-pen decoration-2' : ''}`}>{j.title}</p>
                  <p className="mt-1 truncate font-semibold">{j.company}</p>
                  <p className="meta truncate">
                    {placeLine(j.location ?? '', j.workMode)} · <span className="num">{ago(j.postedAt, now)}</span>
                  </p>
                </div>
                <div className="flex flex-col items-end justify-between">
                  <p className="head num relative text-[length:var(--text-xl)] leading-none">
                    {j.fit ?? '–'}
                    {j.status && (
                      <svg aria-hidden viewBox="0 0 60 50" className="pointer-events-none absolute -inset-x-3 -inset-y-2 h-[calc(100%+16px)] w-[calc(100%+24px)]">
                        <path d="M8 14 C 14 2, 52 2, 56 20 C 60 40, 20 50, 8 36 C 2 28, 4 18, 14 10" fill="none" stroke="var(--pen)" strokeWidth="2.5" strokeLinecap="round" />
                      </svg>
                    )}
                    <span className="sr-only">{j.fit ? ` fit of 5` : ' not scored'}{j.status ? `, ${j.status}` : ''}{j.skipped ? ', skipped' : ''}</span>
                  </p>
                  <p className="text-xs text-ink-faint">{j.sources[0]}{j.sources.length > 1 ? ` +${j.sources.length - 1}` : ''}</p>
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
