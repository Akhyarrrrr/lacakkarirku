# LacakKarirku v2 — Design

Status: draft for approval · 2026-12-11 · Owner: Yar

## 1. Intent

Yar checks 11 bookmarked job sites every day (LinkedIn, Glints, JobStreet, Indeed, KitaLulus, Dealls, RemoteJobs.io, plus freelance sites). It is slow, repetitive, and he loses track of what he applied to. LacakKarirku v2 replaces those bookmarks with **one daily inbox of fresh, relevant jobs from every source that can be reached, a fast way to triage them on an iPhone, and a tracker until he is hired.** It is also his portfolio piece, so it must look and feel finished.

Job search is a small track next to Gilir. Every phase must leave something usable, and nothing gets built that does not shorten the path to a job offer.

## 2. Users

- **Yar (the only real account).** Targets Software Engineer / Fullstack / Frontend, junior–mid. Remote now (Indonesia or worldwide), onsite/hybrid Jakarta in 2–3 months. iPhone during the day, laptop at night (3–5 h).
- **Recruiters (portfolio visitors).** Read the landing page and click "Try the demo" to explore sample data. They never see real or scraped data.

## 3. Decisions already made (by Yar)

| Topic | Decision |
|---|---|
| Purpose | Personal tool + portfolio. Not a public product. |
| Sources | Legal channels **plus** scraping and agent-reach. Breakage and account-ban risk accepted. |
| career-ops | Hybrid. Phone: collect, triage, track, remind. Laptop: career-ops for deep evaluation and tailored CVs. |
| Freelance | Out of scope. Manual "add link" only. |
| Phone | iPhone (no Web Share Target; use an iOS Shortcut instead). |
| Look | "Calm & sharp": light with automatic dark mode, strong type, one accent colour, swipeable cards, subtle motion. |
| Old data | Delete the 6,442 old jobs and start clean. |
| Notifications | Web push from the installed app (PWA). |
| Language | English UI only. |
| Codex work | Archive to a branch, do not delete. Reuse the good parts. |

## 4. Goals, non-goals, anti-goals

**Goals**
1. One inbox: jobs new since the last visit, deduplicated across sources, at most 14 days old, matched against Yar's targets.
2. Triage in seconds on iPhone: Skip / Save / Applied, each card showing a 1–5 fit score, why, and red flags.
3. Track every application: stage, CV version used, notes, next follow-up, push reminders.
4. Hand a saved job to career-ops for deep evaluation and a tailored CV; show its score back in the app.
5. Portfolio: a sharp landing page, a demo account with sample data, a README/case study.

**Non-goals**
- Auto-apply, auto-sending emails or messages.
- Public sign-up or multi-tenant features.
- Freelance marketplaces.
- A native app (PWA only).
- Rebuilding career-ops features (CV PDF, cover letter, interview prep) inside the web app.
- Scraping login-walled sites from Vercel servers.

**Anti-goals** (a failure even if everything "works")
- An inbox full of stale, closed, or irrelevant jobs (today: 93 % older than 30 days, 47 % from Berlin/Munich/London).
- Needing to open the app constantly; noisy notifications.
- Opaque scores with no reason.
- A generic AI-template look.
- Scraped content visible on any public page.

## 5. Current state (verified 2026-12-11)

- Live V1 at lacakkarirku.vercel.app (committed `main`). Next.js 16.2, React 19.2, Better Auth + Resend, Neon Postgres + Drizzle, Groq.
- `preview/`: Codex's separate prototype app (fake data, localStorage). Uncommitted V3: 25 files in `src/` porting the prototype's landing, auth and shell.
- Database: 0 users, 0 CVs, 0 applications; 6,442 jobs, 6,004 older than 30 days, all still marked active.
- Scrapers: alive — Remotive, RemoteOK, Jobicy, WWR, Arbeitnow (Germany-centric); dead — Glints API (404), JobStreet (Cloudflare 403 even from a home IP), Upwork RSS (403, discontinued). The LinkedIn scraper parses HTML search pages.
- Keywords are hard-coded to Yar's stack in every scraper. Fit score is inverted (share of CV skills found in the job, not share of job requirements Yar meets). Scraping runs weekly.
- agent-reach is installed on the laptop (CLI + skill); no channel is logged in. Its LinkedIn `jobs` search returns web-search results that can be old and closed, so it is used for reading job details and social posts, not as the main LinkedIn feed.

## 6. Approaches considered

