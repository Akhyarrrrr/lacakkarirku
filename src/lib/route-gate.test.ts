import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gate } from './route-gate';

test('public pages and hooks pass without a session', () => {
  for (const path of ['/', '/sign-in', '/api/auth/session', '/api/cron/collect', '/api/ingest/email', '/demo']) {
    assert.equal(gate(path, '', false), 'next', path);
  }
});

test('signed-out API calls get 401, not a redirect', () => {
  assert.equal(gate('/api/triage', '', false), 'unauthorized');
});

test('signed-out pages go to sign-in and keep where they were going', () => {
  assert.deepEqual(gate('/dashboard/jobs', '?q=react', false), { signIn: '/dashboard/jobs?q=react' });
  assert.deepEqual(gate('/settings', '', false), { signIn: null });
});

test('a session passes everywhere', () => {
  assert.equal(gate('/api/triage', '', true), 'next');
  assert.equal(gate('/dashboard', '', true), 'next');
});
