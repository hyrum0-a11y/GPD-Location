import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Satellite } from '../../modules/gnss-cell/types';
import { Gate } from '../components/Gate';
import { ProgressBar } from '../components/ProgressBar';
import { SkyPlot } from '../components/SkyPlot';
import { Card, colors, mono, Reading, SectionTitle, signalColor } from '../components/ui';
import { bandName, cn0Fraction, CONSTELLATIONS, countByConstellation, formatThousandsKm, satelliteDistanceKm, satKey, sortSatellites } from '../lib/gnss';
import { useGnss, usePermission } from '../lib/sensors';

export default function Satellites() {
  const [permitted, request] = usePermission();
  const gnss = useGnss(!!permitted);
  const { width } = useWindowDimensions();
  const sats = sortSatellites(gnss.satellites ?? []);
  const fix = gnss.fix;
  const nearest = sats
    .map((s) => ({ s, km: satelliteDistanceKm(s) }))
    .filter((x): x is { s: Satellite; km: number } => x.km != null)
    .sort((a, b) => a.km - b.km)[0];

  return (
    <Gate permitted={permitted} onRequest={request}>
      <FlatList
        data={sats}
        keyExtractor={satKey}
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View style={{ gap: 14 }}>
            <Card>
              <Text style={styles.cardTitle}>Position fix</Text>
              {fix ? (
                <>
                  <Reading label="Latitude" value={fix.latitude.toFixed(6)} />
                  <Reading label="Longitude" value={fix.longitude.toFixed(6)} />
                  <Reading label="Accuracy" value={`±${fix.accuracy.toFixed(1)} m`} />
                  {fix.altitude != null && <Reading label="Altitude" value={`${fix.altitude.toFixed(1)} m`} />}
                  {fix.speed != null && <Reading label="Speed" value={`${fix.speed.toFixed(1)} m/s`} />}
                </>
              ) : (
                <Text style={styles.muted}>{gnss.gpsEnabled === false ? 'Location is turned off.' : 'No fix yet. Go outside or near a window.'}</Text>
              )}
              {gnss.ttffMs != null && <Reading label="Time to first fix" value={`${(gnss.ttffMs / 1000).toFixed(1)} s`} />}
            </Card>

            <Card style={{ gap: 14 }}>
              <SkyPlot satellites={sats} size={Math.min(width - 96, 320)} />
              <View style={styles.legend}>
                {countByConstellation(sats).map((c) => (
                  <View key={c.id} style={styles.legendItem}>
                    <View style={[styles.swatch, { backgroundColor: CONSTELLATIONS[c.id].color }]} />
                    <Text style={styles.legendText}>
                      {CONSTELLATIONS[c.id].short} {c.used}/{c.seen}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={styles.muted}>Filled = used in fix. Count = used / seen.</Text>
              {nearest && (
                <Text style={styles.muted}>
                  Nearest: {CONSTELLATIONS[nearest.s.constellation].short} {nearest.s.svid} at ≈{Math.round(nearest.km).toLocaleString()} km. Distances are estimated from orbit height and elevation (k = 1,000 km).
                </Text>
              )}
            </Card>

            <SectionTitle>{sats.length} signals</SectionTitle>
            <View style={styles.header}>
              <Text style={[styles.h, { width: 56 }]}>System</Text>
              <Text style={[styles.h, { width: 34 }]}>ID</Text>
              <Text style={[styles.h, { width: 42 }]}>Band</Text>
              <Text style={[styles.h, { flex: 1 }]}>C/N0 dB-Hz</Text>
              <Text style={[styles.h, styles.num]}>Elev</Text>
              <Text style={[styles.h, styles.num]}>Az</Text>
              <Text style={[styles.h, styles.dist]}>km</Text>
            </View>
          </View>
        }
        renderItem={({ item }) => <SatRow s={item} />}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
        ListEmptyComponent={<Text style={[styles.muted, { padding: 12 }]}>Waiting for satellites…</Text>}
      />
    </Gate>
  );
}

function SatRow({ s }: { s: Satellite }) {
  const c = CONSTELLATIONS[s.constellation];
  const f = cn0Fraction(s.cn0);
  const dist = satelliteDistanceKm(s);
  return (
    <View style={styles.row}>
      <View style={[styles.sys, { width: 56 }]}>
        <View style={[styles.swatch, { backgroundColor: s.usedInFix ? c.color : colors.card, borderColor: c.color }]} />
        <Text style={[styles.cell, s.usedInFix && { fontWeight: '700' }]}>{c.short}</Text>
      </View>
      <Text style={[styles.cell, mono, { width: 34 }]}>{s.svid}</Text>
      <Text style={[styles.cell, mono, { width: 42 }]}>{bandName(s.constellation, s.carrierHz)}</Text>
      <View style={styles.signal}>
        <View style={{ flex: 1 }}>
          <ProgressBar value={f} color={signalColor(f)} height={8} />
        </View>
        <Text style={[styles.cell, mono, { width: 24, textAlign: 'right' }]}>{s.cn0.toFixed(0)}</Text>
      </View>
      <Text style={[styles.cell, mono, styles.num]}>{s.elevation.toFixed(0)}°</Text>
      <Text style={[styles.cell, mono, styles.num]}>{s.azimuth.toFixed(0)}°</Text>
      <Text style={[styles.cell, mono, styles.dist]}>{dist != null ? formatThousandsKm(dist) : '—'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, paddingBottom: 36 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text, marginBottom: 6 },
  muted: { color: colors.muted, fontSize: 13 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'center' },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendText: { fontSize: 13, color: colors.text },
  swatch: { width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: 'transparent' },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 },
  h: { fontSize: 11, fontWeight: '700', color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 4 },
  sys: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  cell: { fontSize: 13, color: colors.text },
  num: { width: 34, textAlign: 'right' },
  dist: { width: 42, textAlign: 'right' },
  signal: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  sep: { height: 1, backgroundColor: colors.border },
});