1. **Evolve V1, new UI layer (chosen).** Keep the stack, schema, auth and the working scrapers; add a laptop collector and email ingest; redesign the UI mobile-first. Fastest path to a usable inbox; the live app keeps working during the change because migrations are additive.
2. **Finish Codex's V3 port.** Its centre is post-application tracking, the opposite of the inbox-first goal, and it is half done across two apps. Rejected; good pieces are cherry-picked.
3. **Rewrite from scratch.** No problem in the stack justifies it; costs weeks. Rejected.

## 7. Architecture

```
                ┌──────────────── Vercel (Next.js app) ─────────────────┐
 iPhone PWA ──▶ │ UI · API · /api/ingest/* · push · daily schedules     │
                └───────────────┬───────────────────────────────────────┘
                                │ Drizzle
                           Neon Postgres
                                ▲
     ┌──────────────────────────┼──────────────────────────────┐
     │                          │                              │
 Laptop collector          Gmail (Apps Script)           iOS Shortcut
 every 2 h while on        hourly, job-alert emails      "Send to LacakKarirku"
 LinkedIn guest API,       → POST /api/ingest/email       → /add?url=…
 Glints, ATS discovery,
 agent-reach (Reddit,
 job-detail reading),
 career-ops bridge
```

### 7.1 Sources

| Source | Runner | How | Covers bookmark |
|---|---|---|---|
| Remotive, RemoteOK, Jobicy, WWR RSS | Server, daily | Public APIs/feeds (keep attribution) | RemoteJobs.io-type remote boards |
| Himalayas | Server, daily | Public JSON API (cursor) | Remote boards |
| Kalibrr | Server, daily (fallback: laptop) | Unofficial JSON endpoint | Indonesian jobs |
| Dealls | Server, daily (fallback: laptop) | Unofficial JSON endpoint | Dealls |
| Company boards: Greenhouse, Lever, Ashby | Server, daily | Official public APIs; board list from remoteintech (worldwide + asia-pacific) + career-ops portals + Indonesian tech companies | Direct from employers |
| LinkedIn | Laptop | Guest jobs API, last 24 h, per keyword × location | LinkedIn |
| Glints | Laptop | Parse `__NEXT_DATA__` of explore pages | Glints |
| Reddit hiring posts | Laptop | agent-reach `reddit search` (public, no login) | — |
| Job details / liveness | Laptop | agent-reach `linkedin read`, `web read` | — |
| JobStreet, Indeed, KitaLulus, LinkedIn, Glints, Dealls alerts | Gmail Apps Script, hourly | Job-alert emails → Groq extraction → links validated against the email's own anchors | JobStreet, Indeed, KitaLulus |
| Anything else | iPhone Shortcut / paste | `/add?url=` → JSON-LD `JobPosting` autofill → confirm | All apps |

Removed: Arbeitnow (Germany noise), Upwork (dead, out of scope), the old Glints/JobStreet/LinkedIn scrapers. "Unofficial" and laptop sources are expected to break; the Sources panel makes that visible.

Server sources run from Vercel; if Kalibrr or Dealls block Vercel IPs, they move to the laptop collector with no other change.

### 7.2 Pipeline (every source goes through the same steps)

1. **Fetch** with keywords/locations from Yar's search profile (no hard-coded keywords).
2. **Normalise** to one job shape: title, company, location, `remoteScope` (indonesia / worldwide / restricted / unknown), work mode, posted date, link, description, source.
3. **Deduplicate** across sources by `fingerprint` = normalised company + normalised title (+ city). A duplicate adds its source to `sources[]` and refreshes `lastSeenAt` instead of creating a row.
4. **Freshness**: jobs not seen for 14 days, or detected closed, become inactive; inactive jobs older than 60 days are deleted daily.
5. **Score** (section 8).
6. **Record the run** in `source_runs` (runner, found, new, error).

### 7.3 Data model (additive migrations only, so V1 keeps working)

- `jobs` + `fingerprint`, `externalId`, `sources text[]`, `remoteScope`, `workMode`, `lastSeenAt`, `liveStatus` (open / closed / unknown), `liveCheckedAt`, `isDemo`.
- `career_profiles` + `keywords text[]`, `locations text[]`, `excludeKeywords text[]`, `level`.
- `matches` + `fit smallint` (1–5), `reasons jsonb`, `flags jsonb`, `method` (rules / ai / career-ops), `summary text`.
- `applications` + `deepEvalRequestedAt`, `events jsonb` (timeline).
- New `dismissals` (userId, jobId, at) for Skip.
- New `push_subscriptions` (userId, endpoint, keys, createdAt).
- New `source_runs` (source, runner, startedAt, finishedAt, found, inserted, error).

### 7.4 Access and security

