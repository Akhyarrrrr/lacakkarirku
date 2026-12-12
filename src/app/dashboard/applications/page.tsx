import { and, desc, eq, sql } from 'drizzle-orm';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { STAGES, defaultStage, stageOf, type StageKey } from '@/lib/application-stages';
import { auth } from '@/lib/auth-session';
import { db } from '@/lib/db';
import { PageHeader } from '@/components/PageHeader';
import { ago, shortDate } from '@/lib/job-display';
import { applications, jobs } from '@/lib/schema';

export const dynamic = 'force-dynamic';

const HL: Record<StageKey, string> = { saved: 'bg-lemon', applied: 'bg-sky', process: 'bg-pink', closed: 'bg-mint' };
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
      <PageHeader
        title="Applications"
        mark="mark mark-sky"
        note={rows.length ? `${counts.applied + counts.process} moving, ${counts.process} in process. Keep going!` : 'Your saved jobs will land here.'}
      />
      <nav aria-label="Stages" className="mt-5 grid grid-cols-4 gap-2">
        {STAGES.map((s) => (
          <Link
            key={s.key}
            href={`/dashboard/applications?stage=${s.key}`}
            aria-current={s.key === stage ? 'page' : undefined}
            className={`flex min-h-14 flex-col items-center justify-center rounded-[var(--radius-control)] border-2 px-1 text-center text-[13px] font-bold leading-tight transition-colors ${s.key === stage ? `border-ink ${HL[s.key]} text-ink` : 'border-rule-soft bg-paper text-ink-soft hover:border-rule'}`}
          >
            <span>{s.label}</span>
            <span className="hand num text-[20px] leading-none">{counts[s.key]}</span>
          </Link>
        ))}
      </nav>

      {shown.length ? (
        <ul className="mt-4 flex flex-col gap-3">
          {shown.map((a) => {
            const next = nextAction(a, now);
            return (
              <li key={a.id}>
                <Link href={`/dashboard/applications/${a.id}`} className="box block p-4 transition-transform active:translate-y-0.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate font-semibold text-ink-soft">{a.company}</p>
                    <span className={`shrink-0 rounded-md px-2 text-xs font-bold ${HL[stageOf(a.status)]}`}>{a.status}</span>
                  </div>
                  <p className="head mt-1 text-[length:var(--text-lg)]">{a.title}</p>
                  <p className={next.urgent ? 'hand num mt-1.5 text-xl text-pen' : 'num mt-2 text-sm text-ink-soft'}>{next.text}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="box mt-5 p-5">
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
