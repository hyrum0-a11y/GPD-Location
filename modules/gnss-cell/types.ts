export type ConstellationId = 'GPS' | 'GLONASS' | 'GALILEO' | 'BEIDOU' | 'QZSS' | 'IRNSS' | 'SBAS' | 'UNKNOWN';

export type Satellite = {
  constellation: ConstellationId;
  svid: number;
  /** Carrier-to-noise density in dB-Hz; 0 when not tracked. */
  cn0: number;
  elevation: number;
  azimuth: number;
  usedInFix: boolean;
  hasAlmanac: boolean;
  hasEphemeris: boolean;
  carrierHz: number | null;
};

export type Fix = {
  latitude: number;
  longitude: number;
  accuracy: number;
  altitude: number | null;
  speed: number | null;
  bearing: number | null;
  time: number;
};

export type GnssEvent = {
  satellites?: Satellite[];
  fix?: Fix | null;
  ttffMs?: number | null;
  gpsEnabled?: boolean;
  error?: string;
};

export type Tower = {
  tech: 'LTE' | 'NR' | 'WCDMA' | 'GSM' | 'CDMA' | 'TD-SCDMA';
  /** True for the serving cell the phone is connected to. */
  registered: boolean;
  mcc: string | null;
  mnc: string | null;
  /** TAC (LTE/NR) or LAC (GSM/WCDMA). */
  area: number | null;
  cellId: number | null;
  /** PCI, PSC or BSIC depending on the radio. */
  pci: number | null;
  /** EARFCN, NR-ARFCN, UARFCN or ARFCN. */
  channel: number | null;
  bands: number[];
  /** Main signal strength: RSRP for LTE/NR, RSSI/RSCP otherwise. */
  dbm: number | null;
  /** 0 (none) to 4 (great), as Android rates it. */
  level: number;
  /** LTE/GSM: steps; NR: microseconds. */
  timingAdvance: number | null;
  details: Record<string, number>;
};

export type CellEvent = {
  operator?: string | null;
  towers?: Tower[];
  time?: number;
  error?: string;
};

export type HeadingEvent = {
  /** Degrees clockwise from magnetic north that the phone is pointing. */
  magnetic?: number;
  /** Android sensor accuracy: 0 unreliable, 1 low, 2 medium, 3 high, -1 not reported. */
  accuracy?: number;
  error?: string;
};
