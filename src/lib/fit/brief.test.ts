import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBrief } from './brief-parse';

test('parses a valid brief', () => {
  const brief = parseBrief('{"fit":4,"reasons":["Strong React match","Remote from Indonesia"],"redFlags":["Needs Go"]}');
  assert.deepEqual(brief, { fit: 4, reasons: ['Strong React match', 'Remote from Indonesia'], redFlags: ['Needs Go'] });
});

test('clamps fit into 1..5', () => {
  assert.equal(parseBrief('{"fit":7,"reasons":["a"],"redFlags":[]}')?.fit, 5);
  assert.equal(parseBrief('{"fit":0,"reasons":["a"],"redFlags":[]}')?.fit, 1);
});

test('prose without JSON is rejected', () => {
  assert.equal(parseBrief('This job looks like a good fit for you.'), null);
});

test('keeps at most three reasons', () => {
  assert.equal(parseBrief('{"fit":3,"reasons":["a","b","c","d","e"],"redFlags":[]}')?.reasons.length, 3);
});

test('finds the JSON inside a fenced answer', () => {
  assert.equal(parseBrief('Here you go:\n```json\n{"fit":2,"reasons":["x"],"redFlags":[]}\n```')?.fit, 2);
});
