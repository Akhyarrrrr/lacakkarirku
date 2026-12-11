# LacakKarirku v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn LacakKarirku into Yar's daily iPhone inbox of fresh, deduplicated, scored jobs from every reachable source, with triage, application tracking, push reminders, a career-ops bridge, and a portfolio demo.

**Architecture:** Keep the Next.js 16 + Better Auth + Neon/Drizzle app on Vercel. Sources become fetch-only adapters feeding one shared pipeline (normalise → dedupe → freshness → score → record run). Server adapters run on a daily schedule; login-walled/blocked sources run from a laptop collector (tsx script + Windows Task Scheduler) that writes to Neon directly; job-alert emails arrive through a Gmail Apps Script; iPhone adds links through a Shortcut.

**Tech Stack:** Next.js 16.2.7, React 19.2.4, TypeScript, Tailwind 4, Better Auth, Drizzle + Neon, Groq, cheerio, axios. New: `tsx` (dev), `motion`, `web-push`. Tests: Node test runner via `tsx --test`.

**Spec:** `docs/superpowers/specs/2026-12-11-lacakkarirku-v2-design.md`

## Global Constraints

- Node 24. Before writing Next.js code, read the matching page in `node_modules/next/dist/docs/`. Check library APIs (Better Auth, web-push, motion, Groq, tsx) against current docs (Context7) before use.
- No `export const runtime = 'edge'`.
- New dependencies allowed: `tsx` (dev), `motion`, `web-push`. Anything else: ask Yar.
- Database migrations are additive only (new columns nullable or defaulted, new tables). V1 must keep working until release.
- **Ask Yar before:** any write to the production Neon database, `git push`, deploys, registering the Windows scheduled task. Local commits are approved with this plan.
- Commits use Yar's configured git identity (Akhyarrrrr); no AI attribution lines. Never commit `.env*`, cookies, HAR files, agent-reach sessions.
- UI copy in English. Touch targets ≥ 44 px. Motion 150–250 ms; `prefers-reduced-motion` turns movement into fades. Swipe is never the only way to act.
- Freshness: a job is fresh for 14 days from `postedAt` (or first seen when missing). Not seen for 14 days → inactive. Inactive > 60 days and not referenced by `applications`/`matches`/`dismissals` → deleted.
- Fit is an integer 1–5. AI briefs: max 20 per day. Instant alerts: fit ≥ 4, max 3 per day. Digest: 07:00 WIB (00:00 UTC). Server collection: 05:00 WIB (22:00 UTC).
- Scraped content is never rendered on public routes. App routes send `noindex`.
- Pure logic (normalise, score, flags, parsers) lives in files with no DB/env imports so it is unit-testable.

## Review Focus

1. **One job, three sources, different titles** ("Frontend Engineer" on LinkedIn, "Front-End Engineer (Remote)" on Glints, "Frontend Engineer - Jakarta" from an alert email) → one card listing all three sources. Test: Task 5 `fingerprint` cases.
2. **A source returns a Cloudflare page, empty JSON, or times out** → its run is recorded with an error, existing jobs are untouched (not deactivated), other sources finish. Test: Task 8 `runSources` with a throwing adapter.
3. **A job without a posted date** → treated as posted when first seen; not flagged stale on day one. Test: Task 13 `jobFlags`.
4. **The AI invents a job URL while reading an alert email** → dropped because it is not one of the email's own links. Test: Task 25 `keepKnownLinks`.
5. **Indonesian job text** ("minimal 3 tahun pengalaman", "WFH", "Jakarta Selatan", "Remote (Indonesia)") → seniority, work mode and remote scope detected. Tests: Task 5 `detectRemoteScope`/`detectWorkMode`, Task 13 seniority flag.

---

## Phase 0 — Clean slate (≈ ½ evening)

### Task 1: Archive Codex work and restore a clean `main`

**Files:** git only. Cherry-pick back: `src/lib/dashboard-return.ts`, the `next` redirect in `src/proxy.ts`, the auth guard in `src/app/dashboard/layout.tsx`, the redirect use in `src/components/AuthForm.tsx`.

