import { StyleSheet, Text, View } from 'react-native';
import { formatMeters, niceRadius, radarXY } from '../lib/geo';
import { colors } from './ui';

export type RadarPoint = { key: string; distance: number; bearing: number; color: string; label: string; serving: boolean };

const DOT = 14;
const CARDINALS: [string, number][] = [
  ['N', 0],
  ['E', 90],
  ['S', 180],
  ['W', 270],
];

/**
 * You at the centre. With a `heading`, the map turns so the top is the way the phone points,
 * like a compass; without one, true north is up. Rings mark ¼, ½ and the full radius, which
 * grows to fit the farthest tower.
 */
export function TowerRadar({
  points,
  size,
  ringM,
  magneticNorth,
  heading,
}: {
  points: RadarPoint[];
  size: number;
  ringM?: number | null;
  /** Declination in degrees, east positive; draws a dotted magnetic-north line. */
  magneticNorth?: number | null;
  /** Which way the phone points, degrees from true north. Null keeps true north up. */
  heading?: number | null;
}) {
  const r = size / 2;
  const radius = niceRadius(Math.max(500, ...points.map((p) => p.distance), ringM ?? 0));
  const rings = [1, 0.5, 0.25];
  const rot = heading ?? 0;
  /** Screen position for something at a true bearing and distance. */
  const at = (distance: number, bearing: number) => {
    const { x, y } = radarXY(distance, bearing - rot, radius);
    return { left: r + x * r, top: r + y * r };
  };
  /** Rim label position, nudged sideways along the rim by `nudge` px (positive = clockwise). */
  const rimLabel = (bearing: number, nudge: number, w: number) => {
    const p = at(radius * 0.88, bearing);
    const a = ((bearing - rot) * Math.PI) / 180;
    return { left: p.left + Math.cos(a) * nudge - w / 2, top: p.top + Math.sin(a) * nudge - 8 };
  };
  // When N and MN sit close together, push their labels apart on either side of the lines.
  const close = magneticNorth != null && Math.abs(magneticNorth) < 15;
  const side = magneticNorth != null && magneticNorth < 0 ? 1 : -1;
  const line = (bearing: number, style: object, keyPrefix: string) =>
    Array.from({ length: 14 }, (_, i) => {
      const p = at(((i + 1) / 14) * radius * 0.78, bearing);
      return <View key={`${keyPrefix}${i}`} style={[style, { left: p.left - 2, top: p.top - 2 }]} />;
    });

  return (
    <View style={{ width: size, alignSelf: 'center', gap: 4 }}>
      {heading != null && (
        <Text style={styles.facing}>
          ▲ Facing {Math.round(heading)}°
        </Text>
      )}
      <View style={{ width: size, height: size }}>
        {rings.map((f) => (
          <View key={f} style={[styles.ring, { width: size * f, height: size * f, borderRadius: (size * f) / 2, left: r - r * f, top: r - r * f }]} />
        ))}
        {ringM != null && (
          <View
            style={[
              styles.ta,
              { width: (2 * r * ringM) / radius, height: (2 * r * ringM) / radius, borderRadius: (r * ringM) / radius, left: r - (r * ringM) / radius, top: r - (r * ringM) / radius },
            ]}
          />
        )}
        {heading != null && <View style={[styles.ahead, { left: r - 0.5, top: 0, height: r }]} />}
        {line(0, styles.northDot, 'tn')}
        {CARDINALS.map(([name, b]) => (
          <Text key={name} style={[name === 'N' ? styles.north : styles.cardinal, rimLabel(b, name === 'N' && close ? side * 10 : 0, 12)]}>
            {name}
          </Text>
        ))}
        {magneticNorth != null && line(magneticNorth, styles.mnDot, 'mn')}
        {magneticNorth != null && (
          <Text style={[styles.mnLabel, rimLabel(magneticNorth, close ? -side * 14 : 0, 22)]}>MN</Text>
        )}
        <View style={[styles.me, { left: r - 6, top: r - 6 }]} />
        {points.map((pt) => {
          const p = at(pt.distance, pt.bearing);
          return (
            <View key={pt.key} style={[styles.pt, { left: p.left - DOT / 2, top: p.top - DOT / 2 }]}>
              <View style={[styles.dot, { backgroundColor: pt.color }, pt.serving && styles.serving]} />
              <Text style={styles.ptLabel}>{pt.label}</Text>
            </View>
          );
        })}
      </View>
      <Text style={styles.rings}>
        Rings: {rings
          .slice()
          .reverse()
          .map((f) => formatMeters(radius * f))
          .join(' · ')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1, borderColor: colors.border },
  ta: { position: 'absolute', borderWidth: 1.5, borderColor: colors.primary, borderStyle: 'dashed', opacity: 0.6 },
  ahead: { position: 'absolute', width: 1, backgroundColor: colors.primary, opacity: 0.35 },
  facing: { alignSelf: 'center', fontSize: 13, fontWeight: '700', color: colors.primary },
  north: { position: 'absolute', width: 12, textAlign: 'center', fontSize: 14, fontWeight: '800', color: colors.text },
  cardinal: { position: 'absolute', width: 12, textAlign: 'center', fontSize: 12, fontWeight: '700', color: colors.muted },
  northDot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.muted, opacity: 0.6 },
  rings: { alignSelf: 'center', fontSize: 12, color: colors.muted },
  mnDot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.bad },
  mnLabel: { position: 'absolute', width: 22, textAlign: 'center', fontSize: 11, fontWeight: '800', color: colors.bad },
  me: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary, borderWidth: 2, borderColor: '#FFFFFF' },
  pt: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2, borderColor: '#FFFFFF' },
  serving: { borderColor: colors.text },
  ptLabel: { fontSize: 10, fontWeight: '700', color: colors.text, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 2 },
});
