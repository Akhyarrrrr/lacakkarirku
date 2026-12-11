import { and, desc, eq, gte, notExists, sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { GROQ_MODEL, getGroqClient } from '@/lib/ai';
import { applications, cvData, dismissals, jobs, matches } from '@/lib/schema';
import { userProfile } from './run';
import { parseBrief, type Brief } from './brief-parse';

export { parseBrief } from './brief-parse';

export const DAILY_BRIEFS = 20;

type BriefJob = { title: string; company: string; location: string | null; description: string | null };

export async function aiBrief(job: BriefJob, candidate: string): Promise<Brief | null> {
  const completion = await getGroqClient().chat.completions.create({
    model: GROQ_MODEL,
    response_format: { type: 'json_object' },
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content:
          'You compare one job posting with one candidate and answer in JSON only: {"fit": 1-5, "reasons": [up to 3 short sentences on why it fits or not], "redFlags": [up to 3 short concerns such as seniority, location limits, missing must-haves]}. 5 = apply today, 3 = possible, 1 = skip. Judge only from the text given; never invent requirements.',
      },
      {
        role: 'user',
        content: `CANDIDATE\n${candidate.slice(0, 3000)}\n\nJOB\n${job.title} at ${job.company} (${job.location || 'location not given'})\n${(job.description || '').slice(0, 3000)}`,
      },
    ],
  });
  return parseBrief(completion.choices[0]?.message?.content ?? '');
}

async function candidateText(userId: string) {
  const [cv] = await db
    .select({ fullText: cvData.fullText })
    .from(cvData)
    .where(eq(cvData.userId, userId))
    .orderBy(desc(cvData.isDefault), desc(cvData.updatedAt))
    .limit(1);
  if (cv?.fullText) return cv.fullText;
  const { profile } = await userProfile(userId);
  return `Target roles: ${profile.keywords.join(', ')}. Level: ${profile.level}. Locations: ${profile.locations.join(', ')}. Skills: ${profile.skills.join(', ') || 'not given'}.`;
}

export async function briefsToday(userId: string) {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(matches)
    .where(and(eq(matches.userId, userId), eq(matches.method, 'ai'), gte(matches.updatedAt, new Date(Date.now() - 86_400_000))));
  return row?.n ?? 0;
}

export async function saveBrief(userId: string, jobId: string, brief: Brief) {
  await db
    .update(matches)
    .set({ fit: brief.fit, reasons: brief.reasons, summary: brief.redFlags.join('\n') || null, method: 'ai', updatedAt: new Date() })
    .where(and(eq(matches.userId, userId), eq(matches.jobId, jobId)));
}

/** Briefs the best rule-scored jobs that have a real description, up to the daily cap. Stops early on rate limits or after `budgetMs`. */
export async function briefTopJobs(userId: string, max = DAILY_BRIEFS, budgetMs = 150_000): Promise<number> {
  const remaining = max - (await briefsToday(userId));
  if (remaining <= 0) return 0;
  const picks = await db
    .select({ jobId: jobs.id, title: jobs.title, company: jobs.company, location: jobs.location, description: jobs.description })
    .from(matches)
    .innerJoin(jobs, eq(jobs.id, matches.jobId))
    .where(
      and(
        eq(matches.userId, userId),
        eq(matches.method, 'rules'),
        gte(matches.fit, 3),
        eq(jobs.isActive, true),
        sql`length(coalesce(${jobs.description}, '')) > 300`,
        sql`not (${matches.flags} ?| array['stale','closed','remote-restricted','onsite-elsewhere','excluded-keyword'])`,
        notExists(db.select().from(dismissals).where(and(eq(dismissals.userId, userId), eq(dismissals.jobId, jobs.id)))),
        notExists(db.select().from(applications).where(and(eq(applications.userId, userId), eq(applications.jobId, jobs.id)))),
      ),
    )
    .orderBy(desc(matches.fit), sql`${jobs.postedAt} desc nulls last`)
    .limit(remaining);
  const candidate = await candidateText(userId);
  const started = Date.now();
  let done = 0;
  for (const job of picks) {
    if (Date.now() - started > budgetMs) break;
    try {
      const brief = await aiBrief(job, candidate);
      if (brief) {
        await saveBrief(userId, job.jobId, brief);
        done++;
      }
    } catch (e) {
      if ((e as { status?: number }).status === 429) break;
      console.error('[brief]', job.jobId, e instanceof Error ? e.message : e);
    }
  }
  return done;
}

export { candidateText };
