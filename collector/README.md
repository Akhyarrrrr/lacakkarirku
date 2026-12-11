# Laptop collector

Sources that only work from a home connection or need local tools run here, not on Vercel:

| Source | How |
|---|---|
| LinkedIn | public guest job search (last 24 h), 1.5 s between requests |
| Glints | the explore page's embedded Next.js data |
| Reddit | `agent-reach reddit search "<keyword> hiring remote"` |
| Liveness | re-reads saved jobs and fit ≥ 4 matches once a day; LinkedIn through its guest job endpoint, other sites by fetch, then `agent-reach web read` when blocked |

It writes straight to the database in `DATABASE_URL` (from `.env.local` / `.env`) and records each source in `source_runs` with runner `laptop`, so the Me page shows when it last ran.

Run once: `npx tsx collector/run.ts`

Schedule (every 2 h while logged on): `powershell -ExecutionPolicy Bypass -File collector/register-task.ps1`

Remove: `Unregister-ScheduledTask -TaskName 'LacakKarirku Collector' -Confirm:$false`

Output goes to `collector/collector.log` (not committed). A console window may flash briefly when it starts.