- [ ] **Step 1:** `git switch -c archive/codex-redesign-2026-12`; check `git status` (no `.env*`, `.next`, `tsconfig.tsbuildinfo`); `git add -A`; commit "chore: archive Codex redesign (preview app + partial port)".
- [ ] **Step 2:** `git switch main`. Expected: working tree clean, `src/app/page.tsx` is the V1 landing.
- [ ] **Step 3:** `git checkout archive/codex-redesign-2026-12 -- src/lib/dashboard-return.ts src/proxy.ts src/app/dashboard/layout.tsx`, then port only the `next`-param redirect into the V1 `AuthForm.tsx` (`dashboardReturn(searchParams.get('next'))` after sign-in).
- [ ] **Step 4:** `npm run lint && npx tsc --noEmit && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit "fix: return to the requested dashboard page after sign-in".

### Task 2: Test runner

**Files:** Modify `package.json`; Create `src/lib/dashboard-return.test.ts`.

- [ ] **Step 1:** `npm i -D tsx`; script `"test": "tsx --test \"src/**/*.test.ts\" \"collector/**/*.test.ts\""`; remove the `preview:*` scripts (preview lives on the archive branch).
- [ ] **Step 2:** Tests for `dashboardReturn`: `null → '/dashboard'`; `'/dashboard/jobs?x=1' → same`; `'https://evil.com' → '/dashboard'`; `'/dashboard/../admin' → '/dashboard'`; `'/\\evil' → '/dashboard'`.
- [ ] **Step 3:** `npm test`. Expected: 5 passing. (If globs do not expand on Windows, list files via `scripts/test.mjs` with `fs.globSync`.)
- [ ] **Step 4:** Commit "test: add node test runner via tsx".

### Task 3: Close sign-up (before any new data lands in the shared DB)

**Files:** Modify `src/lib/auth.ts`, `src/components/AuthForm.tsx`, `src/app/(auth)/sign-up/[[...sign-up]]/page.tsx`, `.env.example`; Create `src/lib/allowlist.ts`, `src/lib/allowlist.test.ts`.

**Interfaces:** Produces `isAllowedEmail(email: string, list = process.env.ALLOWED_EMAILS): boolean` (comma-separated, case-insensitive, trimmed; empty or missing list → false).

- [ ] **Step 1:** Tests: `isAllowedEmail('A@X.com', 'a@x.com, b@y.com') === true`; `('c@z.com', 'a@x.com') === false`; `('a@x.com', '') === false`; `('a@x.com', undefined) === false`.
- [ ] **Step 2:** Run → FAIL. Implement. Run → PASS.
- [ ] **Step 3:** Reject user creation in Better Auth when `!isAllowedEmail(email)` (database create hook; confirm the current API). Sign-up shows "Sign-up is closed. Try the demo instead." for other emails.
- [ ] **Step 4:** Verify locally: non-listed email → message; listed email → verification email requested.
- [ ] **Step 5:** Commit "feat: restrict sign-up to allow-listed emails".
- [ ] **Step 6 (ASK YAR):** Set `ALLOWED_EMAILS` on Vercel, push `main`, deploy. Yar then signs up on production.

---

## Phase 1 — Source engine (≈ 3 evenings)

### Task 4: Schema v2 migration

**Files:** Modify `src/lib/schema.ts`; Create `drizzle/0004_v2_inbox.sql` (via `npx drizzle-kit generate`, reviewed by hand).

Adds exactly spec §7.3:
- `jobs`: `fingerprint text`, `external_id text`, `sources text[] default '{}'`, `remote_scope text default 'unknown'`, `work_mode text default 'unknown'`, `last_seen_at timestamp default now()`, `live_status text default 'unknown'`, `live_checked_at timestamp`, `is_demo boolean not null default false`; indexes on `fingerprint` and `(is_active, posted_at)`.
- `career_profiles`: `keywords text[]`, `locations text[]`, `exclude_keywords text[]`, `level text`.
- `matches`: `fit smallint`, `reasons jsonb`, `flags jsonb`, `method text default 'rules'`, `summary text`, `updated_at timestamp default now()`.
- `applications`: `deep_eval_requested_at timestamp`, `events jsonb default '[]'`.
- New `dismissals(user_id text, job_id uuid → jobs.id, created_at)`, unique `(user_id, job_id)`.
- New `push_subscriptions(id uuid pk, user_id text, endpoint text unique, p256dh text, auth text, created_at)`.
- New `push_log(id uuid pk, user_id text, kind text, sent_at timestamp default now())`.
- New `source_runs(id uuid pk, source text, runner text, started_at, finished_at, found int, inserted int, updated int, error text)`.

- [ ] **Step 1:** Edit schema, generate SQL; confirm it contains only `ADD COLUMN` / `CREATE TABLE` / `CREATE INDEX`.
- [ ] **Step 2:** `npx tsc --noEmit && npm run build`. Expected: pass.
- [ ] **Step 3:** Commit "feat(db): add v2 inbox columns and tables".
- [ ] **Step 4 (ASK YAR):** `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 --single-transaction -f drizzle/0004_v2_inbox.sql`; re-check `applications` = 0, then delete old jobs (approved): `DELETE FROM matches; DELETE FROM jobs;`. Verify `jobs` = 0 and the live V1 site still loads.

### Task 5: Normalisation and fingerprint

**Files:** Create `src/lib/jobs/types.ts`, `src/lib/jobs/normalize.ts`, `src/lib/jobs/normalize.test.ts`.

**Interfaces (produces):**
```ts
// types.ts
export type Runner = 'server' | 'laptop' | 'email' | 'manual';
export type RemoteScope = 'indonesia' | 'worldwide' | 'restricted' | 'unknown';
export type WorkMode = 'remote' | 'hybrid' | 'onsite' | 'unknown';
export type RawJob = { source: string; title: string; company: string; link: string;
  location?: string; description?: string; postedAt?: Date | string | null;
  salaryMin?: number; salaryMax?: number; currency?: string; externalId?: string; jobType?: string };
export type NormalizedJob = { source: string; title: string; company: string; link: string;
  location: string; description: string; postedAt: Date | null; fingerprint: string;
  remoteScope: RemoteScope; workMode: WorkMode; externalId: string | null;
  salaryMin: number | null; salaryMax: number | null; currency: string | null };
export type SearchProfile = { keywords: string[]; locations: string[]; excludeKeywords: string[];
  level: 'junior' | 'mid' | 'senior' | null; skills: string[] };
