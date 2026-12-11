import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sharedUrl } from './shared-url';

test('an unencoded link keeps its own query string', () => {
  assert.equal(sharedUrl('?url=https://www.linkedin.com/jobs/view/123?refId=a&trk=b'), 'https://www.linkedin.com/jobs/view/123?refId=a&trk=b');
});

test('an encoded link is decoded', () => {
  assert.equal(sharedUrl('?url=https%3A%2F%2Fid.jobstreet.com%2Fjob%2F1%3Fa%3D1'), 'https://id.jobstreet.com/job/1?a=1');
});

test('shared text around the link is dropped', () => {
  assert.equal(sharedUrl('?url=Check%20out%20this%20job%3A%20https%3A%2F%2Fglints.com%2Fid%2Fopportunities%2Fjobs%2Fx'), 'https://glints.com/id/opportunities/jobs/x');
  assert.equal(sharedUrl('?url=Look at this https://dealls.com/loker/x'), 'https://dealls.com/loker/x');
});

test('no link, nothing', () => {
  assert.equal(sharedUrl('?foo=1'), '');
  assert.equal(sharedUrl(''), '');
  assert.equal(sharedUrl('?url=not a link'), '');
});

test('a plus sign inside the job link survives', () => {
  assert.equal(sharedUrl('?url=https://www.kalibrr.com/job-board/te/react+developer/1'), 'https://www.kalibrr.com/job-board/te/react+developer/1');
});
