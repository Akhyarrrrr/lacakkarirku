import { test } from 'node:test';
import assert from 'node:assert/strict';
import { digestText, isPushEndpoint, pickInstantAlerts } from './push-text';

test('digestText: nothing new means no notification', () => {
  assert.equal(digestText(0, 0), null);
});

test('digestText: counts new jobs and strong fits', () => {
  assert.equal(digestText(9, 3), '9 new jobs · 3 fit 4+');
  assert.equal(digestText(1, 0), '1 new job');
});

test('pickInstantAlerts: fit 4+ only, best first, at most 3 a day', () => {
  const jobs = [{ id: 'a', fit: 5 }, { id: 'b', fit: 4 }, { id: 'c', fit: 3 }, { id: 'd', fit: 4 }];
  assert.deepEqual(pickInstantAlerts(jobs, 1), ['a', 'b']);
  assert.deepEqual(pickInstantAlerts(jobs, 3), []);
});

test('isPushEndpoint: only real push services, so a subscription cannot point the server at anything else', () => {
  for (const ok of ['https://fcm.googleapis.com/fcm/send/abc', 'https://web.push.apple.com/QAbc', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-par02p.notify.windows.com/w/?token=x']) {
    assert.equal(isPushEndpoint(ok), true, ok);
  }
  for (const bad of ['http://fcm.googleapis.com/fcm/send/abc', 'https://169.254.169.254/latest', 'https://evil.com/push.apple.com', 'https://push.apple.com.evil.com/x', 'not a url']) {
    assert.equal(isPushEndpoint(bad), false, bad);
  }
});
