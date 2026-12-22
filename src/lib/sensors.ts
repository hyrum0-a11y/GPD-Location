import { useEffect, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import { addScan, type Sample } from './history';
import GnssCell, { type CellEvent, type GnssEvent, type HeadingEvent } from '../../modules/gnss-cell';

/** False on iPhone and web: those systems don't let apps read satellites or cell towers. */
export const supported = Platform.OS === 'android' && GnssCell != null;

const P = PermissionsAndroid.PERMISSIONS;

export async function hasLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  return PermissionsAndroid.check(P.ACCESS_FINE_LOCATION);
}

/** Precise location is required for both raw GNSS status and cell info. */
export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return false;
  const res = await PermissionsAndroid.requestMultiple([P.ACCESS_FINE_LOCATION, P.ACCESS_COARSE_LOCATION, P.READ_PHONE_STATE]);
  return res[P.ACCESS_FINE_LOCATION] === PermissionsAndroid.RESULTS.GRANTED;
}

/** Live satellites + fix while the calling screen is mounted and `enabled`. */
export function useGnss(enabled: boolean): GnssEvent {
  const [state, setState] = useState<GnssEvent>({});
  useEffect(() => {
    if (!enabled || !GnssCell) return;
    const sub = GnssCell.addListener('onGnss', setState);
    return () => sub.remove();
  }, [enabled]);
  return state;
}

// Signal history for every cell heard while any screen is listening (kept in memory for this session).
let history: Record<string, Sample[]> = {};
let lastScan = 0;
const historyListeners = new Set<() => void>();

function record(e: CellEvent) {
  // Several screens can listen at once; each scan is recorded once.
  if (!e.towers || !e.time || e.time === lastScan) return;
  lastScan = e.time;
  history = addScan(history, e.towers, e.time);
  historyListeners.forEach((l) => l());
}

/** Live cell list while the calling screen is mounted and `enabled`. */
export function useCells(enabled: boolean): CellEvent {
  const [state, setState] = useState<CellEvent>({});
  useEffect(() => {
    if (!enabled || !GnssCell) return;
    const sub = GnssCell.addListener('onCells', (e) => {
      record(e);
      setState(e);
    });
    return () => sub.remove();
  }, [enabled]);
  return state;
}

/** Recorded signal samples per cell (see history.ts for keys), updated after each scan. */
export function useSignalHistory(): Record<string, Sample[]> {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    historyListeners.add(l);
    return () => {
      historyListeners.delete(l);
    };
  }, []);
  return history;
}

/** Permission state for a screen: null while checking. */
export function usePermission(): [boolean | null, () => Promise<void>] {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    hasLocationPermission().then(setOk);
  }, []);
  return [ok, async () => setOk(await requestLocationPermission())];
}

/**
 * Magnetic declination at a position: how far magnetic north is from true north, east positive.
 * Rounded to ~1 km of movement so it isn't recomputed on every GPS update.
 */
export function useDeclination(fix: { latitude: number; longitude: number; altitude: number | null } | null | undefined): number | null {
  const lat = fix ? Math.round(fix.latitude * 100) / 100 : null;
  const lon = fix ? Math.round(fix.longitude * 100) / 100 : null;
  const alt = fix?.altitude ?? 0;
  const [d, setD] = useState<number | null>(null);
  useEffect(() => {
    if (lat == null || lon == null || !GnssCell) return;
    try {
      setD(GnssCell.declination(lat, lon, alt));
    } catch {
      setD(null);
    }
    // altitude barely matters; don't recompute for it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lon]);
  return d;
}

/** Live compass heading while `enabled` (the sensor is off otherwise). */
export function useHeading(enabled: boolean): HeadingEvent {
  const [state, setState] = useState<HeadingEvent>({});
  useEffect(() => {
    if (!enabled || !GnssCell) return;
    const sub = GnssCell.addListener('onHeading', setState);
    return () => sub.remove();
  }, [enabled]);
  return state;
}
