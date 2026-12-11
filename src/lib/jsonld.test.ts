import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseJobPosting } from './jsonld';

const page = (name: string) => readFileSync(join(__dirname, '__fixtures__', name), 'utf8');

test('LinkedIn job page: title, company, place, date, readable description', () => {
  const job = parseJobPosting(page('job-linkedin.html'), 'https://www.linkedin.com/jobs/view/4460868998');
  assert.equal(job?.title, 'Frontend Software Engineer');
  assert.equal(job?.company, 'Upwind Security');
  assert.equal(job?.location, 'Ramat Gan, IL');
  assert.equal(new Date(job!.postedAt as string).toISOString(), '2026-12-10T14:17:45.000Z');
  assert.ok(job?.description?.startsWith('Description'), job?.description?.slice(0, 40));
  assert.doesNotMatch(job!.description!, /<|&lt;/);
});

test('Glints job page: salary range in IDR', () => {
  const job = parseJobPosting(page('job-glints.html'), 'https://glints.com/id/opportunities/jobs/x');
  assert.equal(job?.company, 'PT Sigma Global Teknologi');
  assert.equal(job?.location, 'Jakarta Selatan, DKI Jakarta, ID');
  assert.deepEqual([job?.salaryMin, job?.salaryMax, job?.currency], [6000000, 7000000, 'IDR']);
});

test('JobPosting inside @graph is found', () => {
  const job = parseJobPosting(page('job-dealls-graph.html'), 'https://dealls.com/loker/x');
  assert.equal(job?.title, 'Junior Software Engineer');
  assert.equal(job?.company, 'Ukirama');
});

test('no JobPosting: falls back to an og:title of the form "Role at Company"', () => {
  const job = parseJobPosting(page('job-kalibrr.html'), 'https://www.kalibrr.com/c/x/jobs/275817/quality-assurance');
  assert.equal(job?.title, 'Quality Assurance');
  assert.equal(job?.company, 'PT. Indocyber Global Teknologi');
});

test('a page with nothing to read gives null', () => {
  assert.equal(parseJobPosting(page('job-none.html'), 'https://example.com/careers'), null);
});

test('broken JSON-LD does not throw', () => {
  assert.equal(parseJobPosting('<script type="application/ld+json">{oops</script>', 'https://a.com'), null);
});
