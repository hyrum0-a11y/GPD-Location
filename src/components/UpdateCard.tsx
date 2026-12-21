import { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, Text, View } from 'react-native';
import { BUILD_NUMBER, checkForUpdate, installUpdate, type UpdateCheck } from '../lib/update';
import { Button, colors } from './ui';

/** Checks GitHub when the screen opens and whenever the app comes back to the front. */
export function useUpdateCheck() {
  const [check, setCheck] = useState<UpdateCheck | null>(null);
  const [checking, setChecking] = useState(false);
  const run = useCallback(async () => {
    setChecking(true);
    setCheck(await checkForUpdate());
    setChecking(false);
  }, []);
  useEffect(() => {
    run();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && run());
    return () => sub.remove();
  }, [run]);
  return { check, checking, run };
}

/** Always-visible card: which build you have, whether a newer one exists, and buttons to check or install. */
export function UpdateCard({ check, checking, onCheck }: { check: UpdateCheck | null; checking: boolean; onCheck: () => void }) {
  const [progress, setProgress] = useState<number | null>(null);
  const available = check?.kind === 'available' ? check.update : null;
  const current = BUILD_NUMBER ? `Build ${BUILD_NUMBER}` : 'Preview build';

  let status: string;
  if (checking && !available) status = 'Checking for updates…';
  else if (available) status = `Build ${available.build} is available.`;
  else if (check?.kind === 'current') status = 'Up to date.';
  else if (check?.kind === 'error') status = "Couldn't reach GitHub. Check your connection.";
  else status = '';

  return (
    <View style={[styles.card, available && styles.available]}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title}>{available ? '⬆ Update available' : 'App updates'}</Text>
        <Text style={styles.sub}>
          {current} · {status}
        </Text>
        {available && progress === null && (
          <Text style={styles.sub}>The first time, Android asks you to allow GPD Location to install apps.</Text>
        )}
      </View>
      {available ? (
        <Button
          label={progress === null ? 'Install' : `${Math.round(progress * 100)}%`}
          color={colors.good}
          disabled={progress !== null}
          onPress={async () => {
            setProgress(0);
            await installUpdate(available, setProgress);
            setProgress(null);
          }}
          style={styles.btn}
        />
      ) : (
        <Button label={checking ? '…' : 'Check'} variant="outline" disabled={checking} onPress={onCheck} style={styles.btn} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  available: { backgroundColor: '#E8F6EC', borderColor: '#9FD5B0' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 12, color: colors.muted },
  btn: { minWidth: 92 },
});
