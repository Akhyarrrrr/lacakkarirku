import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { and, eq, isNotNull } from 'drizzle-orm';
import { db } from '../src/lib/db';
import { applications, jobs, matches } from '../src/lib/schema';
import { addPending, parseReport } from './career-ops-format';

export { addPending, parseReport, pipelineLines } from './career-ops-format';

const STATE = join(__dirname, '.career-ops-sync.json');

const careerOpsDir = () => process.env.CAREER_OPS_DIR || 'D:\\PROJECT\\career-ops';

function lastSync(): number {
  try {
    return Number(JSON.parse(readFileSync(STATE, 'utf8')).lastImport) || 0;
  } catch {
    return 0;
  }
}

/** Sends jobs marked "Send to career-ops" to its inbox, and brings finished evaluations back as fit + summary. */
export async function syncCareerOps(): Promise<{ exported: number; imported: number }> {
  const dir = careerOpsDir();
  if (!existsSync(dir)) return { exported: 0, imported: 0 };

  const requested = await db
    .select({ jobId: jobs.id, userId: applications.userId, link: jobs.link, company: jobs.company, title: jobs.title })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .where(and(isNotNull(applications.deepEvalRequestedAt), eq(jobs.isDemo, false)));

  const inboxPath = join(dir, 'data', 'pipeline.md');
  mkdirSync(join(dir, 'data'), { recursive: true });
  const { text, added } = addPending(existsSync(inboxPath) ? readFileSync(inboxPath, 'utf8') : '', requested);
  if (added) writeFileSync(inboxPath, text);

  const since = lastSync();
  const started = Date.now();
  const reportsDir = join(dir, 'reports');
  let imported = 0;
  if (existsSync(reportsDir)) {
    for (const name of readdirSync(reportsDir)) {
      const path = join(reportsDir, name);
      if (!name.endsWith('.md') || statSync(path).mtimeMs <= since) continue;
      const report = parseReport(readFileSync(path, 'utf8'));
      if (!report?.url || report.score == null) continue;
      const owners = requested.filter((r) => r.link === report.url);
      if (!owners.length) continue;
      const fit = Math.min(5, Math.max(1, Math.round(report.score)));
      for (const { userId, jobId } of owners) {
        await db
          .insert(matches)
          .values({ userId, jobId, fit, method: 'career-ops', summary: report.summary, reasons: [`career-ops ${report.score}/5`], flags: [], updatedAt: new Date() })
          .onConflictDoUpdate({
            target: [matches.userId, matches.jobId],
            set: { fit, method: 'career-ops', summary: report.summary, reasons: [`career-ops ${report.score}/5`], updatedAt: new Date() },
          });
        imported++;
      }
    }
  }
  writeFileSync(STATE, JSON.stringify({ lastImport: started }));
  return { exported: added, imported };
}

