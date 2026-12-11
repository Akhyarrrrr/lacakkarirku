-- LacakKarirku v2: additive only (V1 keeps working).
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "fingerprint" text;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "external_id" text;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "sources" text[] NOT NULL DEFAULT '{}';
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "remote_scope" text NOT NULL DEFAULT 'unknown';
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "work_mode" text NOT NULL DEFAULT 'unknown';
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "last_seen_at" timestamp DEFAULT now();
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "live_status" text NOT NULL DEFAULT 'unknown';
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "live_checked_at" timestamp;
ALTER TABLE "jobs" ADD COLUMN IF NOT EXISTS "is_demo" boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS "jobs_fingerprint_idx" ON "jobs" ("fingerprint");
CREATE INDEX IF NOT EXISTS "jobs_active_posted_idx" ON "jobs" ("is_active", "posted_at");

ALTER TABLE "career_profiles" ADD COLUMN IF NOT EXISTS "keywords" text[];
ALTER TABLE "career_profiles" ADD COLUMN IF NOT EXISTS "locations" text[];
ALTER TABLE "career_profiles" ADD COLUMN IF NOT EXISTS "exclude_keywords" text[];

ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "fit" smallint;
ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "reasons" jsonb;
ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "flags" jsonb;
ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "method" text DEFAULT 'rules';
ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "summary" text;
ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "updated_at" timestamp DEFAULT now();

ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "deep_eval_requested_at" timestamp;
ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "events" jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS "dismissals" (
  "user_id" text NOT NULL,
  "job_id" uuid NOT NULL REFERENCES "jobs"("id") ON DELETE CASCADE,
  "created_at" timestamp NOT NULL DEFAULT now(),
  CONSTRAINT "unique_user_job_dismissal" UNIQUE ("user_id", "job_id")
);

CREATE TABLE IF NOT EXISTS "push_subscriptions" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" text NOT NULL,
  "endpoint" text NOT NULL UNIQUE,
  "p256dh" text NOT NULL,
  "auth" text NOT NULL,
  "created_at" timestamp NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS "push_log" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" text NOT NULL,
  "kind" text NOT NULL,
  "sent_at" timestamp NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "push_log_user_sent_idx" ON "push_log" ("user_id", "sent_at");

CREATE TABLE IF NOT EXISTS "source_runs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "source" text NOT NULL,
  "runner" text NOT NULL,
  "started_at" timestamp NOT NULL DEFAULT now(),
  "finished_at" timestamp,
  "found" integer NOT NULL DEFAULT 0,
  "inserted" integer NOT NULL DEFAULT 0,
  "updated" integer NOT NULL DEFAULT 0,
  "error" text
);
CREATE INDEX IF NOT EXISTS "source_runs_source_started_idx" ON "source_runs" ("source", "started_at");
