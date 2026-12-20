import { StyleSheet, Text, View } from 'react-native';
import type { Satellite } from '../../modules/gnss-cell/types';
import { CONSTELLATIONS, satKey, skyXY } from '../lib/gnss';
import { colors } from './ui';

const DOT = 14;

/** Polar sky view: centre is straight overhead, rim is the horizon, north up. Filled dots are used in the fix. */
export function SkyPlot({ satellites, size }: { satellites: Satellite[]; size: number }) {
  const r = size / 2;
  const rings = [1, 2 / 3, 1 / 3];
  // One dot per satellite even if it's heard on two bands; prefer the one used in the fix.
  const unique = new Map<string, Satellite>();
  for (const s of satellites) {
    if (s.elevation <= 0 && s.azimuth <= 0) continue;
    const k = `${s.constellation}-${s.svid}`;
    const prev = unique.get(k);
    if (!prev || (s.usedInFix && !prev.usedInFix)) unique.set(k, s);
  }
  return (
    <View style={{ width: size, height: size, alignSelf: 'center' }}>
      {rings.map((f) => (
        <View
          key={f}
          style={[styles.ring, { width: size * f, height: size * f, borderRadius: (size * f) / 2, left: r - (r * f), top: r - (r * f) }]}
        />
      ))}
      <View style={[styles.axis, { left: r, top: 0, width: 1, height: size }]} />
      <View style={[styles.axis, { top: r, left: 0, height: 1, width: size }]} />
      <Text style={[styles.compass, { left: r - 4, top: -18 }]}>N</Text>
      <Text style={[styles.compass, { left: size + 4, top: r - 9 }]}>E</Text>
      {[...unique.values()].map((s) => {
        const { x, y } = skyXY(s.elevation, s.azimuth);
        const c = CONSTELLATIONS[s.constellation].color;
        return (
          <View
            key={satKey(s)}
            style={[
              styles.dot,
              { left: r + x * r - DOT / 2, top: r + y * r - DOT / 2, borderColor: c, backgroundColor: s.usedInFix ? c : colors.card },
            ]}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1, borderColor: colors.border },
  axis: { position: 'absolute', backgroundColor: colors.border },
  compass: { position: 'absolute', fontSize: 12, fontWeight: '700', color: colors.muted },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2 },
});
