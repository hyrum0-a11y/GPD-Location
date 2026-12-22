import type { Tower } from '../../modules/gnss-cell/types';

export const TECH_NAMES: Record<Tower['tech'], string> = {
  LTE: '4G LTE',
  NR: '5G NR',
  WCDMA: '3G WCDMA',
  GSM: '2G GSM',
  CDMA: 'CDMA',
  'TD-SCDMA': '3G TD-SCDMA',
};

/** Serving cell first, then strongest signal. */
export function sortTowers(towers: Tower[]): Tower[] {
  return [...towers].sort(
    (a, b) => Number(b.registered) - Number(a.registered) || (b.dbm ?? -999) - (a.dbm ?? -999)
  );
}

export function towerKey(t: Tower, i: number): string {
  return `${t.tech}-${t.mcc}-${t.mnc}-${t.cellId ?? 'x'}-${t.pci ?? 'x'}-${t.channel ?? 'x'}-${i}`;
}

/**
 * Rough distance to the tower from timing advance, in metres. Only the serving cell
 * usually reports it. LTE: one step ≈ 78 m. GSM: one step ≈ 554 m. NR: microseconds of
 * round-trip time, so distance = c · t / 2.
 */
export function distanceFromTA(t: Tower): number | null {
  const ta = t.timingAdvance;
  if (ta == null || ta < 0) return null;
  if (t.tech === 'LTE') return Math.round(ta * 78.12);
  if (t.tech === 'GSM') return Math.round(ta * 553.85);
  if (t.tech === 'NR') return Math.round((ta * 299.792458) / 2);
  return null;
}

/** LTE cell id split into the base station (eNodeB) and its sector. */
export function lteParts(cellId: number | null): { enb: number; sector: number } | null {
  if (cellId == null) return null;
  return { enb: Math.floor(cellId / 256), sector: cellId % 256 };
}

/** Signal level 0–4 as 0..1 for a bar. */
export function levelFraction(level: number): number {
  return Math.max(0, Math.min(4, level)) / 4;
}

export function formatDistance(m: number): string {
  return m < 1000 ? `~${m} m` : `~${(m / 1000).toFixed(1)} km`;
}

/** Size of one timing-advance step in metres (NR reports microseconds: 1 µs ≈ 150 m). */
const TA_STEP_M: Partial<Record<Tower['tech'], number>> = { LTE: 78, GSM: 554, NR: 150 };

/**
 * Timing-advance distance as text, or null when the phone reported none.
 * A reading of 0 means "closer than one step", but many phones also report 0 when the
 * network hasn't measured it (for example while the phone is idle), so it is never shown as 0 m.
 */
export function timingDistanceLabel(t: Tower): string | null {
  const m = distanceFromTA(t);
  if (m == null) return null;
  if (m === 0) return `under ${TA_STEP_M[t.tech] ?? 80} m, or not measured`;
  return formatDistance(m);
}

/** Timing-advance distance only when it is a real, non-zero reading (for the radar ring and home tile). */
export function measuredTimingDistance(t: Tower): number | null {
  const m = distanceFromTA(t);
  return m != null && m > 0 ? m : null;
}

const DETAIL_LABELS: Record<string, [string, string]> = {
  rsrp: ['RSRP', 'dBm'],
  rsrq: ['RSRQ', 'dB'],
  snr: ['SNR', 'dB'],
  sinr: ['SINR', 'dB'],
  rssi: ['RSSI', 'dBm'],
  rscp: ['RSCP', 'dBm'],
  ecno: ['Ec/No', 'dB'],
  cqi: ['CQI', ''],
  csiRsrp: ['CSI-RSRP', 'dBm'],
  bandwidthKhz: ['Bandwidth', 'MHz'],
  towerLat: ['Tower lat', '°'],
  towerLon: ['Tower lon', '°'],
};

/** Readable label/value rows for a tower's extra measurements. */
export function detailRows(t: Tower): [string, string][] {
  return Object.entries(t.details).map(([k, v]) => {
    const [label, unit] = DETAIL_LABELS[k] ?? [k, ''];
    const value = k === 'bandwidthKhz' ? v / 1000 : k.startsWith('tower') ? v.toFixed(5) : v;
    return [label, unit ? `${value} ${unit}`.replace(' °', '°') : `${value}`];
  });
}
