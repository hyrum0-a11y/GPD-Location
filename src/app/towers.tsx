import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { Tower } from '../../modules/gnss-cell/types';
import { Gate } from '../components/Gate';
import { ProgressBar } from '../components/ProgressBar';
import { Card, colors, mono, Reading, signalColor } from '../components/ui';
import { detailRows, distanceFromTA, formatDistance, levelFraction, lteParts, sortTowers, TECH_NAMES, towerKey } from '../lib/cells';
import { useCells, usePermission } from '../lib/sensors';

export default function Towers() {
  const [permitted, request] = usePermission();
  const cells = useCells(!!permitted);
  const towers = sortTowers(cells.towers ?? []);
  const time = cells.time ? new Date(cells.time).toLocaleTimeString() : '—';

  return (
    <Gate permitted={permitted} onRequest={request}>
      <FlatList
        data={towers}
        keyExtractor={towerKey}
        contentContainerStyle={styles.wrap}
        ListHeaderComponent={
          <View style={{ gap: 2 }}>
            <Text style={styles.operator}>{cells.operator ?? 'No carrier'}</Text>
            <Text style={styles.muted}>Serving cell first, then by signal · updated {time}</Text>
            {cells.error && (
              <Text style={{ color: colors.bad }}>{cells.error === 'permission' ? 'Location permission is missing.' : cells.error}</Text>
            )}
          </View>
        }
        renderItem={({ item }) => <TowerCard t={item} />}
        ListEmptyComponent={
          cells.time ? <Text style={styles.muted}>No cells reported. Check the SIM and that airplane mode is off.</Text> : undefined
        }
      />
    </Gate>
  );
}

function TowerCard({ t }: { t: Tower }) {
  const f = levelFraction(t.level);
  const dist = distanceFromTA(t);
  const parts = t.tech === 'LTE' ? lteParts(t.cellId) : null;
  return (
    <Card style={[{ gap: 4 }, t.registered ? { borderColor: colors.primary, borderWidth: 2 } : {}]}>
      <View style={styles.top}>
        <Text style={styles.tech}>{TECH_NAMES[t.tech]}</Text>
        <Text style={[styles.badge, t.registered ? styles.serving : styles.neighbour]}>{t.registered ? 'Serving' : 'Neighbour'}</Text>
      </View>
      <View style={styles.signal}>
        <View style={{ flex: 1 }}>
          <ProgressBar value={f} color={signalColor(f)} height={8} />
        </View>
        <Text style={[styles.dbm, mono]}>{t.dbm != null ? `${t.dbm} dBm` : '—'}</Text>
      </View>
      {(t.mcc || t.mnc) && <Reading label="MCC-MNC" value={`${t.mcc ?? '?'}-${t.mnc ?? '?'}`} />}
      {t.area != null && <Reading label={t.tech === 'LTE' || t.tech === 'NR' ? 'TAC' : 'LAC'} value={`${t.area}`} />}
      {t.cellId != null && <Reading label="Cell ID" value={`${t.cellId}`} />}
      {parts && <Reading label="eNB / sector" value={`${parts.enb} / ${parts.sector}`} />}
      {t.pci != null && <Reading label="PCI / PSC" value={`${t.pci}`} />}
      {t.channel != null && <Reading label="Channel" value={`${t.channel}`} />}
      {t.bands.length > 0 && <Reading label="Band" value={t.bands.join(', ')} />}
      {dist != null && <Reading label="Est. distance" value={formatDistance(dist)} />}
      {detailRows(t).map(([k, v]) => (
        <Reading key={k} label={k} value={v} />
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 36 },
  operator: { fontSize: 20, fontWeight: '800', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tech: { fontSize: 17, fontWeight: '700', color: colors.text },
  badge: { fontSize: 12, fontWeight: '700', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: 'hidden' },
  serving: { backgroundColor: colors.primary, color: colors.primaryText },
  neighbour: { backgroundColor: colors.border, color: colors.muted },
  signal: { flexDirection: 'row', alignItems: 'center', gap: 8, marginVertical: 4 },
  dbm: { fontSize: 14, color: colors.text, width: 72, textAlign: 'right' },
});
