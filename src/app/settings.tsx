import { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { Button, Card, colors, Row } from '../components/ui';
import { clearTowerCache, setApiKey, useApiKey } from '../lib/towerLookup';

export default function Settings() {
  const { key, cached } = useApiKey();
  const [draft, setDraft] = useState(key ?? '');
  const [saved, setSaved] = useState(false);
  useEffect(() => setDraft(key ?? ''), [key]);

  return (
    <ScrollView contentContainerStyle={styles.wrap} keyboardShouldPersistTaps="handled">
      <Card style={{ gap: 10 }}>
        <Text style={styles.title}>Tower locations (OpenCelliD)</Text>
        <Text style={styles.body}>
          Your phone knows each cell's ID but not where the tower is. The app looks the ID up in OpenCelliD, a free crowd-sourced database of
          cell locations. It needs a free access token:
        </Text>
        <Text style={styles.step}>1. Sign up at opencellid.org (free).</Text>
        <Text style={styles.step}>2. Copy your access token from your account page.</Text>
        <Text style={styles.step}>3. Paste it below and tap Save.</Text>
        <Button label="Open opencellid.org" variant="outline" onPress={() => Linking.openURL('https://opencellid.org/')} />
        <TextInput
          value={draft}
          onChangeText={(t) => {
            setDraft(t);
            setSaved(false);
          }}
          placeholder="pk.0123456789abcdef…"
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.input}
        />
        <Row>
          <Button
            label={saved ? 'Saved ✓' : 'Save'}
            onPress={async () => {
              await setApiKey(draft);
              setSaved(true);
            }}
            style={{ flex: 1 }}
          />
          {key && (
            <Button
              label="Remove"
              variant="outline"
              color={colors.bad}
              onPress={async () => {
                await setApiKey('');
                setDraft('');
              }}
              style={{ flex: 1 }}
            />
          )}
        </Row>
        <Text style={styles.muted}>
          Only the cell's ID and your token are sent, not your position. Each cell is looked up once and remembered on this phone. {cached} cell
          {cached === 1 ? '' : 's'} saved.
        </Text>
        {cached > 0 && <Button label="Forget saved tower locations" variant="outline" onPress={() => clearTowerCache()} />}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 36 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  step: { fontSize: 15, color: colors.text },
  muted: { fontSize: 13, color: colors.muted, lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: 'monospace',
    color: colors.text,
    backgroundColor: colors.bg,
  },
});
