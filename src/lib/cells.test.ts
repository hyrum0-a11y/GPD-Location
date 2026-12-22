import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detailRows, distanceFromTA, formatDistance, lteParts, measuredTimingDistance, sortTowers, timingDistanceLabel } from './cells.ts';
import type { Tower } from '../../modules/gnss-cell/types.ts';

const tower = (o: Partial<Tower>): Tower => ({
  tech: 'LTE', registered: false, mcc: '310', mnc: '260', area: 1, cellId: 1, pci: 1, channel: 1,
  bands: [], dbm: -100, level: 2, timingAdvance: null, details: {}, ...o,
});

test('serving cell first, then strongest', () => {
  const out = sortTowers([tower({ pci: 1, dbm: -80 }), tower({ pci: 2, dbm: -110, registered: true }), tower({ pci: 3, dbm: null }), tower({ pci: 4, dbm: -70 })]);
  assert.deepEqual(out.map((t) => t.pci), [2, 4, 1, 3]);
});

test('timing advance distance', () => {
  assert.equal(distanceFromTA(tower({ timingAdvance: 10 })), 781);
  assert.equal(distanceFromTA(tower({ tech: 'GSM', timingAdvance: 2 })), 1108);
  assert.equal(distanceFromTA(tower({ tech: 'NR', timingAdvance: 10 })), 1499);
  assert.equal(distanceFromTA(tower({ tech: 'WCDMA', timingAdvance: 3 })), null);
  assert.equal(distanceFromTA(tower({})), null);
});

test('LTE cell id splits into eNB and sector', () => {
  assert.deepEqual(lteParts(0x1a2b3c), { enb: 0x1a2b, sector: 0x3c });
  assert.equal(lteParts(null), null);
});

test('formatting', () => {
  assert.equal(formatDistance(781), '~781 m');
  assert.equal(formatDistance(2500), '~2.5 km');
  assert.deepEqual(detailRows(tower({ details: { rsrp: -95, bandwidthKhz: 20000, towerLat: 40.123456 } })), [
    ['RSRP', '-95 dBm'],
    ['Bandwidth', '20 MHz'],
    ['Tower lat', '40.12346°'],
  ]);
});

test('a zero timing advance is never shown as 0 m', () => {
  assert.equal(timingDistanceLabel(tower({ timingAdvance: 0 })), 'under 78 m, or not measured');
  assert.equal(timingDistanceLabel(tower({ tech: 'GSM', timingAdvance: 0 })), 'under 554 m, or not measured');
  assert.equal(timingDistanceLabel(tower({ timingAdvance: 10 })), '~781 m');
  assert.equal(timingDistanceLabel(tower({})), null);
  assert.equal(measuredTimingDistance(tower({ timingAdvance: 0 })), null);
  assert.equal(measuredTimingDistance(tower({ timingAdvance: 10 })), 781);
});
