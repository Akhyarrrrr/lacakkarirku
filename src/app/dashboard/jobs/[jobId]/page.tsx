import { and, desc, eq } from 'drizzle-orm';
import { Check, Minus } from 'lucide-react';
import { notFound, redirect } from 'next/navigation';
import { BackButton } from '@/components/BackButton';
import { FitRing } from '@/components/FitRing';
import { JobActions } from '@/components/job/JobActions';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { isDemoUser } from '@/lib/demo';
import type { Flag } from '@/lib/fit/flags';
import { ago, fitLabel, flagSentence, methodLine, placeLine, salaryLine, sourcesLine } from '@/lib/job-display';
import { applications, cvData, jobs, matches } from '@/lib/schema';

export const dynamic = 'force-dynamic';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export default async function JobPage({ params }: { params: Promise<{ jobId: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  const { jobId } = await params;
  if (!UUID.test(jobId)) notFound();

  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId));
  const demo = await isDemoUser(userId);
  if (!job || job.isDemo !== demo) notFound();

  const [[match], [application], cvs] = await Promise.all([
    db.select().from(matches).where(and(eq(matches.userId, userId), eq(matches.jobId, jobId))),
    db.select().from(applications).where(and(eq(applications.userId, userId), eq(applications.jobId, jobId))),
    db
      .select({ id: cvData.id, name: cvData.name, isDefault: cvData.isDefault })
      .from(cvData)
      .where(eq(cvData.userId, userId))
      .orderBy(desc(cvData.isDefault), desc(cvData.updatedAt)),
  ]);

  const now = new Date();
  const sources = job.sources.length ? job.sources : [job.source];
  const fit = match?.fit ?? null;
  const reasons = strings(match?.reasons);
  const flags = strings(match?.flags) as Flag[];
  const salary = salaryLine(job.salaryMin, job.salaryMax, job.currency);
  const hasAiBrief = match?.method === 'ai' || match?.method === 'career-ops';

  return (
    <article>
      <BackButton fallback="/dashboard" />
      <span className="tape mt-4">via {sourcesLine(sources)}</span>
      <p className="meta num mt-3">
        Posted {ago(job.postedAt ?? job.createdAt, now)} · seen {ago(job.lastSeenAt, now)}
      </p>
      <h1 className="head mt-2 text-[length:var(--text-2xl)]"><span className="mark">{job.title}</span></h1>
      <p className="mt-3 text-lg font-semibold">{job.company}</p>
      <p className="meta mt-1">
        {placeLine(job.location ?? '', job.workMode)}
        {salary && <> · <span className="num">{salary}</span></>}
      </p>
      {job.liveStatus === 'closed' && <p className="notice mt-3 inline-block">This posting looks closed.</p>}
      <section aria-labelledby="fit-heading" className="box mt-6 p-5">
        <div className="flex items-center gap-4">
          <FitRing fit={fit} size={64} label={false} />
          <div>
            <h2 id="fit-heading" className="text-lg font-bold">{fitLabel(fit)}{fit ? <span className="sr-only">, {fit} of 5</span> : null}</h2>
            <p className="meta">{match ? methodLine(match.method) : 'Add your CV or skills in Me to get a score.'}</p>
          </div>
        </div>
        {(reasons.length > 0 || flags.length > 0) && (
          <ul className="mt-4 flex flex-col gap-2">
            {reasons.map((r) => (
              <li key={r} className="flex gap-2 text-[15px] leading-relaxed">
                {r.startsWith('Matches') ? (
                  <Check size={18} strokeWidth={3} className="mt-1 shrink-0 text-tick" aria-hidden />
                ) : (
                  <Minus size={18} strokeWidth={3} className="mt-1 shrink-0 text-ink-faint" aria-hidden />
                )}
                {r}
              </li>
            ))}
            {flags.map((f) => (
              <li key={f} className="notice self-start">{flagSentence(f)}</li>
            ))}
          </ul>
        )}
      </section>
      {match?.summary && (
        <section aria-label="Evaluation summary" className="postit mt-5 p-4">
          <p className="text-[15px] leading-relaxed">{match.summary}</p>
        </section>
      )}

      <JobActions
        jobId={job.id}
        link={job.link}
        application={application ? { id: application.id, status: application.status, careerOpsAt: application.deepEvalRequestedAt?.toISOString() ?? null } : null}
        cvs={cvs}
        // The demo cannot ask the AI (403), so it is not offered there.
        hasAiBrief={hasAiBrief || demo}
      />

      <section aria-labelledby="posting" className="mt-10">
        <h2 id="posting" className="head text-[length:var(--text-lg)]"><span className="mark mark-sky">The posting</span></h2>
        <div className="mt-3 max-w-prose whitespace-pre-line text-[15px] leading-relaxed">
          {job.description?.trim() || 'The source did not include a description. Open the posting to read it in full.'}
        </div>
      </section>
    </article>
  );
}
