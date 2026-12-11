-- v2 scores one fit per user per job; the CV is an input, not the key. V1 rows keep cv_id.
ALTER TABLE "matches" ADD COLUMN IF NOT EXISTS "user_id" text;
ALTER TABLE "matches" ALTER COLUMN "cv_id" DROP NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "matches_user_job_unique" ON "matches" ("user_id", "job_id");
CREATE INDEX IF NOT EXISTS "matches_user_fit_idx" ON "matches" ("user_id", "fit");
