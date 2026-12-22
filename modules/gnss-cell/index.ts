import { NativeModule, requireOptionalNativeModule } from 'expo';
import type { CellEvent, GnssEvent, HeadingEvent } from './types';

export * from './types';

type Events = {
  onGnss: (e: GnssEvent) => void;
  onCells: (e: CellEvent) => void;
  onHeading: (e: HeadingEvent) => void;
};

declare class GnssCellModule extends NativeModule<Events> {
  isGpsEnabled(): boolean;
  setCellInterval(ms: number): void;
  /** Magnetic declination in degrees (east of true north is positive), from the World Magnetic Model. */
  declination(lat: number, lon: number, altitudeM: number): number;
}

/** Null on iOS / web, where the OS doesn't expose this data. */
export default requireOptionalNativeModule<GnssCellModule>('GnssCell');