export type SourceAdapter = { name: string; runner: Runner; fetch(p: SearchProfile): Promise<RawJob[]> };
```
`normalize.ts`: `fingerprint(company: string, title: string): string`, `detectRemoteScope(text: string): RemoteScope`, `detectWorkMode(text: string): WorkMode`, `cleanLink(url: string): string` (drops `utm_*`, `refId`, `trackingId`, `trk`, `position`, `pageNum`), `normalizeJob(raw: RawJob): NormalizedJob | null` (null when title/company/link missing or link is not http(s)).

- [ ] **Step 1:** Tests:
  - `fingerprint('Xendit','Frontend Engineer')` = `fingerprint('XENDIT ','Front-End Engineer (Remote)')` = `fingerprint('Xendit','Frontend Engineer - Jakarta')`.
  - `fingerprint('PT Xendit Indonesia','Frontend Engineer')` = `fingerprint('Xendit','Frontend Engineer')`.
  - `fingerprint('Xendit','Frontend Engineer')` ≠ `…'Backend Engineer'` and ≠ `…'Senior Frontend Engineer'`.
  - `detectRemoteScope`: `'Remote (Indonesia)'→'indonesia'`, `'Remote - Worldwide'→'worldwide'`, `'Anywhere in the world'→'worldwide'`, `'Remote, US only'→'restricted'`, `'Remote - EMEA'→'restricted'`, `'Jakarta Selatan'→'unknown'`.
  - `detectWorkMode`: `'WFH'→'remote'`, `'Hybrid - Jakarta'→'hybrid'`, `'Kerja dari kantor, Jakarta'→'onsite'`, `''→'unknown'`.
  - `cleanLink('https://id.linkedin.com/jobs/view/x-123?refId=a&trackingId=b') === 'https://id.linkedin.com/jobs/view/x-123'`.
  - `normalizeJob` with empty title → null; with `link: 'javascript:alert(1)'` → null.
- [ ] **Step 2:** `npx tsx --test src/lib/jobs/normalize.test.ts` → FAIL.
- [ ] **Step 3:** Implement. Fingerprint: lowercase, strip diacritics, strip company suffixes (`pt`, `tbk`, `inc`, `ltd`, `llc`, `indonesia`), drop bracketed text and a trailing `- <anything>` from the title, map `front-end|front end→frontend`, `full-stack|full stack→fullstack`, `back-end→backend`, keep seniority words, join `company|title`.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit "feat(jobs): normalise jobs and fingerprint duplicates".

### Task 6: Ingest pipeline

**Files:** Create `src/lib/jobs/merge.ts`, `src/lib/jobs/merge.test.ts`, `src/lib/jobs/ingest.ts`.

**Interfaces:**
- Consumes: Task 5.
- `mergeJob(existing: { sources: string[]; postedAt: Date | null; description: string | null } | null, incoming: NormalizedJob): { action: 'insert' | 'update'; sources: string[]; postedAt: Date | null; description: string }` (pure).
- `ingestJobs(source: string, runner: Runner, raws: RawJob[]): Promise<{ found: number; inserted: number; updated: number }>` — normalise, load existing rows by fingerprint (`inArray`), insert/update, set `lastSeenAt = now()`, `isActive = true`.
- `recordRun(source: string, runner: Runner, fn: () => Promise<{ found: number; inserted: number; updated: number }>): Promise<void>` — writes `source_runs`, stores the error message, never throws.

- [ ] **Step 1:** Tests for `mergeJob`: null → insert with `[source]`; existing `['LinkedIn']` + Glints → update `['LinkedIn','Glints']`; same source again → no duplicate; keeps earlier `postedAt`; keeps the longer description.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Implement `ingestJobs` and `recordRun` with `db` from `src/lib/db.ts`; `npx tsc --noEmit`.
- [ ] **Step 4:** Commit "feat(jobs): shared ingest pipeline with run records".

### Task 7: Search profile

**Files:** Create `src/lib/profile.ts`.

**Interfaces:** `getSearchProfile(): Promise<SearchProfile>` — merges non-demo users' `career_profiles` plus default CV skills. Defaults when empty: keywords `['frontend','fullstack','react','next.js','software engineer','web developer']`, locations `['Indonesia','Remote']`, excludeKeywords `['principal','staff engineer','intern']`, level `'junior'`.

- [ ] **Step 1:** Implement; `npx tsc --noEmit`.
- [ ] **Step 2:** Commit "feat: search profile drives every source".

### Task 8: Server source adapters

**Files:** Create `src/lib/sources/{remotive,remoteok,jobicy,wwr,himalayas,kalibrr,dealls}.ts`, `src/lib/sources/index.ts`, `src/lib/sources/__fixtures__/*`, `src/lib/sources/sources.test.ts`, `scripts/run-server-sources.ts`. Delete `src/lib/scrapers/` after porting. Modify `src/app/api/scrape/route.ts` to call `runSources`.

**Interfaces:**
- Each file exports pure `map<Name>(payload: unknown): RawJob[]` and an adapter (`SourceAdapter`, runner `'server'`) whose `fetch` calls the endpoint per profile keyword (max 6 keywords, 10 s timeout, 300 ms gap).
- Endpoints: Remotive `https://remotive.com/api/remote-jobs?search=<k>`; RemoteOK `https://remoteok.com/api` (skip element 0); Jobicy `https://jobicy.com/api/v2/remote-jobs?count=50&tag=<k>`; WWR RSS `…/categories/remote-full-stack-programming-jobs.rss` and `…/remote-front-end-programming-jobs.rss`; Himalayas `https://himalayas.app/jobs/api/search?q=<k>` (fallback `/jobs/api?limit=100` + keyword filter, follow `nextCursor` ≤ 3 pages); Kalibrr `https://www.kalibrr.com/kjs/job_board/search?limit=50&offset=0&text=<k>`; Dealls `https://api.sejutacita.id/v1/explore-job/job?page=1&limit=50&search=<k>`.
- `index.ts`: `serverSources: SourceAdapter[]`; `runSources(adapters: SourceAdapter[], profile: SearchProfile, deps = { recordRun, ingestJobs }): Promise<void>` — 3 adapters at a time, each through `deps.recordRun(name, runner, () => adapter.fetch(profile).then(r => deps.ingestJobs(name, runner, r)))`.

- [ ] **Step 1:** Save fixtures with `curl`, trimmed to 3 items. Tests: every `map…` returns ≥ 1 job with title, company and an https link; Kalibrr/Dealls carry location and posted date; RemoteOK skips its notice element.
- [ ] **Step 2 (Review Focus 2):** Test `runSources` with stub deps: one adapter throws, one returns 1 job → both attempted, the error is recorded, `ingestJobs` is called once.
- [ ] **Step 3:** FAIL → implement → PASS.
- [ ] **Step 4 (ASK YAR, once — covers running collectors against prod in Tasks 8–14):** `npx tsx scripts/run-server-sources.ts`. Expected: one `source_runs` row per source, jobs > 0, no Arbeitnow/Upwork.
- [ ] **Step 5:** Commit "feat(sources): fetch-only adapters incl. Himalayas, Kalibrr, Dealls; drop dead scrapers".

### Task 9: Company boards (Greenhouse, Lever, Ashby)

**Files:** Create `src/lib/sources/ats.ts`, `src/lib/sources/boards.json`, `src/lib/sources/__fixtures__/{greenhouse,lever,ashby}.json`; tests in `sources.test.ts`.

**Interfaces:** `boards.json` = `{ "greenhouse": string[]; "lever": string[]; "ashby": string[] }`. `mapGreenhouse/mapLever/mapAshby(payload: unknown, company: string): RawJob[]`. Endpoints: `https://boards-api.greenhouse.io/v1/boards/{slug}/jobs?content=true`, `https://api.lever.co/v0/postings/{slug}?mode=json`, `https://api.ashbyhq.com/posting-api/job-board/{slug}`. Adapter `atsSource` fetches all boards 6 at a time and keeps jobs whose title matches a profile keyword and whose location is remote, Indonesia, APAC, worldwide or blank.

- [ ] **Step 1:** Tests on fixtures: each mapper yields title/company/link/location; the filter drops "Account Executive" and keeps "Senior Frontend Engineer".
- [ ] **Step 2:** FAIL → implement → PASS. Seed `boards.json` with `gitlab` (greenhouse) and `linear` (ashby); Task 12 fills it.
- [ ] **Step 3:** Commit "feat(sources): employer boards via Greenhouse, Lever, Ashby".

### Task 10: Schedules and freshness

**Files:** Create `src/lib/jobs/freshness.ts`, `src/app/api/cron/collect/route.ts`, `src/app/api/cron/daily/route.ts`; Modify `vercel.json`; Delete `src/app/api/cron/scrape/route.ts`.

**Interfaces:** `expireJobs(now = new Date()): Promise<{ deactivated: number; deleted: number }>` per Global Constraints; never deletes referenced jobs. Both routes require `Authorization: Bearer ${CRON_SECRET}` (reuse the existing check). `collect` → `runSources([...serverSources, atsSource], await getSearchProfile())`. `daily` → `expireJobs`, then scoring (Task 14), AI briefs (Task 15), digest (Task 26), demo reset (Task 28), each wired in when its task lands.

- [ ] **Step 1:** Load the `vercel-schedules` skill; schedule `collect` `0 22 * * *` and `daily` `0 0 * * *` (UTC) with Schedules if the plan supports it, else `crons` in `vercel.json`.
- [ ] **Step 2:** Verify: `curl -H "Authorization: Bearer $CRON_SECRET" localhost:3000/api/cron/collect` → 200 with per-source results; no header → 401.
- [ ] **Step 3:** Commit "feat: daily collection and freshness schedules".

### Task 11: Laptop collector

**Files:** Create `collector/run.ts`, `collector/linkedin.ts`, `collector/glints.ts`, `collector/reddit.ts`, `collector/__fixtures__/{linkedin.html,glints.html,reddit.json}`, `collector/collector.test.ts`, `collector/register-task.ps1`, `collector/README.md`; add `collector/collector.log` to `.gitignore`.

**Interfaces:**
- Consumes: `SourceAdapter`, `runSources`, `getSearchProfile`.
- `mapLinkedInGuest(html: string): RawJob[]` — `li` cards: `h3.base-search-card__title`, `h4.base-search-card__subtitle`, `.job-search-card__location`, `a.base-card__full-link[href]`, `time[datetime]`. Endpoint `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=<k>&location=<l>&f_TPR=r86400&start=<0|25>`, 1.5 s between requests.
- `mapGlints(html: string): RawJob[]` — parse `script#__NEXT_DATA__`, walk the Apollo state for job objects; link `https://glints.com/id/opportunities/jobs/<slug>/<id>`. Endpoint `https://glints.com/id/opportunities/jobs/explore?keyword=<k>&country=ID`.
- `mapRedditSearch(json: unknown): RawJob[]` — from `agent-reach reddit search "<k> hiring remote" --limit 20` (`items[]`); keep posts whose title contains "hiring" (case-insensitive).
- `isClosedText(text: string): boolean` — true for "No longer accepting applications", "Tidak lagi menerima lamaran", "This job has expired", "Lowongan ini sudah ditutup", "position has been filled". `checkLiveness(limit = 30): Promise<number>` — for Saved applications' jobs and fit ≥ 4 inbox jobs with `liveCheckedAt` older than 24 h: `agent-reach linkedin read <url>` for LinkedIn links, `agent-reach web read <url>` otherwise; sets `liveStatus` (`closed` when `isClosedText`, else `open`) and `liveCheckedAt`; closed → `isActive = false` unless an application references it.
- `run.ts`: loads `.env.local`, runs `[linkedin, glints, reddit]` via `runSources` (runner `'laptop'`), then `checkLiveness()`, `syncCareerOps()` (Task 27) and instant alerts (Task 26); exits 0 even when a step fails.
- `register-task.ps1`: `Register-ScheduledTask` "LacakKarirku Collector", every 2 h, only when logged on, start when available, runs `npx tsx collector/run.ts` in the repo, appends to `collector/collector.log`.

- [ ] **Step 1:** Save fixtures. Tests: LinkedIn fixture → 10 jobs with `/jobs/view/` links and dates; Glints fixture → ≥ 3 jobs; Reddit keeps hiring posts only; `isClosedText` true for the Indonesian and English phrases above, false for a normal job description.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** `npx tsx collector/run.ts`. Expected: `source_runs` rows with runner `laptop`; LinkedIn jobs from the last 24 h.
- [ ] **Step 4 (ASK YAR):** run `collector/register-task.ps1`; verify `Get-ScheduledTask "LacakKarirku Collector"`.
- [ ] **Step 5:** Commit "feat(collector): laptop collector for LinkedIn, Glints, Reddit".

### Task 12: Board discovery

**Files:** Create `collector/discover-boards.ts`, `collector/discover.test.ts`, `collector/indonesia-companies.txt` (~40 careers URLs of Indonesian tech companies).

**Interfaces:** `boardFromHtml(html: string): { ats: 'greenhouse' | 'lever' | 'ashby'; slug: string } | null` — matches `boards.greenhouse.io/<slug>`, `job-boards.greenhouse.io/<slug>`, `jobs.lever.co/<slug>`, `jobs.ashbyhq.com/<slug>`. Inputs: remoteintech `src/companies/*.md` with `region: worldwide|asia-pacific` (shallow clone to a temp dir), career-ops `portals.yml` (if installed, Task 27), `indonesia-companies.txt`. Fetch each careers URL, detect, confirm the board API returns 200, write sorted/deduped `src/lib/sources/boards.json`.

- [ ] **Step 1:** Tests: `…boards.greenhouse.io/gitlab/jobs/123…` → `{ats:'greenhouse',slug:'gitlab'}`; `jobs.ashbyhq.com/linear` → ashby; nothing → null.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Run (read-only, ~10 min). Expected: ≥ 80 boards. Commit "feat: discover employer boards from remoteintech and career-ops".

---

## Phase 2 — Fit and inbox (≈ 2 evenings)

### Task 13: Skills, flags, rules score

**Files:** Create `src/lib/fit/skills.ts`, `src/lib/fit/flags.ts`, `src/lib/fit/score.ts`, `src/lib/fit/fit.test.ts`. Delete `src/lib/matcher.ts`, `src/lib/profile-fit.ts`, `src/lib/match-breakdown.ts` once callers move (Task 14).

**Interfaces:**
- `SKILLS: Record<string, string[]>` (canonical → aliases, ~120 entries, e.g. `'next.js': ['nextjs','next js']`); `extractSkills(text: string): string[]` (word-boundary matching).
- `type Flag = 'stale' | 'closed' | 'onsite-elsewhere' | 'remote-restricted' | 'too-senior' | 'excluded-keyword'`; `jobFlags(job: { postedAt: Date | null; firstSeenAt: Date; liveStatus: string; workMode: WorkMode; remoteScope: RemoteScope; location: string; title: string; description: string }, profile: SearchProfile, now: Date): Flag[]` (callers pass `firstSeenAt = jobs.createdAt`).
- `type Fit = { fit: 1 | 2 | 3 | 4 | 5; matched: string[]; missing: string[]; flags: Flag[]; reasons: string[] }`; `scoreJob(job, candidateSkills: string[], profile: SearchProfile, now: Date): Fit`. Coverage = matched ÷ required (required = `extractSkills(title + description)`); fit = 1 + round(4 × coverage) when required ≥ 2, else 3; −1 (min 1) with `too-senior` or `remote-restricted`.

- [ ] **Step 1:** Tests:
  - requires React + TypeScript; candidate has 30 skills incl. both → fit 5.
  - requires React, TypeScript, Go, Kubernetes; candidate React + TypeScript → fit 3, `missing` = Go, Kubernetes, reasons `["Matches React, TypeScript · Missing Go, Kubernetes"]`.
  - `extractSkills('We use Google Cloud')` excludes `go`.
  - `postedAt: null`, `firstSeenAt: now` → no `stale`; `postedAt` 20 days ago → `stale`.
  - level junior: "minimal 3 tahun pengalaman" → no `too-senior`; "minimal 5 tahun" → `too-senior`; title "Senior Frontend Engineer" → `too-senior`.
  - remoteScope `restricted` → `remote-restricted`; onsite Surabaya with locations `['Jakarta','Remote']` → `onsite-elsewhere`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit "feat(fit): requirement-coverage score with explicit flags".

### Task 14: Score new jobs

**Files:** Create `src/lib/fit/run.ts`; Modify `src/app/api/cron/daily/route.ts`, `src/app/api/cv/upload/route.ts`, the job pages that call `calculateMatch`.

**Interfaces:** `scoreJobsForUser(userId: string, since?: Date): Promise<number>` — candidate skills = default CV skills ∪ profile skills; upserts `matches` (`fit`, `reasons`, `flags`, `method: 'rules'`) for active jobs without a match or changed since `since`; for `method` `ai`/`career-ops` it refreshes flags only.

- [ ] **Step 1:** Implement and wire into `daily` and CV upload; `npx tsc --noEmit`.
- [ ] **Step 2:** Run once (covered by the Task 8 ask). Expected: matches = active jobs.
- [ ] **Step 3:** Commit "feat(fit): score jobs daily and after CV upload".

### Task 15: AI brief

**Files:** Create `src/lib/fit/brief.ts`, `src/lib/fit/brief.test.ts`, `src/app/api/jobs/[jobId]/brief/route.ts`; Modify `src/app/api/cron/daily/route.ts`.

**Interfaces:** `parseBrief(text: string): { fit: 1|2|3|4|5; reasons: string[]; redFlags: string[] } | null` (pure; clamps fit, max 3 reasons); `aiBrief(job, cvText: string)` (Groq JSON mode; model from current Groq docs); `briefTopJobs(userId: string, max = 20): Promise<number>`. The route is on-demand, signed-in, non-demo.

- [ ] **Step 1:** Tests: valid JSON → parsed; `fit: 7` → 5; prose without JSON → null; 5 reasons → 3.
- [ ] **Step 2:** FAIL → implement → PASS. Commit "feat(fit): Groq brief for top jobs, capped at 20 a day".

### Task 16: Inbox and triage

**Files:** Create `src/lib/inbox.ts`, `src/lib/inbox.test.ts`, `src/app/api/triage/route.ts`.

**Interfaces:** `type InboxJob = { id: string; title: string; company: string; location: string; workMode: WorkMode; remoteScope: RemoteScope; sources: string[]; postedAt: Date | null; link: string; fit: number | null; reasons: string[]; flags: Flag[]; method: string | null }`. `sortInbox(jobs: InboxJob[]): InboxJob[]` (pure). `getInbox(userId: string, opts?: { limit?: number }): Promise<InboxJob[]>` — active, fresh, demo-scoped, not dismissed, no application; sorted by `sortInbox`. `POST /api/triage` `{ jobId: string; decision: 'skip' | 'save' | 'undo' }` — skip → `dismissals` (idempotent); save → `applications` status `Saved` (idempotent); undo removes both; 400 bad body, 401 signed out.

- [ ] **Step 1:** Tests for `sortInbox`: fit 5 before 4; same fit → newer first; null fit last.
- [ ] **Step 2:** FAIL → implement → PASS. Verify the route: two `skip` calls → 200 twice, one row.
- [ ] **Step 3:** Commit "feat: inbox query and triage API".

**Checkpoint (Yar, 5 min):** upload CV and set keywords/locations in the current UI. From here the data is real.

---

## Phase 3 — Design and mobile UI (≈ 4 evenings)

Use the `impeccable` / `design-taste-frontend` skills for every UI task. Verify each screen with Playwright at 390×844, light + dark, and `prefers-reduced-motion: reduce`.

### Task 17: Design tokens and mockup review

**Files:** Create `src/app/tokens.css`, `docs/design/mockup.html` (static: Today, Job detail, Applications).

- [ ] **Step 1:** One accent colour, a grotesk heading face and a readable text face (self-hosted via `next/font/local`), 4-pt spacing, radii, durations 150/200/250 ms, a spring for swipe.
- [ ] **Step 2:** Build the mockup with real jobs from prod; show Yar in the browser pane. **CHECKPOINT:** one round of changes, then tokens are frozen.
- [ ] **Step 3:** Commit "design: tokens and approved mockup".

### Task 18: App shell + PWA

**Files:** Modify `src/app/layout.tsx`, `src/app/globals.css`, `src/components/DashboardShell.tsx` (bottom tabs Today/Search/Applications/Me on mobile, side rail ≥ 1024 px); Create `src/app/manifest.ts`, `public/icons/*` (192, 512, maskable, apple-touch-icon), `public/sw.js` (install/activate; push in Task 26). Read the Next.js PWA doc first.

- [ ] **Step 1:** Implement; `noindex` on `/dashboard/*`; theme follows `prefers-color-scheme` with a toggle in Me (`localStorage`).
- [ ] **Step 2:** Verify: installable (Lighthouse), tabs clear the home indicator (`env(safe-area-inset-bottom)`), visible keyboard focus.
- [ ] **Step 3:** Commit "feat(ui): mobile app shell and PWA manifest".

### Task 19: Today

**Files:** Modify `src/app/dashboard/page.tsx`; Create `src/components/today/{CardStack.tsx,JobCard.tsx,FollowUps.tsx}`.

**Interfaces:** Consumes `getInbox`, `POST /api/triage`. `CardStack({ jobs }: { jobs: InboxJob[] })`: drag via `motion` (threshold 100 px or velocity 500), right = save, left = skip; buttons Skip / Save / Open; Undo toast 5 s. Header "N new since yesterday" with a count-up. Empty state "You're done for today" + last collection time from `source_runs`.

- [ ] **Step 1:** `npm i motion`; implement; optimistic removal, card returns with an error toast on API failure.
- [ ] **Step 2:** Verify (Playwright): swipe right → Saved row; Skip button → dismissal row; Undo restores; reduced motion → no translate.
- [ ] **Step 3:** Commit "feat(ui): Today card stack with swipe triage".

### Task 20: Job detail and Search

**Files:** Modify `src/app/dashboard/jobs/page.tsx` (Search: query + remote scope, location, source, age ≤ 3/7/14 days, fit ≥ 3/4/5), `src/app/dashboard/jobs/[jobId]/page.tsx` (fit + reasons + flags as sentences, "Seen 3 h ago on LinkedIn and Glints", Open posting, Save, I applied (choose CV), Send to career-ops, description), `src/components/JobsFilterBar.tsx`.

- [ ] **Step 1:** Implement; View Transitions between card and detail where supported.
- [ ] **Step 2:** Verify filters change results; "I applied" moves the job to Applications with the chosen CV.
- [ ] **Step 3:** Commit "feat(ui): job detail and search".

### Task 21: Applications

**Files:** Modify `src/app/dashboard/applications/page.tsx`, `src/app/dashboard/applications/[applicationId]/page.tsx`, `src/components/ApplicationDetailForm.tsx`; Create `src/lib/application-events.ts`, `src/lib/application-events.test.ts`.

**Interfaces:** Stages Saved · Applied · In process (Assessment, Interview) · Closed (Offer, Rejected). `type AppEvent = { at: string; kind: 'status' | 'note' | 'follow-up'; text: string }`; `addEvent(events: AppEvent[], e: AppEvent): AppEvent[]` sorted by `at`, capped at 200. Status changes append an event server-side.

- [ ] **Step 1:** Tests: out-of-order insert lands sorted; 201st event drops the oldest.
- [ ] **Step 2:** FAIL → implement → PASS. Build screens (segmented control, next-action date per card, timeline, calendar export kept).
- [ ] **Step 3:** Commit "feat(ui): applications by stage with timeline".

### Task 22: Me

**Files:** Modify `src/app/dashboard/profile/page.tsx` (becomes Me), `src/components/CareerProfileForm.tsx` (keywords, locations, exclude keywords, level as chips), link to `src/app/dashboard/cv/page.tsx`; Create `src/components/me/{SourcesHealth.tsx,InstallGuide.tsx,ShortcutGuide.tsx}`; Delete `src/app/dashboard/suggestions/` (folded into job detail).

- [ ] **Step 1:** SourcesHealth: per source last run, runner, found/new, error in plain words ("LinkedIn: blocked — last success 2 days ago").
- [ ] **Step 2:** Verify profile edits change `getSearchProfile()` output.
- [ ] **Step 3:** Commit "feat(ui): Me with search profile and source health".

### Task 23: Landing and sign-in

**Files:** Modify `src/app/page.tsx`, `src/components/AuthForm.tsx`, `src/app/(auth)/sign-in/[[...sign-in]]/page.tsx`; remove sign-up links from the UI.

- [ ] **Step 1:** Landing: "Every new job worth your time, in one inbox."; three steps Collect · Triage · Track; "Try the demo" (Task 28); 20-second screen recording; case-study link. Demo data only.
- [ ] **Step 2:** Verify the landing is static in `next build` output and Lighthouse accessibility ≥ 95.
- [ ] **Step 3:** Commit "feat(ui): portfolio landing and sign-in".

---

## Phase 4 — Inputs from everywhere (≈ 2 evenings)

### Task 24: Add from link (iPhone Shortcut)

**Files:** Create `src/lib/jsonld.ts`, `src/lib/jsonld.test.ts`, `src/lib/safe-fetch.ts`, `src/app/dashboard/add/page.tsx`, `src/app/api/jobs/preview/route.ts`; Modify `src/app/api/jobs/manual/route.ts` (save via `ingestJobs(source, 'manual', …)` and create a Saved application).

**Interfaces:** `parseJobPosting(html: string, url: string): Partial<RawJob> | null` — `script[type="application/ld+json"]` (object, array, or `@graph`) with `@type` `JobPosting`: title, hiringOrganization.name, jobLocation / applicantLocationRequirements, datePosted, description (HTML stripped), baseSalary. `isSafeUrl(url: string): boolean` (http/https only; rejects localhost, private, link-local, metadata IPs). `GET /api/jobs/preview?url=` (signed-in, 10 s, 2 MB cap) returns parsed fields. `/dashboard/add?url=` is the Shortcut target, pre-filled and editable.

- [ ] **Step 1:** Fixtures: LinkedIn job page, Kalibrr job page, a page without JSON-LD. Tests: first two → title + company; third → null; `@graph` variant parsed. `isSafeUrl`: `http://127.0.0.1`, `http://169.254.169.254`, `file:///etc/passwd` → false; `https://id.jobstreet.com/x` → true.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** ShortcutGuide copy: Shortcuts → New → "Receive URLs from Share Sheet" → "Open URLs" `https://lacakkarirku.vercel.app/dashboard/add?url=[Shortcut Input]` → name "Send to LacakKarirku".
- [ ] **Step 4:** Commit "feat: add jobs from any app via link and JSON-LD".

### Task 25: Job-alert emails

**Files:** Create `src/lib/email-jobs.ts`, `src/lib/email-jobs.test.ts`, `src/app/api/ingest/email/route.ts`, `scripts/gmail-alerts.gs`, `docs/setup-gmail-alerts.md`.

**Interfaces:** `anchorUrls(html: string): string[]` (absolute http(s) hrefs, `cleanLink`ed, unwrapped from redirect wrappers when the real URL sits in a query param); `keepKnownLinks(jobs: RawJob[], anchors: string[]): RawJob[]`; `sourceFromSender(from: string): string` (linkedin → LinkedIn, jobstreet → JobStreet, glints → Glints, indeed → Indeed, kitalulus → KitaLulus, dealls/sejutacita → Dealls, else Email); `extractJobsFromEmail(email: { from: string; subject: string; html: string }): Promise<RawJob[]>` (Groq JSON extraction with the anchors listed, then `keepKnownLinks`). `POST /api/ingest/email`: `Authorization: Bearer ${INGEST_SECRET}`, body ≤ 512 KB `{ messages: { id: string; from: string; subject: string; html: string }[] }` → `ingestJobs(source, 'email', …)` per message. Apps Script: hourly, Gmail search `label:job-alerts newer_than:2d -label:lk-sent`, POST in batches of 10, then label `lk-sent`; the secret is read from Script Properties.

- [ ] **Step 1 (Review Focus 4):** Tests: `anchorUrls` on a LinkedIn alert fixture returns clean `/jobs/view/` links; `keepKnownLinks` drops an invented link, keeps a real one; `sourceFromSender('jobs-noreply@linkedin.com') === 'LinkedIn'`.
- [ ] **Step 2:** FAIL → implement → PASS. Route: 401 without secret, 413 over size, 400 bad shape.
- [ ] **Step 3:** Commit "feat: ingest job-alert emails via Gmail Apps Script".

**Yar's one-time checklist (≈ 15 min, once Phase 4 is deployed):** job alerts on in LinkedIn, JobStreet, Glints, Indeed, KitaLulus · Gmail filter + Apps Script paste (guide in `docs/setup-gmail-alerts.md`) · iPhone: Add to Home Screen, allow notifications, add the Shortcut.

---

## Phase 5 — Notifications (≈ 1 evening)

### Task 26: Web push

**Files:** Create `src/lib/push.ts`, `src/lib/push.test.ts`, `src/app/api/push/subscribe/route.ts`; Modify `public/sw.js` (push + notificationclick), `src/app/api/cron/daily/route.ts`, `collector/run.ts`, `src/components/me/InstallGuide.tsx` (enable button; on iOS shown only when running standalone).

**Interfaces:** `npm i web-push`; env `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`. `digestText(newCount: number, highFit: number): string | null`; `pickInstantAlerts(jobs: { id: string; fit: number }[], sentToday: number): string[]` (fit ≥ 4, best first, at most `3 - sentToday`); `sendPush(userId: string, payload: { title: string; body: string; url: string; tag: string }): Promise<number>` (removes subscriptions answering 404/410, writes `push_log`).

- [ ] **Step 1:** Tests: `digestText(0,0) === null`; `digestText(9,3) === '9 new jobs · 3 fit 4+'`; `pickInstantAlerts([{id:'a',fit:5},{id:'b',fit:4},{id:'c',fit:3},{id:'d',fit:4}], 1)` → `['a','b']`; `sentToday = 3` → `[]`.
- [ ] **Step 2:** FAIL → implement → PASS. Daily cron sends the digest and "Follow up with <company> today" reminders.
- [ ] **Step 3:** Commit "feat: push digest, follow-up reminders, instant high-fit alerts". (Real-device check in Task 29.)

---

## Phase 6 — career-ops bridge (≈ 1 evening)

### Task 27: Bridge

**Files:** Create `collector/career-ops.ts`, `collector/career-ops.test.ts`, `collector/__fixtures__/career-ops-report.md`; Modify job detail ("Send to career-ops" sets `deep_eval_requested_at`; shows imported score + summary).

**Interfaces:** env `CAREER_OPS_DIR` (default `D:\PROJECT\career-ops`). `pipelineLines(jobs: { link: string; title: string; company: string }[]): string[]` in the exact `data/pipeline.md` format (read their `modes/pipeline.md` and an example first). `parseReport(md: string): { url: string | null; score: number | null; summary: string } | null`. `syncCareerOps(): Promise<{ exported: number; imported: number }>` — exports requested jobs not yet in `pipeline.md`; imports reports newer than the last sync into `matches` (`fit = round(score)`, `method: 'career-ops'`, `summary`).

- [ ] **Step 1:** `npx @santifer/career-ops init` in `D:\PROJECT`; seed `cv.md` and profile from Yar's CV text (`cv_data.full_text`); Yar reviews once.
- [ ] **Step 2:** Tests on a real report fixture: url found, score 4.2 → `parseReport().score === 4.2`, summary non-empty; `pipelineLines` equals their example line format.
- [ ] **Step 3:** FAIL → implement → PASS. Wire into `collector/run.ts`.
- [ ] **Step 4:** Verify end to end: mark a job → collector → line in `pipeline.md` → `/career-ops pipeline` in Claude Code → collector → score on job detail.
- [ ] **Step 5:** Commit "feat: career-ops bridge (export shortlist, import scores)".

---

## Phase 7 — Portfolio (≈ 1 evening)

### Task 28: Demo account and case study

**Files:** Create `src/lib/demo/fixtures.ts` (from `preview/lib/fixtures.ts` on the archive branch, English only), `scripts/seed-demo.ts`, `src/app/api/demo/route.ts`; Modify `src/lib/inbox.ts` and job queries (`isDemo` scoping), `src/app/api/cron/daily/route.ts`, `README.md`, `docs/screenshots/*`.

**Interfaces:** env `DEMO_EMAIL`, `DEMO_PASSWORD` (the demo email passes the allow-list). `POST /api/demo` signs in the demo user → `/dashboard`. Demo user gets 403 on `/api/scrape`, `/api/jobs/[jobId]/brief`, `/api/jobs/preview`, `/api/cv/upload`. `resetDemo(): Promise<void>` clears demo applications/dismissals and reseeds nightly.

- [ ] **Step 1 (ASK YAR, prod write):** run the seed. Verify: demo sees only demo jobs; Yar sees none.
- [ ] **Step 2:** README as a case study: the 11-tab problem, sources map, architecture, decisions (laptop collector, no auto-apply), screenshots, limits.
- [ ] **Step 3:** Commit "feat: demo account and portfolio case study".

---

## Phase 8 — Release (≈ ½ evening)

### Task 29: Ship

- [ ] **Step 1:** `npm test && npm run lint && npx tsc --noEmit && npm run build`. Expected: all pass.
- [ ] **Step 2 (ASK YAR):** set Vercel env (`INGEST_SECRET`, `VAPID_*`, `DEMO_*`, `ALLOWED_EMAILS`), push `main`, preview deploy.
- [ ] **Step 3:** Yar on iPhone: install, notifications, Shortcut, one swipe session. Fix findings.
- [ ] **Step 4 (ASK YAR):** promote to production; remove stale Clerk vars from local `.env`.
- [ ] **Step 5:** Yar's one-time checklist done; first 07:00 digest arrives the next morning.
