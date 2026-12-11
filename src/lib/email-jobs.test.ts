import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { anchorUrls, keepKnownLinks, sourceFromSender } from './email-jobs-parse';
import type { RawJob } from './jobs/types';

const alert = readFileSync(join(__dirname, '__fixtures__', 'email-linkedin-alert.html'), 'utf8');

test('anchorUrls: LinkedIn alert links come back clean, without one-time tokens', () => {
  const urls = anchorUrls(alert);
  assert.ok(urls.includes('https://www.linkedin.com/jobs/view/4460868998'), urls.join('\n'));
  assert.ok(urls.includes('https://www.linkedin.com/jobs/view/4471234567'));
  assert.ok(urls.every((u) => !/otpToken|midToken|trackingId/i.test(u)), urls.join('\n'));
  assert.ok(urls.every((u) => u.startsWith('https://')));
});

test('anchorUrls: unwraps a redirect wrapper that carries the real URL in a query param', () => {
  const html = '<a href="https://www.google.com/url?q=https%3A%2F%2Fid.jobstreet.com%2Fid%2Fjob%2F88123%3Futm_source%3Dalert&amp;sa=D">x</a>';
  assert.deepEqual(anchorUrls(html), ['https://id.jobstreet.com/id/job/88123']);
});

test('anchorUrls: keeps the query keys a job page needs', () => {
  assert.deepEqual(anchorUrls('<a href="https://id.indeed.com/rc/clk?jk=a1b2&amp;from=ja&amp;tk=zzz">x</a>'), ['https://id.indeed.com/rc/clk?jk=a1b2']);
});

test('keepKnownLinks drops a link the email never had and keeps a real one', () => {
  const anchors = anchorUrls(alert);
  const jobs: RawJob[] = [
    { source: 'LinkedIn', title: 'Frontend Software Engineer', company: 'Upwind Security', link: 'https://www.linkedin.com/comm/jobs/view/4460868998/?trackingId=abc' },
    { source: 'LinkedIn', title: 'Invented Job', company: 'Nowhere', link: 'https://www.linkedin.com/jobs/view/9999999999' },
  ];
  assert.deepEqual(keepKnownLinks(jobs, anchors).map((j) => j.link), ['https://www.linkedin.com/jobs/view/4460868998']);
});

test('sourceFromSender names the job site', () => {
  assert.equal(sourceFromSender('LinkedIn Job Alerts <jobs-noreply@linkedin.com>'), 'LinkedIn');
  assert.equal(sourceFromSender('jobs-noreply@linkedin.com'), 'LinkedIn');
  assert.equal(sourceFromSender('JobStreet <noreply@jobstreet.com>'), 'JobStreet');
  assert.equal(sourceFromSender('Glints <hello@glints.com>'), 'Glints');
  assert.equal(sourceFromSender('Indeed <alert@indeed.com>'), 'Indeed');
  assert.equal(sourceFromSender('KitaLulus <info@kitalulus.com>'), 'KitaLulus');
  assert.equal(sourceFromSender('Dealls <no-reply@sejutacita.id>'), 'Dealls');
  assert.equal(sourceFromSender('Someone <a@b.com>'), 'Email');
});
