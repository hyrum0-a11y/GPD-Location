import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addScan, dbmRange, historyKey, stats } from './history.ts';
import type { Tower } from '../../modules/gnss-cell/types.ts';

const tower = (o: Partial<Tower>): Tower => ({
  tech: 'LTE', registered: true, mcc: '310', mnc: '260', area: 1, cellId: 99, pci: 7, channel: 5230,
  bands: [], dbm: -90, level: 3, timingAdvance: null, details: {}, ...o,
});

test('neighbours without full IDs still get a stable key', () => {
  assert.equal(historyKey(tower({})), 'LTE:310:260:1:99');
  assert.equal(historyKey(tower({ cellId: null })), 'LTE:5230:7');
});

test('scans accumulate and old samples drop off', () => {
  let h = addScan({}, [tower({ dbm: -90 })], 1000, 5000);
  h = addScan(h, [tower({ dbm: -95 }), tower({ cellId: null, dbm: null })], 4000, 5000);
  assert.deepEqual(h['LTE:310:260:1:99'], [{ t: 1000, dbm: -90 }, { t: 4000, dbm: -95 }]);
  assert.equal(h['LTE:5230:7'], undefined);
  h = addScan(h, [], 7000, 5000);
  assert.deepEqual(h['LTE:310:260:1:99'], [{ t: 4000, dbm: -95 }]);
});

test('stats and chart range', () => {
  assert.deepEqual(stats([{ t: 0, dbm: -90 }, { t: 1, dbm: -100 }]), { min: -100, max: -90, latest: -100, avg: -95 });
  assert.deepEqual(dbmRange([{ t: 0, dbm: -92 }, { t: 1, dbm: -95 }]), { lo: -110, hi: -90 });
  assert.deepEqual(dbmRange([{ t: 0, dbm: -70 }, { t: 1, dbm: -115 }]), { lo: -120, hi: -60 });
  assert.deepEqual(dbmRange([]), { lo: -120, hi: -60 });
});
