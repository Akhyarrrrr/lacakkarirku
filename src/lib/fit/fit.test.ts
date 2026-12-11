import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractSkills } from './skills';
import { jobFlags } from './flags';
import { scoreJob } from './score';
import type { SearchProfile } from '../jobs/types';

const now = new Date('2026-12-11T00:00:00Z');
const DAY = 86_400_000;
const profile: SearchProfile = {
  keywords: ['frontend'],
  locations: ['Jakarta', 'Remote'],
  excludeKeywords: ['principal'],
  level: 'junior',
  skills: [],
};
const job = (over: Partial<Parameters<typeof jobFlags>[0]> = {}) => ({
  postedAt: now,
  firstSeenAt: now,
  liveStatus: 'unknown',
  workMode: 'remote' as const,
  remoteScope: 'worldwide' as const,
  location: 'Remote',
  title: 'Frontend Engineer',
  description: '',
  ...over,
});
const many = ['React', 'TypeScript', 'JavaScript', 'HTML', 'CSS', 'Tailwind CSS', 'Next.js', 'Vue', 'Node.js', 'Express', 'Laravel', 'PHP', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'Docker', 'Git', 'GitHub', 'Figma', 'REST API', 'GraphQL', 'Jest', 'Vite', 'Python', 'Linux', 'Nginx', 'Firebase', 'Redux', 'Sass'];

test('a candidate with both required skills fits 5', () => {
  const fit = scoreJob(job({ description: 'We need React and TypeScript.' }), many, profile, now);
  assert.equal(fit.fit, 5);
});

test('half the required skills fits 3 and names what is missing', () => {
  const fit = scoreJob(job({ description: 'Stack: React, TypeScript, Go, Kubernetes.' }), ['React', 'TypeScript'], profile, now);
  assert.equal(fit.fit, 3);
  assert.deepEqual(fit.missing, ['Go', 'Kubernetes']);
  assert.deepEqual(fit.reasons, ['Matches React, TypeScript · Missing Go, Kubernetes']);
});

test('Go is not found inside other words', () => {
  assert.ok(!extractSkills('We use Google Cloud and go to market fast').includes('Go'));
  assert.ok(extractSkills('Backend in Golang').includes('Go'));
  assert.ok(!extractSkills('JavaScript only').includes('Java'));
  assert.ok(extractSkills('Next.js, Node.js and C# (.NET)').includes('Next.js'));
});

test('a job without a posted date is fresh when first seen', () => {
  assert.ok(!jobFlags(job({ postedAt: null, firstSeenAt: now }), profile, now).includes('stale'));
  assert.ok(jobFlags(job({ postedAt: new Date(now.getTime() - 20 * DAY) }), profile, now).includes('stale'));
});

test('seniority above a junior target is flagged in English and Indonesian', () => {
  assert.ok(!jobFlags(job({ description: 'Minimal 3 tahun pengalaman di React' }), profile, now).includes('too-senior'));
  assert.ok(jobFlags(job({ description: 'Minimal 5 tahun pengalaman' }), profile, now).includes('too-senior'));
  assert.ok(jobFlags(job({ title: 'Senior Frontend Engineer' }), profile, now).includes('too-senior'));
  assert.ok(jobFlags(job({ description: '5+ years of experience with React' }), profile, now).includes('too-senior'));
});

test('company age is not a years-of-experience requirement', () => {
  assert.ok(!jobFlags(job({ description: 'Founded 12 years ago, we serve 10 million users.' }), profile, now).includes('too-senior'));
  assert.ok(jobFlags(job({ description: 'At least 6 years building web apps' }), profile, now).includes('too-senior'));
});

test('restricted remote and onsite elsewhere are flagged', () => {
  assert.ok(jobFlags(job({ remoteScope: 'restricted' }), profile, now).includes('remote-restricted'));
  assert.ok(jobFlags(job({ workMode: 'onsite', remoteScope: 'unknown', location: 'Surabaya, Jawa Timur' }), profile, now).includes('onsite-elsewhere'));
  assert.ok(!jobFlags(job({ workMode: 'onsite', remoteScope: 'unknown', location: 'Jakarta Selatan' }), profile, now).includes('onsite-elsewhere'));
});

test('closed postings and excluded keywords are flagged', () => {
  assert.ok(jobFlags(job({ liveStatus: 'closed' }), profile, now).includes('closed'));
  assert.ok(jobFlags(job({ title: 'Principal Frontend Engineer' }), profile, now).includes('excluded-keyword'));
});

test('seniority lowers the score by one', () => {
  const fit = scoreJob(job({ title: 'Senior Frontend Engineer', description: 'React and TypeScript' }), many, profile, now);
  assert.equal(fit.fit, 4);
});

test('too little detail scores a neutral 3', () => {
  assert.equal(scoreJob(job({ description: 'Great team, apply now.' }), many, profile, now).fit, 3);
});

const indonesiaProfile: SearchProfile = { ...profile, locations: ['Indonesia', 'Remote'] };

test('Indonesian cities count as Indonesia', () => {
  for (const location of ['On-site · Setiabudi, Jakarta Selatan', 'Gunung Putri, Kab. Bogor', 'Kemantren Gondokusuman, Yogyakarta']) {
    assert.ok(!jobFlags(job({ workMode: 'onsite', remoteScope: 'unknown', location }), indonesiaProfile, now).includes('onsite-elsewhere'), location);
  }
});

test('a city abroad with no remote mention is onsite elsewhere', () => {
  assert.ok(jobFlags(job({ workMode: 'unknown', remoteScope: 'unknown', location: 'Ahmedabad, Gujarat, India' }), indonesiaProfile, now).includes('onsite-elsewhere'));
  assert.ok(!jobFlags(job({ workMode: 'unknown', remoteScope: 'unknown', location: 'Remote' }), indonesiaProfile, now).includes('onsite-elsewhere'));
  assert.ok(!jobFlags(job({ workMode: 'unknown', remoteScope: 'unknown', location: '' }), indonesiaProfile, now).includes('onsite-elsewhere'));
});

test('without any candidate skills the score stays neutral', () => {
  const fit = scoreJob(job({ description: 'React and TypeScript' }), [], profile, now);
  assert.equal(fit.fit, 3);
  assert.match(fit.reasons[0], /CV|skills/);
});
