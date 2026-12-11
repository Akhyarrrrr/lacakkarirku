import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isAllowedEmail } from './allowlist';

test('matches an allow-listed email case-insensitively with spaces in the list', () => {
  assert.equal(isAllowedEmail('A@X.com', 'a@x.com, b@y.com'), true);
});

test('rejects an email that is not listed', () => {
  assert.equal(isAllowedEmail('c@z.com', 'a@x.com'), false);
});

test('rejects everyone when the list is empty', () => {
  assert.equal(isAllowedEmail('a@x.com', ''), false);
});

test('rejects everyone when the list is missing', () => {
  assert.equal(isAllowedEmail('a@x.com', undefined), false);
});
