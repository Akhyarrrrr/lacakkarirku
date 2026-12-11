import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dashboardReturn } from './dashboard-return';

test('falls back to the dashboard when no target is given', () => {
  assert.equal(dashboardReturn(null), '/dashboard');
});

test('keeps a dashboard path with its query', () => {
  assert.equal(dashboardReturn('/dashboard/jobs?x=1'), '/dashboard/jobs?x=1');
});

test('rejects an absolute external URL', () => {
  assert.equal(dashboardReturn('https://evil.com'), '/dashboard');
});

test('rejects path traversal out of the dashboard', () => {
  assert.equal(dashboardReturn('/dashboard/../admin'), '/dashboard');
});

test('rejects backslash tricks', () => {
  assert.equal(dashboardReturn('/\\evil'), '/dashboard');
});
