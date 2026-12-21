import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFromTag, isNewer } from './updateMath.ts';

test('release tags parse to build numbers', () => {
  assert.equal(buildFromTag('build-12'), 12);
  assert.equal(buildFromTag('v1.0'), 0);
});

test('newer builds are offered, including to preview builds', () => {
  assert.equal(isNewer(3, 2), true);
  assert.equal(isNewer(2, 2), false);
  assert.equal(isNewer(1, 2), false);
  assert.equal(isNewer(1, 0), true);
  assert.equal(isNewer(0, 0), false);
});
