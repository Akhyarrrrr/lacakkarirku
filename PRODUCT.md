# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person first: Akhyar (Yar), a software engineer in Banda Aceh looking for a software engineering job — any role in the field (frontend, backend, fullstack, mobile, QA, DevOps, data, and so on), remote or on-site in Indonesia. He checks the app on his iPhone in the morning and at night after work, often tired. Second audience: recruiters and hiring managers who open the live site and the shared demo as a portfolio piece.

## Product Purpose

Replace the daily round of job sites with one list: openings are collected every day, merged across sources, scored 1–5 against the user's CV and search profile with plain reasons, decided with a swipe (save or skip), and tracked from saved to offer with follow-up reminders. Success: a few minutes a day is enough, nothing worth applying to is missed, and no application goes quiet.

## Positioning

A personal inbox across every place jobs appear — not one more job board. It reads job sites, remote boards, company career pages, job-alert emails, and social posts, removes duplicates, and explains every score in plain words. It never applies on the user's behalf.

## Operating Context

- Sources today: Remotive, RemoteOK, We Work Remotely, Himalayas, Jobicy, Kalibrr, Dealls, company boards (Greenhouse, Lever, Ashby) from remoteintech/remote-jobs; LinkedIn, Glints and Reddit through a laptop collector (agent-reach); JobStreet, Indeed and KitaLulus through forwarded alert emails; any link shared from the iPhone.
- Sources wanted next: social posts on Instagram, Threads, X and similar — the user wants jobs from anywhere they are posted, not only job apps.
- Installed to the iPhone home screen as a web app; web push for the morning digest, follow-up reminders and strong matches.
- career-ops can run a deep evaluation of a saved job; its score flows back.

## Capabilities and Constraints

- Next.js on Vercel, Postgres on Neon, Better Auth with an email allow-list (sign-up closed); a shared demo account with fictional jobs that resets nightly.
- Interface language: English only.
- Rules score first; AI briefs are optional and capped per day.
- No auto-apply.

## Brand Commitments

- Light interface only; no dark mode (user decision, Dec 2026).
- Playful and cheerful: job hunting is tiring, so using the app should feel encouraging and fun, never grey, harsh or bureaucratic (user decision, Dec 2026).

## Evidence on Hand

- Real job data from the sources above in the production database; the demo account holds 12 fictional jobs on example.com (labelled as made-up on the landing page).
- No testimonials, users, or metrics exist; none may be invented.

## Product Principles

- One calm list a day beats ten apps.
- Every score explains itself.
- A decision takes one gesture.
- The user stays in control: nothing is sent or applied for them.
- Lift the mood: progress is visible and celebrated.
