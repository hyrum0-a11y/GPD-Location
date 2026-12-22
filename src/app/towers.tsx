import { router } from 'expo-router';
import { FlatList, Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import type { Tower } from '../../modules/gnss-cell/types';
import { Gate } from '../components/Gate';
import { ProgressBar } from '../components/ProgressBar';
import { TowerRadar, type RadarPoint } from '../components/TowerRadar';
import { Card, colors, mono, Reading, signalColor } from '../components/ui';
import { detailRows, levelFraction, lteParts, measuredTimingDistance, sortTowers, TECH_NAMES, timingDistanceLabel, towerKey } from '../lib/cells';
import { bearingDeg, compassPoint, distanceM, formatDeclination, formatMeters, trueHeading, type LatLon } from '../lib/geo';
import { useCells, useDeclination, useGnss, useHeading, usePermission, useSignalHistory } from '../lib/sensors';
import { historyKey, type Sample } from '../lib/history';
import { SignalChart } from '../components/SignalChart';
import { useApiKey, useTowerPlaces, type TowerPlace } from '../lib/towerLookup';

type Where = { distance: number; bearing: number } | null;

export default function Towers() {
  const [permitted, request] = usePermission();
  const cells = useCells(!!permitted);
  const gnss = useGnss(!!permitted);
  const decl = useDeclination(gnss.fix);
  const compass = useHeading(!!permitted);
  const heading = compass.magnetic != null ? trueHeading(compass.magnetic, decl) : null;
  const { key } = useApiKey();
  const { width } = useWindowDimensions();
  const towers = sortTowers(cells.towers ?? []);
  const places = useTowerPlaces(towers);
  const history = useSignalHistory();
  const me: LatLon | null = gnss.fix ?? null;
  const time = cells.time ? new Date(cells.time).toLocaleTimeString() : '—';

  const where: Where[] = places.map((p) =>
    p.fix && me ? { distance: distanceM(me, { latitude: p.fix.lat, longitude: p.fix.lon }), bearing: bearingDeg(me, { latitude: p.fix.lat, longitude: p.fix.lon }) } : null
  );
  // One dot per physical spot: sectors of the same tower share a position.
  const seen = new Set<string>();
  const points: RadarPoint[] = [];
  towers.forEach((t, i) => {
    const w = where[i];
    const f = places[i].fix;
    if (!w || !f) return;
    const spot = `${f.lat.toFixed(4)},${f.lon.toFixed(4)}`;
    if (seen.has(spot)) return;
    seen.add(spot);
    points.push({ key: spot, distance: w.distance, bearing: w.bearing, color: signalColor(levelFraction(t.level)), label: `${i + 1}`, serving: t.registered });
  });
  const serving = towers.find((t) => t.registered);
  const taRing = serving ? measuredTimingDistance(serving) : null;

  return (
    <Gate permitted={permitted} onRequest={request}>
      <FlatList
        data={towers}
        keyExtractor={towerKey}
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <View style={{ gap: 2 }}>
              <Text style={styles.operator}>{cells.operator ?? 'No carrier'}</Text>
              <Text style={styles.muted}>Serving cell first, then by signal · updated {time}</Text>
              {cells.error && (
                <Text style={{ color: colors.bad }}>{cells.error === 'permission' ? 'Location permission is missing.' : cells.error}</Text>
              )}
            </View>
            <Card style={{ gap: 8 }}>
              <Text style={styles.cardTitle}>Towers around you</Text>
              <TowerRadar points={points} size={Math.min(width - 64, 340)} ringM={taRing} magneticNorth={decl} heading={heading} />
              {!me && <Text style={styles.status}>Waiting for your GPS position… towers are placed once you have a fix.</Text>}
              {me && key && !points.length && <Text style={styles.status}>No tower locations yet. They appear as the database answers.</Text>}
              {!key && (
                <Pressable onPress={() => router.push('/settings')} style={({ pressed }) => [styles.setup, pressed && { opacity: 0.75 }]}>
                  <Text style={styles.setupTitle}>📍 Put the towers on this map</Text>
                  <Text style={styles.setupBody}>Add a free OpenCelliD token in Settings to look up where each tower is.</Text>
                </Pressable>
              )}
              <Text style={styles.muted}>
                You are the blue dot.{' '}
                {heading != null
                  ? 'The map turns with your phone, so the top is the way it points. Hold it flat for the steadiest reading. The grey dotted line and N are true north'
                  : compass.error ? 'True north is up (no compass found on this phone)' : 'True north is up until the compass reads'}
                {decl != null ? `; the red dotted line (MN) is magnetic north, ${formatDeclination(decl)} of true north here` : ''}. Numbers match the
                cards below; the outlined dot is your serving cell.
                {taRing != null ? ' The dashed ring is the distance timing advance gives for the serving cell.' : ''} Tower positions are
                OpenCelliD estimates, often a few hundred metres off.
              </Text>
            </Card>
          </View>
        }
        renderItem={({ item, index }) => (
          <TowerCard t={item} n={index + 1} place={places[index]} where={where[index]} samples={history[historyKey(item)] ?? []} now={cells.time ?? Date.now()} />
        )}
        ListEmptyComponent={
          cells.time ? <Text style={styles.muted}>No cells reported. Check the SIM and that airplane mode is off.</Text> : undefined
        }
      />
    </Gate>
  );
}

