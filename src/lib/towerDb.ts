import type { Tower } from '../../modules/gnss-cell/types';

/** Where a cell database thinks a cell is. OpenCelliD gives a crowd-sourced estimate, not a surveyed spot. */
export type TowerFix = { lat: number; lon: number; rangeM: number | null; samples: number | null; source: 'opencellid' | 'cdma' };

export type Lookup =
  | { status: 'found'; fix: TowerFix; at: number }
  | { status: 'missing'; at: number }
  | { status: 'error'; message: string; at: number };

const RADIO: Record<Tower['tech'], string> = {
  LTE: 'LTE',
  NR: 'NR',
  WCDMA: 'UMTS',
  'TD-SCDMA': 'UMTS',
  GSM: 'GSM',
  CDMA: 'CDMA',
};

/** Identity used to look a cell up and cache it; null when the phone didn't report enough of it. */
export function cellIdentity(t: Tower): string | null {
  if (!t.mcc || !t.mnc || t.area == null || t.cellId == null) return null;
  return `${RADIO[t.tech]}:${t.mcc}:${t.mnc}:${t.area}:${t.cellId}`;
}

export function opencellidUrl(t: Tower, key: string): string | null {
  if (!cellIdentity(t)) return null;
  const q = new URLSearchParams({
    key,
    mcc: t.mcc!,
    mnc: t.mnc!,
    lac: String(t.area),
    cellid: String(t.cellId),
    radio: RADIO[t.tech],
    format: 'json',
  });
  return `https://opencellid.org/cell/get?${q.toString()}`;
}

/** Turns an OpenCelliD answer into a lookup result. */
export function parseOpencellid(body: unknown, now: number): Lookup {
  const b = (body ?? {}) as Record<string, unknown>;
  const lat = Number(b.lat);
  const lon = Number(b.lon);
  if (Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0)) {
    const range = Number(b.range);
    const samples = Number(b.samples);
    return {
      status: 'found',
      at: now,
      fix: { lat, lon, rangeM: Number.isFinite(range) && range > 0 ? range : null, samples: Number.isFinite(samples) ? samples : null, source: 'opencellid' },
    };
  }
  const err = typeof b.error === 'string' ? b.error : '';
  if (!err || /not\s*found/i.test(err)) return { status: 'missing', at: now };
  return { status: 'error', message: err, at: now };
}

/** CDMA cells broadcast their own position, so no lookup is needed. */
export function cdmaFix(t: Tower): TowerFix | null {
  const lat = t.details.towerLat;
  const lon = t.details.towerLon;
  return lat != null && lon != null ? { lat, lon, rangeM: null, samples: null, source: 'cdma' } : null;
}

const WEEK = 7 * 24 * 3600 * 1000;

/** Found cells are kept; misses and errors are retried after a week / an hour. */
export function needsLookup(l: Lookup | undefined, now: number): boolean {
  if (!l) return true;
  if (l.status === 'found') return false;
  if (l.status === 'missing') return now - l.at > WEEK;
  return now - l.at > 3600 * 1000;
}
