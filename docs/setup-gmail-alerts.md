# Job-alert emails → LacakKarirku

Job sites that block scraping (JobStreet, Indeed, KitaLulus) still email their alerts. A small Apps Script in your Gmail forwards those emails to LacakKarirku every hour; the app reads the jobs out of them and adds them to Today. About 15 minutes, once.

## 1. Turn on job alerts

Use the same keywords as in LacakKarirku (for example "frontend", "react", "fullstack"), location Indonesia or Remote, daily:

- LinkedIn: Jobs → search → **Set alert**
- JobStreet: search → **Save search** → email alerts on
- Glints: Job search → **Create job alert**
- Indeed (id.indeed.com): search → **Get new jobs by email**
- KitaLulus and Dealls: alerts in the app's notification settings

## 2. Label them in Gmail

Gmail → search bar → **Show search options**:

- From: `linkedin.com OR jobstreet.com OR glints.com OR indeed.com OR kitalulus.com OR dealls.com OR sejutacita.id OR kalibrr.com`
- Subject: `job OR jobs OR lowongan OR loker OR vacancy`

**Create filter** → tick **Apply the label** → new label `job-alerts` (and **Skip the Inbox** if you like) → **Also apply filter to matching conversations**.

## 3. Add the script

1. Open <https://script.google.com> → **New project** → name it `LacakKarirku alerts`.
2. Replace the editor's content with [`scripts/gmail-alerts.gs`](../scripts/gmail-alerts.gs) and save.
3. **Project Settings** (gear) → **Script Properties** → add:
   - `INGEST_URL` = `https://lacakkarirku.vercel.app/api/ingest/email`
   - `INGEST_SECRET` = the value of `INGEST_SECRET` in the Vercel project settings
4. Back in the editor choose the function **install** → **Run** → allow access to Gmail. It runs once now and then every hour.

## Check it works

- **Executions** (left menu) shows each hourly run with lines like `LinkedIn: 6 found, 2 new`.
- In Gmail, sent alerts get the label `lk-sent`; an alert that failed stays unlabelled and is retried next hour.
- In the app, **Me → Sources** shows the email sources with their last run.

The secret only lets the script add jobs; it cannot read your data. If it ever leaks, change `INGEST_SECRET` on Vercel and in Script Properties.
