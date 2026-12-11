import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mapLinkedInGuest } from './linkedin';
import { mapGlints } from './glints';
import { mapRedditSearch } from './reddit';
import { isClosedText } from './liveness';

const fixture = (name: string) => readFileSync(join(__dirname, '__fixtures__', name), 'utf8');

test('LinkedIn guest cards map to 10 dated jobs', () => {
  const jobs = mapLinkedInGuest(fixture('linkedin.html'));
  assert.equal(jobs.length, 10);
  for (const job of jobs) {
    assert.ok(job.title && job.company);
    assert.match(job.link, /^https:\/\/[a-z.]*linkedin\.com\/jobs\/view\//);
    assert.ok(job.postedAt, 'posted date');
  }
});

test('Glints page data maps to jobs with Glints links', () => {
  const jobs = mapGlints(fixture('glints.html'));
  assert.ok(jobs.length >= 3);
  assert.match(jobs[0].link, /^https:\/\/glints\.com\/id\/opportunities\/jobs\/frontend-developer\/[0-9a-f-]{36}$/);
  assert.equal(jobs[0].company, 'PT Sigma Global Teknologi');
  assert.match(jobs[0].location ?? '', /Jakarta Selatan/);
});

test('Reddit search keeps hiring posts only and cleans titles', () => {
  const jobs = mapRedditSearch(JSON.parse(fixture('reddit.json')));
  assert.equal(jobs.length, 2);
  assert.ok(jobs.every((j) => !/\[hiring\]|: r\//i.test(j.title)));
  assert.match(jobs[0].company, /^r\//);
});

test('closed-posting phrases are detected in English and Indonesian', () => {
  for (const text of [
    'No longer accepting applications',
    'Tidak lagi menerima lamaran',
    'This job has expired',
    'Lowongan ini sudah ditutup',
    'The position has been filled.',
  ]) {
    assert.equal(isClosedText(`Frontend Engineer at Acme. ${text}`), true, text);
  }
  assert.equal(isClosedText('We are hiring a Frontend Engineer to build our React app. Apply now!'), false);
});

test('a later Apollo copy of a Glints job does not erase its company', () => {
  const page = JSON.parse(fixture('glints.html').match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)![1]);
  const first = page.props.pageProps.initialJobs.jobsInPage[0];
  page.props.apolloCache = { [`Job:${first.id}`]: { ...first, company: { __ref: 'Company:1' } } };
  const html = `<script id="__NEXT_DATA__" type="application/json">${JSON.stringify(page)}</script>`;
  const job = mapGlints(html).find((j) => j.externalId === first.id);
  assert.equal(job?.company, 'PT Sigma Global Teknologi');
});