function placeText(p: TowerPlace, w: Where): string {
  switch (p.state) {
    case 'found':
      return w ? `${formatMeters(w.distance)} ${compassPoint(w.bearing)} (${Math.round(w.bearing)}°)` : 'Found, waiting for your position';
    case 'pending':
      return 'Looking up…';
    case 'missing':
      return 'Not in OpenCelliD yet';
    case 'no-id':
      return 'Phone gave no full cell ID';
    case 'no-key':
      return 'Add a token in Settings';
    case 'error':
      return p.message ?? 'Lookup failed';
  }
}

function TowerCard({ t, n, place, where, samples, now }: { t: Tower; n: number; place: TowerPlace; where: Where; samples: Sample[]; now: number }) {
  const f = levelFraction(t.level);
  const timing = timingDistanceLabel(t);
  const parts = t.tech === 'LTE' ? lteParts(t.cellId) : null;
  const fix = place.fix;
  return (
    <Card style={[{ gap: 4 }, t.registered ? { borderColor: colors.primary, borderWidth: 2 } : {}]}>
      <View style={styles.top}>
        <Text style={styles.tech}>
          <Text style={styles.num}>{n} </Text>
          {TECH_NAMES[t.tech]}
        </Text>
        <Text style={[styles.badge, t.registered ? styles.serving : styles.neighbour]}>{t.registered ? 'Serving' : 'Neighbour'}</Text>
      </View>
      <View style={styles.signal}>
        <View style={{ flex: 1 }}>
          <ProgressBar value={f} color={signalColor(f)} height={8} />
        </View>
        <Text style={[styles.dbm, mono]}>{t.dbm != null ? `${t.dbm} dBm` : '—'}</Text>
      </View>
      {samples.length > 1 && <SignalChart samples={samples} now={now} />}
      {place.state !== 'no-id' && <Reading label="Tower location" value={placeText(place, where)} />}
      {fix?.rangeM != null && <Reading label="Location accuracy" value={`±${formatMeters(fix.rangeM)}`} />}
      {(t.mcc || t.mnc) && <Reading label="MCC-MNC" value={`${t.mcc ?? '?'}-${t.mnc ?? '?'}`} />}
      {t.area != null && <Reading label={t.tech === 'LTE' || t.tech === 'NR' ? 'TAC' : 'LAC'} value={`${t.area}`} />}
      {t.cellId != null && <Reading label="Cell ID" value={`${t.cellId}`} />}
      {parts && <Reading label="eNB / sector" value={`${parts.enb} / ${parts.sector}`} />}
      {t.pci != null && <Reading label="PCI / PSC" value={`${t.pci}`} />}
      {t.channel != null && <Reading label="Channel" value={`${t.channel}`} />}
      {t.bands.length > 0 && <Reading label="Band" value={t.bands.join(', ')} />}
      {timing != null && <Reading label="Timing distance" value={timing} />}
      {detailRows(t)
        .filter(([k]) => !k.startsWith('Tower'))
        .map(([k, v]) => (
          <Reading key={k} label={k} value={v} />
        ))}
      {fix && (
        <Pressable
          onPress={() => Linking.openURL(`geo:${fix.lat},${fix.lon}?q=${fix.lat},${fix.lon}(${encodeURIComponent(`Cell ${n}`)})`)}
          style={({ pressed }) => [styles.map, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.mapText}>🗺 Open in Maps</Text>
        </Pressable>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 36 },
  operator: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  status: { color: colors.text, fontSize: 14, textAlign: 'center' },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  setup: { backgroundColor: '#E8F0FA', borderColor: '#A9C3E6', borderWidth: 1, borderRadius: 14, padding: 14, gap: 4 },
  setupTitle: { fontSize: 16, fontWeight: '700', color: colors.primary },
  setupBody: { fontSize: 14, color: colors.text, lineHeight: 20 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tech: { fontSize: 17, fontWeight: '700', color: colors.text },
  num: { color: colors.muted },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  serving: { backgroundColor: colors.primary, color: colors.primaryText },
  neighbour: { backgroundColor: colors.border, color: colors.muted },
  signal: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  dbm: { fontSize: 14, color: colors.text, width: 72, textAlign: 'right' },
  map: { alignSelf: 'flex-start', marginTop: 6, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1.5, borderColor: colors.primary },
  mapText: { color: colors.primary, fontWeight: '600' },
});
