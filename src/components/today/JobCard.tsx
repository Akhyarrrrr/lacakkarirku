import { Check, MapPin, Minus } from 'lucide-react';
import { FitRing } from '@/components/FitRing';
import type { InboxJob } from '@/lib/inbox-sort';
import { ago, flagSentence, placeLine, sourcesLine } from '@/lib/job-display';

/** One job as a planner page: the source taped on, the role highlighted, reasons ticked, the fit circled in marker. */
export function JobCard({ job, now, top = false }: { job: InboxJob; now: Date; top?: boolean }) {
  return (
    <article className="box relative flex h-full flex-col p-5 pt-6 select-none" aria-label={`${job.title} at ${job.company}`}>
      <span className="tape absolute -top-3 left-5 max-w-[70%] truncate">via {sourcesLine(job.sources)}</span>
      <span className="hand num absolute top-3 right-5 text-lg text-ink-soft">{ago(job.postedAt, now)}</span>

      <h2 className="head mt-4 text-[length:var(--text-xl)]">
        <span className={`mark mark-sweep ${top ? 'on' : ''}`}>{job.title}</span>
      </h2>
      <p className="mt-2 text-[17px] font-semibold leading-snug">{job.company}</p>
      <p className="meta mt-1 flex items-center gap-1.5">
        <MapPin size={15} aria-hidden className="shrink-0" />
        <span className="truncate">{placeLine(job.location, job.workMode)}</span>
      </p>
      {job.excerpt && <p className="meta mt-3 line-clamp-3 text-[15px] leading-relaxed [@media(max-height:740px)]:hidden">{job.excerpt}</p>}

      {(job.reasons.length > 0 || job.flags.length > 0) && (
        <ul className="mt-4 flex flex-col gap-2">
          {job.reasons.slice(0, 3).map((r) => (
            <li key={r} className="flex gap-2 text-[15px] leading-snug">
              {r.startsWith('Matches') ? (
                <Check size={18} strokeWidth={3} className="mt-0.5 shrink-0 text-tick" aria-hidden />
              ) : (
                <Minus size={18} strokeWidth={3} className="mt-0.5 shrink-0 text-ink-faint" aria-hidden />
              )}
              <span className="line-clamp-2">{r}</span>
            </li>
          ))}
          {job.flags.map((f) => (
            <li key={f} className="notice self-start">{flagSentence(f)}</li>
          ))}
        </ul>
      )}

      <div className="mt-auto pt-4">
        {job.fit ? <FitRing fit={job.fit} /> : <p className="hand text-xl text-ink-soft">Not scored yet. Add your CV in Me.</p>}
      </div>
    </article>
  );
}
