import { StyleSheet, Text, View } from 'react-native';
import type { ReactNode } from 'react';
import { supported } from '../lib/sensors';
import { Button, colors } from './ui';

/** Shows a message instead of `children` when the phone can't, or isn't allowed to, read sensors. */
export function Gate({ permitted, onRequest, children }: { permitted: boolean | null; onRequest: () => void; children: ReactNode }) {
  if (!supported)
    return <Message text="Reading satellites and cell towers needs an Android phone. iPhones and browsers don't give apps this data." />;
  if (permitted === null) return null;
  if (!permitted)
    return (
      <Message text="Allow precise location so the app can read satellites and cell towers.">
        <Button label="Allow location" onPress={onRequest} />
      </Message>
    );
  return <>{children}</>;
}

function Message({ text, children }: { text: string; children?: ReactNode }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.text}>{text}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: 32, gap: 16, justifyContent: 'center' },
  text: { fontSize: 16, color: colors.text, textAlign: 'center', lineHeight: 22 },
});
