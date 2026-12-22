const EARTH_RADIUS_M = 6371000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export type LatLon = { latitude: number; longitude: number };

/** Great-circle distance in metres. */
export function distanceM(a: LatLon, b: LatLon): number {
  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Compass bearing from a to b, 0–360°, 0 = north, 90 = east. */
export function bearingDeg(a: LatLon, b: LatLon): number {
  const φ1 = rad(a.latitude);
  const φ2 = rad(b.latitude);
  const Δλ = rad(b.longitude - a.longitude);
  const y = Math.sin(Δλ) * Math.cos(φ2);
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** 8-point compass direction, e.g. 47° → "NE". */
export function compassPoint(bearing: number): string {
  return POINTS[Math.round((((bearing % 360) + 360) % 360) / 45) % 8];
}

/** "850 m" / "2.4 km". */
export function formatMeters(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

/** A round radar radius (in metres) that fits the farthest point: 500 m, 1 km, 2 km, 5 km, 10 km… */
export function niceRadius(maxM: number): number {
  const steps = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000];
  return steps.find((s) => s >= maxM) ?? Math.ceil(maxM / 100000) * 100000;
}

/** Position on a radar of radius 1, north up, east right; y grows downward. */
export function radarXY(distance: number, bearing: number, radius: number): { x: number; y: number } {
  const r = Math.min(1, distance / radius);
  const b = rad(bearing);
  return { x: r * Math.sin(b), y: -r * Math.cos(b) };
}

/** "11.2° E" / "3.4° W" for a declination. */
export function formatDeclination(d: number): string {
  return `${Math.abs(d).toFixed(1)}° ${d >= 0 ? 'E' : 'W'}`;
}

/** Heading relative to true north, from a magnetic heading and the local declination (east positive). */
export function trueHeading(magnetic: number, declination: number | null): number {
  return (((magnetic + (declination ?? 0)) % 360) + 360) % 360;
}