- Sign-up closed: only emails in `ALLOWED_EMAILS` can create accounts (Better Auth create hook). Forgot-password stays.
- Demo account (`demo@…`, one-tap "Try the demo"): sees only `isDemo` jobs, cannot trigger scraping or AI calls, data reset nightly. Demo jobs come from Codex's `preview/lib/fixtures.ts`.
- `/api/ingest/*` requires `INGEST_SECRET` (Bearer), has a body size limit, and validates input.
- App pages are `noindex`. No cookies, HAR files, or agent-reach sessions in the repo.

## 8. Fit scoring (career-ops rubric, lightweight)

- **Rules (every job, free, instant).** Extract the job's required skills with a skill dictionary; fit = share of those requirements Yar's CV + profile covers, mapped to 1–5. Reasons: "Matches React, TypeScript, Next.js · Missing Go".
- **Flags (shown, never hidden):** older than 14 days, closed, onsite outside target cities, remote restricted (US-only, EU-only, "no sponsorship"), seniority above target (Senior/Lead/Staff or 5+ years).
- **AI brief (Groq, top 20 new jobs per day and on demand):** 1–5 with three reasons and red flags, cached in `matches`.
- **career-ops (laptop, on request):** full A–H evaluation; score and summary imported back with `method = career-ops`.

## 9. Screens (iPhone first, English)

Bottom tabs: **Today · Search · Applications · Me**.

1. **Today** — "12 new since yesterday". A card stack: swipe right Save, left Skip, tap for detail; buttons do the same (swipe is never the only way). Below it: "Follow up today". Empty state: "You're done for today — next check 14:00".
2. **Search** — query plus filters (remote scope, location, source, age, fit), list view.
3. **Job detail** — fit with reasons and flags; freshness ("seen 3 h ago on LinkedIn and Glints"); actions: Open posting, Save, I applied (pick CV), Send to career-ops; description.
4. **Applications** — Saved · Applied · In process · Closed. Each card shows the next action date. Detail: timeline, notes, CV used, contact, follow-up date, calendar export (exists).
5. **Me** — search profile, CV upload (exists), notifications + "Add to Home Screen" guide, iPhone Shortcut guide, Sources health, career-ops status.
6. **Add job** — paste a link or arrive from the Shortcut; autofill from JSON-LD; confirm.
7. **Landing (public)** — one clear promise, three steps, "Try the demo", short screen recording, link to the case study.
8. **Sign in** — no sign-up link; demo button.

**Look and motion.** Light theme with automatic dark mode, one accent colour, a strong grotesk for headings and a readable sans for text, generous spacing, 44 px touch targets. Motion is short (150–250 ms) and purposeful: spring card swipe and exit, counter on new jobs, staggered list entry, View Transitions between list and detail. `prefers-reduced-motion` turns movement into fades. One new dependency: `motion` for drag gestures. One mockup review with Yar before screens are built.

**PWA.** Manifest, icons, service worker for push and an offline shell. iOS push requires "Add to Home Screen" (iOS 16.4+); onboarding shows how once.

## 10. Notifications

- 07:00 WIB daily digest: "9 new jobs, 3 fit 4+".
- Follow-up reminders on their due day.
- Instant alert for a new job with fit ≥ 4, at most 3 per day.
- `web-push` with VAPID keys in Vercel env.

## 11. career-ops bridge

- career-ops installed at `D:\PROJECT\career-ops` (MIT), seeded with the same CV.
- The collector appends jobs marked "Send to career-ops" to career-ops' pipeline inbox, and imports the scores and summaries from its reports.
- Yar runs the evaluation in Claude Code when he wants (`/career-ops pipeline`). Headless nightly runs are a later option.

## 12. Constraints

- Vercel plan schedules: daily cadence is enough for server sources (Vercel Schedules or the existing cron).
- Groq free-tier rate limits: AI briefs capped per day.
- The laptop is on nights and office hours; laptop sources are as fresh as the last time it was on.
- Unofficial and scraped sources will break without warning.
- All Neon writes in production need Yar's go at the checkpoints in the plan.

## 13. Yar's one-time setup (batched into one checklist, about 15 minutes)

1. Upload CV once (used by the app and career-ops).
2. Turn on job alerts in LinkedIn, JobStreet, Glints, Indeed, KitaLulus (Frontend/Fullstack, Indonesia + Remote).
3. Paste the provided Apps Script into script.google.com and run it once.
4. On iPhone: Add to Home Screen, allow notifications, add the Shortcut.

## 14. Left to the builder

Exact skill dictionary, card copy, accent colour and fonts (settled at the mockup review), Groq model choice (checked against current docs), board list size, and the collector's Task Scheduler details.
