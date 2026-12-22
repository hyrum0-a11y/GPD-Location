import type { Tower } from '../../modules/gnss-cell/types';

export type Sample = { t: number; dbm: number };

/** How much history to keep per cell. */
export const HISTORY_MS = 10 * 60 * 1000;

/** Stable key for a cell across scans: full ID when known, else tech + channel + PCI (neighbours). */
export function historyKey(t: Tower): string {
  if (t.mcc && t.mnc && t.area != null && t.cellId != null) return `${t.tech}:${t.mcc}:${t.mnc}:${t.area}:${t.cellId}`;
  return `${t.tech}:${t.channel ?? '?'}:${t.pci ?? '?'}`;
}

/** Adds one scan's readings and drops anything older than the window. Returns a new map. */
export function addScan(hist: Record<string, Sample[]>, towers: Tower[], now: number, windowMs = HISTORY_MS): Record<string, Sample[]> {
  const out: Record<string, Sample[]> = {};
  const cutoff = now - windowMs;
  for (const [k, s] of Object.entries(hist)) {
    const kept = s.filter((x) => x.t >= cutoff);
    if (kept.length) out[k] = kept;
  }
  for (const t of towers) {
    if (t.dbm == null) continue;
    const k = historyKey(t);
    out[k] = [...(out[k] ?? []), { t: now, dbm: t.dbm }];
  }
  return out;
}

export type Stats = { min: number; max: number; latest: number; avg: number };

export function stats(s: Sample[]): Stats | null {
  if (!s.length) return null;
  const v = s.map((x) => x.dbm);
  return { min: Math.min(...v), max: Math.max(...v), latest: v[v.length - 1], avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length) };
}

/** Y-range for a chart: covers the data and snaps outward to 10 dB, at least 20 dB tall. */
export function dbmRange(s: Sample[]): { lo: number; hi: number } {
  const st = stats(s);
  if (!st) return { lo: -120, hi: -60 };
  let lo = Math.floor((st.min - 2) / 10) * 10;
  let hi = Math.ceil((st.max + 2) / 10) * 10;
  if (hi - lo < 20) {
    const mid = (hi + lo) / 2;
    lo = Math.floor((mid - 10) / 10) * 10;
    hi = lo + 20;
  }
  return { lo, hi };
}
