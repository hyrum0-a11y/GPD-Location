import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bearingDeg, compassPoint, distanceM, formatMeters, niceRadius, radarXY } from './geo.ts';
import { cellIdentity, needsLookup, opencellidUrl, parseOpencellid } from './towerDb.ts';
import type { Tower } from '../../modules/gnss-cell/types.ts';

test('distance and bearing', () => {
  const a = { latitude: 40, longitude: -111 };
  const north = { latitude: 40.01, longitude: -111 };
  assert.ok(Math.abs(distanceM(a, north) - 1112) < 2);
  assert.ok(Math.abs(bearingDeg(a, north)) < 0.01);
  const east = { latitude: 40, longitude: -110.99 };
  assert.ok(Math.abs(bearingDeg(a, east) - 90) < 0.1);
});

test('compass, formatting, radar', () => {
  assert.equal(compassPoint(0), 'N');
  assert.equal(compassPoint(47), 'NE');
  assert.equal(compassPoint(350), 'N');
  assert.equal(compassPoint(-90), 'W');
  assert.equal(formatMeters(843), '840 m');
  assert.equal(formatMeters(2449), '2.4 km');
  assert.equal(formatMeters(23400), '23 km');
  assert.equal(niceRadius(1200), 2000);
  const p = radarXY(500, 90, 1000);
  assert.ok(Math.abs(p.x - 0.5) < 1e-9 && Math.abs(p.y) < 1e-9);
  assert.equal(radarXY(5000, 0, 1000).y, -1);
});

const tower = (o: Partial<Tower>): Tower => ({
  tech: 'LTE', registered: true, mcc: '310', mnc: '260', area: 123, cellId: 456789, pci: 1, channel: 1,
  bands: [], dbm: -90, level: 3, timingAdvance: null, details: {}, ...o,
});

test('OpenCelliD request and parsing', () => {
  assert.equal(cellIdentity(tower({ cellId: null })), null);
  assert.equal(
    opencellidUrl(tower({}), 'K'),
    'https://opencellid.org/cell/get?key=K&mcc=310&mnc=260&lac=123&cellid=456789&radio=LTE&format=json'
  );
  const found = parseOpencellid({ lat: 40.1, lon: -111.6, range: 1200, samples: 30 }, 1);
  assert.equal(found.status, 'found');
  assert.equal(parseOpencellid({ error: 'Cell not found', code: 1 }, 1).status, 'missing');
  assert.deepEqual(parseOpencellid({ error: 'Invalid API key' }, 1), { status: 'error', message: 'Invalid API key', at: 1 });
});

test('cache refresh rules', () => {
  const now = 10 * 24 * 3600 * 1000;
  assert.equal(needsLookup(undefined, now), true);
  assert.equal(needsLookup({ status: 'found', at: 0, fix: { lat: 1, lon: 1, rangeM: null, samples: null, source: 'opencellid' } }, now), false);
  assert.equal(needsLookup({ status: 'missing', at: now - 1000 }, now), false);
  assert.equal(needsLookup({ status: 'missing', at: 0 }, now), true);
});

import { formatDeclination } from './geo.ts';

test('declination formatting', () => {
  assert.equal(formatDeclination(11.24), '11.2° E');
  assert.equal(formatDeclination(-3.45), '3.5° W');
});

import { trueHeading } from './geo.ts';

test('true heading adds declination and wraps', () => {
  assert.equal(trueHeading(10, -6.2).toFixed(1), '3.8');
  assert.equal(trueHeading(2, -6), 356);
  assert.equal(trueHeading(355, 10), 5);
  assert.equal(trueHeading(90, null), 90);
});
