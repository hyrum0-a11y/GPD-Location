import { StyleSheet, Text, View } from 'react-native';
import { formatMeters, niceRadius, radarXY } from '../lib/geo';
import { colors } from './ui';

export type RadarPoint = { key: string; distance: number; bearing: number; color: string; label: string; serving: boolean };

const DOT = 14;

/** You at the centre, north up. Rings mark ¼, ½ and the full radius, which grows to fit the farthest tower. */
export function TowerRadar({
  points,
  size,
  ringM,
  magneticNorth,
}: {
  points: RadarPoint[];
  size: number;
  ringM?: number | null;
  /** Declination in degrees, east positive; draws a dotted magnetic-north line. */
  magneticNorth?: number | null;
}) {
  const r = size / 2;
  const radius = niceRadius(Math.max(500, ...points.map((p) => p.distance), ringM ?? 0));
  const rings = [1, 0.5, 0.25];
  return (
    <View style={{ width: size, height: size + 18, alignSelf: 'center' }}>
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
        <View style={[styles.axis, { left: r, top: 0, width: 1, height: size }]} />
        <View style={[styles.axis, { top: r, left: 0, height: 1, width: size }]} />
        <Text style={[styles.compass, { left: r + 4, top: 0 }]}>N</Text>
        {rings.map((f) => (
          <Text key={`l${f}`} style={[styles.ringLabel, { left: r + 3, top: r - r * f + (f === 1 ? 14 : 1) }]}>
            {formatMeters(radius * f)}
          </Text>
        ))}
        {magneticNorth != null &&
          Array.from({ length: 14 }, (_, i) => {
            const { x, y } = radarXY(((i + 1) / 14) * radius, magneticNorth, radius);
            return <View key={`mn${i}`} style={[styles.mnDot, { left: r + x * r - 2, top: r + y * r - 2 }]} />;
          })}
        {magneticNorth != null &&
          (() => {
            const { x, y } = radarXY(radius * 1.0, magneticNorth, radius);
            return <Text style={[styles.mnLabel, { left: r + x * r + (x >= 0 ? 4 : -26), top: r + y * r + 2 }]}>MN</Text>;
          })()}
        <View style={[styles.me, { left: r - 6, top: r - 6 }]} />
        {points.map((p) => {
          const { x, y } = radarXY(p.distance, p.bearing, radius);
          return (
            <View key={p.key} style={[styles.pt, { left: r + x * r - DOT / 2, top: r + y * r - DOT / 2 }]}>
              <View style={[styles.dot, { backgroundColor: p.color }, p.serving && styles.serving]} />
              <Text style={styles.ptLabel}>{p.label}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { position: 'absolute', borderWidth: 1, borderColor: colors.border },
  ta: { position: 'absolute', borderWidth: 1.5, borderColor: colors.primary, borderStyle: 'dashed', opacity: 0.6 },
  axis: { position: 'absolute', backgroundColor: colors.border },
  compass: { position: 'absolute', fontSize: 12, fontWeight: '700', color: colors.muted },
  ringLabel: { position: 'absolute', fontSize: 10, color: colors.muted },
  mnDot: { position: 'absolute', width: 4, height: 4, borderRadius: 2, backgroundColor: colors.bad },
  mnLabel: { position: 'absolute', fontSize: 11, fontWeight: '800', color: colors.bad },
  me: { position: 'absolute', width: 12, height: 12, borderRadius: 6, backgroundColor: colors.primary, borderWidth: 2, borderColor: '#FFFFFF' },
  pt: { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 2, borderColor: '#FFFFFF' },
  serving: { borderColor: colors.text },
  ptLabel: { fontSize: 10, fontWeight: '700', color: colors.text, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 2 },
});
