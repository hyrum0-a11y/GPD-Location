import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bandName, cn0Fraction, countByConstellation, satKey, skyXY, sortSatellites } from './gnss.ts';
import type { Satellite } from '../../modules/gnss-cell/types.ts';

const sat = (o: Partial<Satellite>): Satellite => ({
  constellation: 'GPS', svid: 1, cn0: 30, elevation: 45, azimuth: 0, usedInFix: false,
  hasAlmanac: true, hasEphemeris: true, carrierHz: 1575.42e6, ...o,
});

test('band names', () => {
  assert.equal(bandName('GPS', 1575.42e6), 'L1');
  assert.equal(bandName('GPS', 1176.45e6), 'L5');
  assert.equal(bandName('GALILEO', 1575.42e6), 'E1');
  assert.equal(bandName('GALILEO', 1176.45e6), 'E5a');
  assert.equal(bandName('BEIDOU', 1561.098e6), 'B1I');
  assert.equal(bandName('BEIDOU', 1176.45e6), 'B2a');
  assert.equal(bandName('GLONASS', 1602.5625e6), 'G1');
  assert.equal(bandName('GPS', null), '—');
  assert.equal(bandName('GPS', 1500e6), '1500 MHz');
});

test('sorting puts used-in-fix first, then signal', () => {
  const out = sortSatellites([sat({ svid: 1, cn0: 40 }), sat({ svid: 2, cn0: 20, usedInFix: true }), sat({ svid: 3, cn0: 45 })]);
  assert.deepEqual(out.map((s) => s.svid), [2, 3, 1]);
});

test('sky plot positions', () => {
  const top = skyXY(90, 123);
  assert.ok(Math.abs(top.x) < 1e-9 && Math.abs(top.y) < 1e-9);
  const north = skyXY(0, 0);
  assert.ok(Math.abs(north.x) < 1e-9 && Math.abs(north.y + 1) < 1e-9);
  const east = skyXY(45, 90);
  assert.ok(Math.abs(east.x - 0.5) < 1e-9 && Math.abs(east.y) < 1e-9);
});

test('cn0 fraction clamps', () => {
  assert.equal(cn0Fraction(-5), 0);
  assert.equal(cn0Fraction(25), 0.5);
  assert.equal(cn0Fraction(80), 1);
});

test('dual-band satellites count once and get distinct keys', () => {
  const l1 = sat({ svid: 5, usedInFix: true });
  const l5 = sat({ svid: 5, carrierHz: 1176.45e6 });
  assert.notEqual(satKey(l1), satKey(l5));
  assert.deepEqual(countByConstellation([l1, l5, sat({ constellation: 'GALILEO', svid: 9 })]), [
    { id: 'GPS', seen: 1, used: 1 },
    { id: 'GALILEO', seen: 1, used: 0 },
  ]);
});
