/** Parse "build-12" → 12. */
export function buildFromTag(tag: string): number {
  const m = /build-(\d+)/.exec(tag);
  return m ? Number(m[1]) : 0;
}

/**
 * Should a phone running `current` offer `latest`? Builds from GitHub carry their run number;
 * preview and development builds carry 0, so any published release counts as newer for them.
 */
export function isNewer(latest: number, current: number): boolean {
  return latest > 0 && latest > current;
}
