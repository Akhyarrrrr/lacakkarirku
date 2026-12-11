import { and, desc, eq, sql } from 'drizzle-orm';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { STAGES, defaultStage, stageOf, type StageKey } from '@/lib/application-stages';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { ago, shortDate } from '@/lib/job-display';
import { applications, jobs } from '@/lib/schema';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Applications' };

function nextAction(a: { status: string; followUpAt: Date | null; appliedAt: Date | null; createdAt: Date | null; lastStatusChangedAt: Date | null }, now: Date) {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  if (a.followUpAt && ['Applied', 'Assessment', 'Interview', 'Offer'].includes(a.status)) {
    const late = a.followUpAt < startOfToday;
    return { text: late ? `Follow-up was due ${shortDate(a.followUpAt)}` : `Follow up ${shortDate(a.followUpAt)}`, urgent: a.followUpAt <= new Date(startOfToday.getTime() + 86_399_999) };
  }
  if (a.status === 'Saved') return { text: `Saved ${ago(a.createdAt, now)} · apply or let it go`, urgent: false };
  if (a.status === 'Applied') return { text: `Applied ${ago(a.appliedAt, now)} · no follow-up set`, urgent: false };
  return { text: `${a.status} since ${shortDate(a.lastStatusChangedAt ?? now)}`, urgent: false };
}

export default async function ApplicationsPage({ searchParams }: { searchParams: Promise<{ stage?: string }> }) {
  const { userId } = await auth();
  if (!userId) redirect('/sign-in');
  const rows = await db
    .select({
      id: applications.id,
      status: applications.status,
      followUpAt: applications.followUpAt,
      appliedAt: applications.appliedAt,
      createdAt: applications.createdAt,
      lastStatusChangedAt: applications.lastStatusChangedAt,
      title: jobs.title,
      company: jobs.company,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(and(eq(applications.userId, userId)))
    .orderBy(sql`${applications.followUpAt} asc nulls last`, desc(applications.updatedAt));

  const counts = { saved: 0, applied: 0, process: 0, closed: 0 } as Record<StageKey, number>;
  for (const r of rows) counts[stageOf(r.status)]++;
  const asked = (await searchParams).stage;
  const stage = STAGES.some((s) => s.key === asked) ? (asked as StageKey) : defaultStage(counts);
  const shown = rows.filter((r) => stageOf(r.status) === stage);
  const now = new Date();

  return (
    <>
      <header>
        <h1 className="head text-[length:var(--text-2xl)]">Applications</h1>
        <div className="mt-3 h-[var(--rule-heavy)] bg-ink" />
      </header>
      <nav aria-label="Stages" className="mt-4 grid grid-cols-4 rounded-[var(--radius-control)] border-2 border-ink p-1">
        {STAGES.map((s) => (
          <Link
            key={s.key}
            href={`/dashboard/applications?stage=${s.key}`}
            aria-current={s.key === stage ? 'page' : undefined}
            className={`flex min-h-11 flex-col items-center justify-center rounded-[6px] px-1 text-center text-[13px] font-semibold leading-tight ${s.key === stage ? 'bg-ink text-paper' : 'text-ink-soft'}`}
          >
            <span>{s.label}</span>
            <span className="num text-xs font-normal opacity-80">{counts[s.key]}</span>
          </Link>
        ))}
      </nav>

      {shown.length ? (
        <ul className="mt-4 flex flex-col gap-3">
          {shown.map((a) => {
            const next = nextAction(a, now);
            return (
              <li key={a.id}>
                <Link href={`/dashboard/applications/${a.id}`} className="box block p-4">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-semibold">{a.company}</p>
                    <span className="shrink-0 text-sm text-ink-soft">{a.status}</span>
                  </div>
                  <p className="head mt-1 text-[length:var(--text-lg)]">{a.title}</p>
                  <p className={`num mt-2 text-sm ${next.urgent ? 'font-semibold text-pen' : 'text-ink-soft'}`}>{next.text}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="box mt-4 p-5">
          <p className="font-semibold">Nothing {stage === 'process' ? 'in process' : stage === 'closed' ? 'closed' : stage} yet.</p>
          <p className="meta mt-1">
            {stage === 'saved' ? 'Swipe right on Today to save a job here.' : 'Open a saved job and tap “I applied” to move it along.'}
          </p>
          <Link className="btn mt-4" href="/dashboard">Go to Today</Link>
        </div>
      )}
    </>
  );
}
