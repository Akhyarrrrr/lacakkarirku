import { test } from 'node:test';
import assert from 'node:assert/strict';
import { demoMayNot, sameOriginPost } from './demo-guard';

const demo = 'demo@example.test';

test('the shared demo account cannot change or inspect the account', () => {
  for (const path of ['/change-password', '/change-email', '/update-user', '/delete-user', '/list-sessions', '/revoke-other-sessions', '/revoke-sessions', '/revoke-session', '/set-password']) {
    assert.equal(demoMayNot(path, { sessionEmail: 'Demo@Example.test' }, demo), true, path);
  }
});

test('nobody can request a password reset for the demo address', () => {
  assert.equal(demoMayNot('/request-password-reset', { bodyEmail: 'demo@example.test' }, demo), true);
  assert.equal(demoMayNot('/forget-password', { bodyEmail: 'demo@example.test' }, demo), true);
});

test('normal users and normal paths are untouched', () => {
  assert.equal(demoMayNot('/change-password', { sessionEmail: 'me@a.com' }, demo), false);
  assert.equal(demoMayNot('/get-session', { sessionEmail: demo }, demo), false);
  assert.equal(demoMayNot('/sign-out', { sessionEmail: demo }, demo), false);
  assert.equal(demoMayNot('/change-password', { sessionEmail: demo }, ''), false);
});

test('demo sign-in only from a form on this site', () => {
  const app = 'https://lacakkarirku.vercel.app';
  assert.equal(sameOriginPost(new Headers({ origin: app }), app), true);
  assert.equal(sameOriginPost(new Headers({ 'sec-fetch-site': 'same-origin' }), app), true);
  assert.equal(sameOriginPost(new Headers({ origin: 'https://evil.example' }), app), false);
  assert.equal(sameOriginPost(new Headers({ 'sec-fetch-site': 'cross-site' }), app), false);
  assert.equal(sameOriginPost(new Headers(), app), false);
});
