import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_PROFILE, mergeProfiles } from './profile-merge';

test('falls back to defaults when nobody has a profile', () => {
  assert.deepEqual(mergeProfiles([], []), DEFAULT_PROFILE);
});

test('unions keywords and locations, lowercased and deduplicated', () => {
  const p = mergeProfiles(
    [{ keywords: ['React', 'Frontend'], locations: ['Jakarta'], excludeKeywords: null, targetLevel: 'mid', skills: ['TypeScript'] }],
    ['react', 'Node.js'],
  );
  assert.deepEqual(p.keywords, ['react', 'frontend']);
  assert.deepEqual(p.locations, ['Jakarta']);
  assert.deepEqual(p.excludeKeywords, DEFAULT_PROFILE.excludeKeywords);
  assert.equal(p.level, 'mid');
  assert.deepEqual(p.skills, ['typescript', 'react', 'node.js']);
});

test('ignores an unknown level', () => {
  const p = mergeProfiles([{ keywords: null, locations: null, excludeKeywords: null, targetLevel: 'wizard', skills: null }], []);
  assert.equal(p.level, DEFAULT_PROFILE.level);
});
