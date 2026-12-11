import { test } from 'node:test';
import assert from 'node:assert/strict';
import { boardFromHtml } from './discover-boards';

test('finds a Greenhouse board in a careers page', () => {
  assert.deepEqual(boardFromHtml('<a href="https://boards.greenhouse.io/gitlab/jobs/123?gh_jid=1">Jobs</a>'), { ats: 'greenhouse', slug: 'gitlab' });
  assert.deepEqual(boardFromHtml('<iframe src="https://job-boards.greenhouse.io/embed/job_board?for=xendit"></iframe>'), { ats: 'greenhouse', slug: 'xendit' });
  assert.deepEqual(boardFromHtml('see https://job-boards.greenhouse.io/gitlab'), { ats: 'greenhouse', slug: 'gitlab' });
});

test('finds Lever and Ashby boards', () => {
  assert.deepEqual(boardFromHtml('<a href="https://jobs.lever.co/palantir/abc">'), { ats: 'lever', slug: 'palantir' });
  assert.deepEqual(boardFromHtml('<a href="https://jobs.ashbyhq.com/linear">'), { ats: 'ashby', slug: 'linear' });
});

test('returns null when no board is linked', () => {
  assert.equal(boardFromHtml('<html><body>We are hiring! Email us.</body></html>'), null);
});
