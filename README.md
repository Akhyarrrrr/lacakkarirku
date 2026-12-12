# LacakKarirku

**Every new job worth your time, in one inbox.** A personal job-search app for one Indonesian software engineer: it collects openings from the sites people actually use, scores each one against a CV, lets you decide with a swipe, and tracks what you applied to until the offer.

Live: [lacakkarirku.vercel.app](https://lacakkarirku.vercel.app) · press **Try the demo** for a shared account with made-up jobs (it resets every night).

<p>
  <img src="docs/screenshots/today.png" width="240" alt="Today: one job card with its source taped on, the role highlighted and the fit circled, with Skip and Save">
  <img src="docs/screenshots/today-swipe.png" width="240" alt="Swiping a job right draws a green marker circle around it">
  <img src="docs/screenshots/application.png" width="240" alt="An application with status, follow-up date and timeline">
</p>

## The problem

Looking for a frontend or fullstack job from Indonesia meant eleven tabs every morning: LinkedIn, JobStreet, Glints, Kalibrr, Dealls, Indeed, KitaLulus, and the remote boards. The same opening showed up on four of them, half were stale, most were not a fit, and what I had applied to lived in a spreadsheet I forgot to update.

What I wanted instead:

- **One list a day**, with every source merged and duplicates shown once.
- **A reason for every score**, not a black box: "Matches React, Next.js, REST API" or "Asks for 6+ years".
- **A decision in one gesture**, on my phone, in a few minutes.
- **A nudge** when a follow-up is due, so applications do not go quiet.

## What it does

| | |
|---|---|
| **Collect** | Server sources every morning; a small collector on my laptop for sites that block servers; job-alert emails for sites with no other way in; and any job link shared from the phone. |
| **Triage** | Today shows the new jobs, best fit first. Swipe right (or press →) to save — a green marker circles the card. Swipe left to skip — a pencil strikes it out. Undo for five seconds. |
| **Score** | Rules compare the posting with your default CV and search profile and give 1–5 with plain reasons and warnings (too senior, remote only in another country). An AI brief is optional for jobs worth a closer read; [career-ops](https://github.com/career-ops-hq/career-ops) can run a deep evaluation and its score flows back in. |
| **Track** | Saved → Applied → Assessment / Interview → Offer / Rejected. Record which CV you sent, set a follow-up date (also as a calendar file), and every change lands on a timeline. |
| **Notify** | Installable on iPhone as a web app. A morning digest, follow-up reminders, and a heads-up when a job fits well (three a day at most). |

## Where the jobs come from

| Source | How | Why this way |
|---|---|---|
| Remotive, RemoteOK, We Work Remotely, Himalayas, Jobicy | Public APIs and feeds, on the server | They publish feeds; nothing to work around. |
| Kalibrr, Dealls | Their public JSON endpoints, on the server | Indonesian boards with open endpoints. |
| Company boards | Greenhouse / Lever / Ashby boards of companies listed in [remoteintech/remote-jobs](https://github.com/remoteintech/remote-jobs) | Hiring straight from companies known to hire remotely. |
| LinkedIn, Glints, Reddit | The laptop collector, through [agent-reach](https://github.com/Panniantong/agent-reach) where it helps | They block datacenter IPs; a home connection and a real browser profile are not blocked. |
| JobStreet, Indeed, KitaLulus | Their own job-alert emails, forwarded from Gmail by an Apps Script ([setup](docs/setup-gmail-alerts.md)) | Scraping them is fragile and against their terms; the alerts are sent to me anyway. |
| Anything else | Share the link from any app on iPhone (a Shortcut) or paste it | The page's JSON-LD `JobPosting` fills the form; you check it and save. |

Every source reports its last run on the Me screen in plain words: "Blocked by the site — last success 2 d ago".

## How it is built

```
            server (Vercel Schedules, 05:00 & 07:00 WIB)      laptop (every 2 h)        Gmail Apps Script     iPhone share
                         │                                         │                          │                  │
                         ▼                                         ▼                          ▼                  ▼
  source mappers ──► normalise ──► fingerprint dedupe ──► jobs (Postgres) ◄── /api/ingest/email      /api/jobs/preview
                                                               │
                                     liveness + expiry (14 days)│
                                                               ▼
                                     rules score per user (+ optional AI brief, career-ops report)
                                                               │
                                                               ▼
                               Today · Search · Applications · Me      ──►  web push digest & reminders
```

- **Next.js 16** (App Router, server components) on **Vercel**; **Neon Postgres** through **Drizzle**; **Better Auth** with an email allow-list.
- **Normalise and dedupe:** every posting gets a fingerprint from its normalised company and title, so the same job on LinkedIn and Glints becomes one row with two sources.
- **Scoring is rules first**: skills found in the posting against skills from the CV and search profile, seniority and years asked, remote scope. The AI (Groq, `gpt-oss-120b`) only writes a short brief on request, capped per day.
- **No auto-apply.** The app never applies for you; applying stays a human act.
- **The design** is a highlighter planner: white dotted paper, navy ink, highlighter colours for state (lemon for the primary action and today's pick, sky, pink and mint for the application stages), and a pink marker for your own notes — the fit score circled by hand, follow-ups on a sticky note, a handwritten “Saved!” after each decision. Gabarito for type, Caveat for the handwriting. Light only, on purpose: job hunting is tiring enough.

## Decisions worth explaining

- **A laptop collector instead of a scraping service.** LinkedIn and Glints block cloud IPs. Paying for residential proxies for one person is not worth it; my laptop is online most evenings anyway, and a missed run only means those two sources wait a few hours.
- **Alert emails instead of scraping JobStreet and Indeed.** They already email me exactly the jobs I asked for. Reading those emails is stable and within their terms.
- **Rules before AI.** Rules are instant, free, and explain themselves. The AI is for the few jobs worth a deeper look, and career-ops covers the full evaluation when I want it.
- **A web app, not a native app.** Installed to the home screen, it has push notifications and the share sheet on iOS, with one codebase and no App Store.
- **A shared demo account.** Visitors see the real app with made-up data. It cannot upload, scrape, call the AI or change its own account, and it resets every night.

## Run it locally

Needs Node.js 24 and a Neon (or any Postgres) database.

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests (node:test via tsx)
npm run lint && npx tsc --noEmit && npm run build
```

Environment in `.env.local`:

| Variable | What for |
|---|---|
| `DATABASE_URL` | Postgres connection string |
| `BETTER_AUTH_URL`, `BETTER_AUTH_SECRET` | Auth base URL and a random 32-byte secret |
| `ALLOWED_EMAILS` | Comma-separated emails allowed to sign up |
| `RESEND_API_KEY`, `EMAIL_FROM` | Verification and password-reset emails |
| `GROQ_API_KEY` | CV reading and AI briefs |
| `CRON_SECRET` | Protects the scheduled collect and daily routes |
| `INGEST_SECRET` | Protects `/api/ingest/email` (the Gmail Apps Script sends it) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web push (`npx web-push generate-vapid-keys`) |
| `DEMO_EMAIL`, `DEMO_PASSWORD` | The shared demo account (`npx tsx scripts/seed-demo.ts` creates it) |
| `CAREER_OPS_DIR` | Laptop only: path to a career-ops checkout to sync with |

Apply the SQL files in `drizzle/` in order to an empty database, one at a time: `npx tsx scripts/apply-sql.ts drizzle/0000_wonderful_swordsman.sql`. The laptop collector runs with `npx tsx collector/run.ts`.

## Limits

- One person's tool: the allow-list keeps sign-up closed, and scoring is tuned for software roles.
- LinkedIn and Glints only update when the laptop is on.
- JobStreet, Indeed and KitaLulus arrive as fast as their alert emails do, usually once a day.
- Push notifications on iPhone need the app installed to the home screen (iOS 16.4+).

## More screens

<p>
  <img src="docs/screenshots/landing.png" width="200" alt="Landing page">
  <img src="docs/screenshots/search.png" width="200" alt="Search with filters">
  <img src="docs/screenshots/job.png" width="200" alt="Job detail with fit and actions">
  <img src="docs/screenshots/applications.png" width="200" alt="Applications by stage">
  <img src="docs/screenshots/me.png" width="200" alt="Me: what to look for, CVs, notifications">
</p>
