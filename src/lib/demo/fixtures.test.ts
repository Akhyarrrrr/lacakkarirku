import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoApplications, demoJobs, DEMO_SKILLS } from './fixtures';
import { normalizeJob } from '../jobs/normalize';

const now = new Date('2026-12-11T00:00:00Z');

test('demo jobs stay inside the 14-day inbox window whenever they are reseeded', () => {
  for (const job of demoJobs(now)) {
    const age = (now.getTime() - new Date(job.postedAt as Date).getTime()) / 86_400_000;
    assert.ok(age >= 0 && age < 14, `${job.title} is ${age} days old`);
  }
});

test('demo jobs are fictional: example.com links, unique, and all normalize', () => {
  const jobs = demoJobs(now);
  assert.ok(jobs.length >= 10);
  assert.ok(jobs.every((j) => j.link.startsWith('https://example.com/demo/')));
  assert.equal(new Set(jobs.map((j) => j.link)).size, jobs.length);
  assert.ok(jobs.every((j) => normalizeJob(j)));
});

test('demo applications point at demo jobs', () => {
  const links = new Set(demoJobs(now).map((j) => j.link));
  assert.ok(demoApplications.length >= 3);
  assert.ok(demoApplications.every((a) => links.has(a.link)));
  assert.ok(DEMO_SKILLS.includes('React'));
});
