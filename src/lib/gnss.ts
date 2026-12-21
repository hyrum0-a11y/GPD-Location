import type { ConstellationId, Satellite } from '../../modules/gnss-cell/types';

export const CONSTELLATIONS: Record<ConstellationId, { name: string; short: string; color: string }> = {
  GPS: { name: 'GPS (USA)', short: 'GPS', color: '#2F7DE1' },
  GLONASS: { name: 'GLONASS (Russia)', short: 'GLO', color: '#C0392B' },
  GALILEO: { name: 'Galileo (EU)', short: 'GAL', color: '#1E8449' },
  BEIDOU: { name: 'BeiDou (China)', short: 'BDS', color: '#D68910' },
  QZSS: { name: 'QZSS (Japan)', short: 'QZS', color: '#8E44AD' },
  IRNSS: { name: 'NavIC (India)', short: 'IRN', color: '#E67E22' },
  SBAS: { name: 'SBAS (augmentation)', short: 'SBA', color: '#7F8C8D' },
  UNKNOWN: { name: 'Unknown', short: '?', color: '#95A5A6' },
};

/** Common band name for a satellite's carrier frequency, e.g. L1, L5, E5a. */
export function bandName(c: ConstellationId, hz: number | null): string {
  if (hz == null) return '—';
  const mhz = hz / 1e6;
  const near = (f: number) => Math.abs(mhz - f) < 3;
  if (c === 'GLONASS' && mhz >= 1598 && mhz <= 1610) return 'G1';
  if (c === 'GLONASS' && mhz >= 1242 && mhz <= 1252) return 'G2';
  if (c === 'BEIDOU' && near(1561.098)) return 'B1I';
  if (c === 'BEIDOU' && near(1268.52)) return 'B3';
  if (near(1575.42)) return c === 'GALILEO' ? 'E1' : c === 'BEIDOU' ? 'B1C' : 'L1';
  if (near(1176.45)) return c === 'GALILEO' ? 'E5a' : c === 'BEIDOU' ? 'B2a' : 'L5';
  if (near(1207.14)) return c === 'BEIDOU' ? 'B2b' : 'E5b';
  if (near(1227.6)) return 'L2';
  if (near(1278.75)) return 'E6';
  return `${Math.round(mhz)} MHz`;
}

/** Stable list key: the same satellite can show up once per band. */
export function satKey(s: Satellite): string {
  return `${s.constellation}-${s.svid}-${Math.round((s.carrierHz ?? 0) / 1e5)}`;
}

/** Used-in-fix first, then strongest signal. */
export function sortSatellites(sats: Satellite[]): Satellite[] {
  return [...sats].sort((a, b) => Number(b.usedInFix) - Number(a.usedInFix) || b.cn0 - a.cn0);
}

/** Signal strength as 0..1, where ~50 dB-Hz counts as excellent. */
export function cn0Fraction(cn0: number): number {
  return Math.max(0, Math.min(1, cn0 / 50));
}

/**
 * Position on a sky plot of radius 1: centre is straight overhead, the rim is the horizon,
 * north is up and east is right. Returns x, y in -1..1 (y grows downward, like screen coordinates).
 */
export function skyXY(elevation: number, azimuth: number): { x: number; y: number } {
  const r = (90 - Math.max(0, Math.min(90, elevation))) / 90;
  const a = (azimuth * Math.PI) / 180;
  return { x: r * Math.sin(a), y: -r * Math.cos(a) };
}

export type ConstellationCount = { id: ConstellationId; seen: number; used: number };

/** Satellites seen and used per constellation, counting each satellite once even if heard on two bands. */
export function countByConstellation(sats: Satellite[]): ConstellationCount[] {
  const seen = new Map<ConstellationId, Set<number>>();
  const used = new Map<ConstellationId, Set<number>>();
  for (const s of sats) {
    if (!seen.has(s.constellation)) seen.set(s.constellation, new Set());
    seen.get(s.constellation)!.add(s.svid);
    if (s.usedInFix) {
      if (!used.has(s.constellation)) used.set(s.constellation, new Set());
      used.get(s.constellation)!.add(s.svid);
    }
  }
  return [...seen.entries()]
    .map(([id, set]) => ({ id, seen: set.size, used: used.get(id)?.size ?? 0 }))
    .sort((a, b) => b.used - a.used || b.seen - a.seen);
}

const EARTH_RADIUS_KM = 6371;
const GEO_ALT_KM = 35786;

export type Orbit = { kind: 'MEO' | 'IGSO' | 'GEO'; altitudeKm: number };

/** BeiDou satellites in geostationary and inclined-geosynchronous orbits; the rest are MEO. */
const BDS_GEO = new Set([1, 2, 3, 4, 5, 59, 60, 61, 62, 63]);
const BDS_IGSO = new Set([6, 7, 8, 9, 10, 13, 16, 31, 38, 39, 40, 56]);

/** Nominal orbit height above the Earth's surface for a satellite. */
export function orbitOf(c: ConstellationId, svid: number): Orbit {
  switch (c) {
    case 'GPS':
      return { kind: 'MEO', altitudeKm: 20180 };
    case 'GLONASS':
      return { kind: 'MEO', altitudeKm: 19130 };
    case 'GALILEO':
      return { kind: 'MEO', altitudeKm: 23222 };
    case 'BEIDOU':
      if (BDS_GEO.has(svid)) return { kind: 'GEO', altitudeKm: GEO_ALT_KM };
      if (BDS_IGSO.has(svid)) return { kind: 'IGSO', altitudeKm: GEO_ALT_KM };
      return { kind: 'MEO', altitudeKm: 21528 };
    case 'QZSS':
    case 'IRNSS':
      return { kind: 'IGSO', altitudeKm: GEO_ALT_KM };
    default:
      return { kind: 'GEO', altitudeKm: GEO_ALT_KM };
  }
}

/**
 * Straight-line distance from you to a satellite, in km, from its orbit height and how high
 * it sits in your sky. Overhead it equals the orbit height; near the horizon it's ~25% more.
 * Accurate to about 1–2% (real orbits aren't perfect circles).
 */
export function slantRangeKm(elevationDeg: number, altitudeKm: number): number {
  const e = (Math.max(0, Math.min(90, elevationDeg)) * Math.PI) / 180;
  const r = EARTH_RADIUS_KM;
  const R = r + altitudeKm;
  return Math.sqrt(R * R - (r * Math.cos(e)) ** 2) - r * Math.sin(e);
}

/** Satellite distance in km, or null when its position in the sky isn't known yet. */
export function satelliteDistanceKm(s: Satellite): number | null {
  if (s.elevation <= 0 && s.azimuth <= 0) return null;
  return slantRangeKm(s.elevation, orbitOf(s.constellation, s.svid).altitudeKm);
}

/** "20.4k" style label for a distance in km, to fit a narrow column. */
export function formatThousandsKm(km: number): string {
  return `${(km / 1000).toFixed(1)}k`;
}

/** Time for the signal to reach you, in milliseconds. */
export function travelTimeMs(km: number): number {
  return (km / 299792.458) * 1000;
}
