import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSafeUrl } from './safe-url';

test('allows public http(s) job links', () => {
  assert.equal(isSafeUrl('https://www.linkedin.com/jobs/view/123'), true);
  assert.equal(isSafeUrl('http://glints.com/id/opportunities/jobs/x/1'), true);
});

test('rejects local, private and odd targets', () => {
  for (const url of [
    'http://localhost:3000/',
    'http://127.0.0.1/',
    'http://10.0.0.5/admin',
    'http://192.168.1.1/',
    'http://172.16.4.2/',
    'http://169.254.169.254/latest/meta-data',
    'http://100.64.0.1/',
    'http://[::1]/',
    'http://0.0.0.0/',
    'http://router.local/',
    'https://user:pass@example.com/',
    'https://example.com:8443/',
    'file:///C:/Windows/win.ini',
    'javascript:alert(1)',
    'not a url',
  ]) {
    assert.equal(isSafeUrl(url), false, url);
  }
});
