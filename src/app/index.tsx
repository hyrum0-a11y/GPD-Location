import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Gate } from '../components/Gate';
import { Banner, Button, colors } from '../components/ui';
import { formatDistance, distanceFromTA, sortTowers, TECH_NAMES } from '../lib/cells';
import { useCells, useGnss, usePermission } from '../lib/sensors';
import { BUILD_NUMBER, checkForUpdate, installUpdate, type Update } from '../lib/update';

export default function Home() {
  const insets = useSafeAreaInsets();
  const [permitted, request] = usePermission();
  const gnss = useGnss(!!permitted);
  const cells = useCells(!!permitted);
  const [update, setUpdate] = useState<Update | null>(null);
  const [progress, setProgress] = useState<number | null>(null);

  useEffect(() => {
    checkForUpdate().then(setUpdate);
  }, []);

  const sats = gnss.satellites ?? [];
  const used = sats.filter((s) => s.usedInFix).length;
  const fix = gnss.fix;
  const serving = sortTowers(cells.towers ?? [])[0];
  const dist = serving ? distanceFromTA(serving) : null;

  return (
    <ScrollView contentContainerStyle={[styles.wrap, { paddingTop: insets.top + 12, flexGrow: 1 }]}>
      {update && (
        <Banner
          tone="good"
          title={`Update available · build ${update.build}`}
          body="Downloads inside the app, then Android asks to install. The first time, allow GPD Location to install apps."
        >
          <Button
            label={progress === null ? '⬇ Download & install' : `Downloading… ${Math.round(progress * 100)}%`}
            color={colors.good}
            disabled={progress !== null}
            onPress={async () => {
              setProgress(0);
              await installUpdate(update, setProgress);
              setProgress(null);
            }}
          />
        </Banner>
      )}

      <View style={styles.hero}>
        <Text style={styles.heroKicker}>GPD LOCATION</Text>
        <Text style={styles.heroTitle}>{fix ? `${fix.latitude.toFixed(5)}, ${fix.longitude.toFixed(5)}` : 'Searching…'}</Text>
        <Text style={styles.heroMeta}>
          {fix ? `±${fix.accuracy.toFixed(0)} m · ${used} of ${sats.length} satellites in fix` : `${sats.length} satellites visible`}
        </Text>
      </View>

      <Gate permitted={permitted} onRequest={request}>
        <View style={styles.grid}>
          <Tile
            icon="🛰️"
            title="Satellites"
            value={`${used} / ${sats.length}`}
            sub="used in fix / visible"
            onPress={() => router.push('/satellites')}
          />
          <Tile
            icon="📡"
            title="Cell towers"
            value={`${cells.towers?.length ?? 0}`}
            sub={serving ? `${TECH_NAMES[serving.tech]} · ${serving.dbm ?? '—'} dBm${dist != null ? ` · ${formatDistance(dist)}` : ''}` : 'heard by the modem'}
            onPress={() => router.push('/towers')}
          />
        </View>
        <Pressable onPress={() => router.push('/guide')} style={({ pressed }) => [styles.guide, pressed && styles.pressed]}>
          <Text style={styles.guideIcon}>📖</Text>
          <View style={{ flex: 1 }}>
            <Text style={styles.tileTitle}>How to read it</Text>
            <Text style={styles.tileSub}>What every number means, and what counts as a good signal</Text>
          </View>
        </Pressable>
        {gnss.gpsEnabled === false && (
          <Banner tone="warn" title="Location is off" body="Turn on Location in Android's quick settings to read satellites." />
        )}
      </Gate>

      <Text style={styles.footer}>{BUILD_NUMBER ? `Build ${BUILD_NUMBER}` : 'Development build'}</Text>
    </ScrollView>
  );
}

function Tile({ icon, title, value, sub, onPress }: { icon: string; title: string; value: string; sub: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.tile, pressed && styles.pressed]}>
      <Text style={styles.tileIcon}>{icon}</Text>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileSub}>{sub}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 14, paddingBottom: 36 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  hero: { backgroundColor: colors.primary, borderRadius: 20, padding: 22, gap: 8 },
  heroKicker: { color: '#C9D6EA', fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  heroTitle: { color: '#FFFFFF', fontSize: 26, fontWeight: '800', fontVariant: ['tabular-nums'] },
  heroMeta: { color: '#C9D6EA', fontSize: 13 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 4,
  },
  tileIcon: { fontSize: 26 },
  tileTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  tileValue: { fontSize: 28, fontWeight: '800', color: colors.primary },
  tileSub: { fontSize: 12, color: colors.muted },
  guide: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  guideIcon: { fontSize: 26 },
  footer: { marginTop: 'auto', textAlign: 'center', color: colors.muted, fontSize: 12 },
});
