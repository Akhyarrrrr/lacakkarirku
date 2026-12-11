import type { InboxJob } from '@/lib/inbox-sort';
import { ageFraction, ago, flagSentence, placeLine, sourcesLine } from '@/lib/job-display';

/** One boxed classified ad. Fixed furniture: sources and age, role, company, place, fit, reasons, notices. */
export function JobCard({ job, now }: { job: InboxJob; now: Date }) {
  const age = ageFraction(job.postedAt, now);
  return (
    <article className="box relative flex h-full flex-col overflow-hidden p-5 select-none" aria-label={`${job.title} at ${job.company}`}>
      <div className="flex items-baseline justify-between gap-3 text-sm text-ink-soft">
        <span className="truncate">{sourcesLine(job.sources)}</span>
        <span className="num shrink-0">{ago(job.postedAt, now)}</span>
      </div>
      <div className="mt-2 h-[2px] bg-rule-soft" title="Age within the 14-day window">
        <div className="h-full bg-ink-soft" style={{ width: `${Math.max(3, age * 100)}%` }} />
      </div>

      <h2 className="head mt-5 text-[length:var(--text-2xl)]">{job.title}</h2>
      <p className="mt-3 text-lg font-semibold leading-snug">{job.company}</p>
      <p className="meta mt-1">{placeLine(job.location, job.workMode)}</p>
      {job.excerpt && <p className="mt-4 line-clamp-4 text-[15px] leading-relaxed text-ink-soft [@media(max-height:720px)]:hidden">{job.excerpt}</p>}

      <div className="mt-auto pt-4">
        <div className="flex items-end gap-4 border-t border-rule-soft pt-4">
          <p className="head num shrink-0 text-[length:var(--text-fit)] leading-none" aria-label={job.fit ? `Fit ${job.fit} of 5` : 'Not scored yet'}>
            {job.fit ?? '–'}
            <span className="text-lg font-semibold text-ink-faint">/5</span>
          </p>
          <p className="meta line-clamp-3 pb-1">{job.reasons[0] ?? 'Not scored yet. Add your CV or skills in Me.'}</p>
        </div>
        {job.flags.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1">
            {job.flags.map((f) => (
              <li key={f} className="notice">{flagSentence(f)}</li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}
