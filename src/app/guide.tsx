import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, colors } from '../components/ui';
import { GLOSSARY, type Range, type Topic } from '../data/glossary';

const RANGE_COLOR: Record<Range['label'], string> = {
  Excellent: colors.good,
  Good: colors.info,
  Fair: colors.ok,
  Poor: colors.bad,
};

export default function Guide() {
  const params = useLocalSearchParams<{ topic?: string }>();
  const [topic, setTopic] = useState<Topic>(params.topic === 'towers' ? 'towers' : 'satellites');
  const g = GLOSSARY[topic];

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <View style={styles.tabs}>
        {(Object.keys(GLOSSARY) as Topic[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTopic(t)}
            accessibilityRole="tab"
            accessibilityState={{ selected: t === topic }}
            style={[styles.tab, t === topic && styles.tabOn]}
          >
            <Text style={[styles.tabText, t === topic && styles.tabTextOn]}>{GLOSSARY[t].title}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.intro}>{g.intro}</Text>
      {g.terms.map((t) => (
        <Card key={t.term} style={{ gap: 6 }}>
          <Text style={styles.term}>{t.term}</Text>
          {t.aka && <Text style={styles.aka}>Also: {t.aka}</Text>}
          <Text style={styles.body}>{t.what}</Text>
          {t.ranges && (
            <View style={styles.ranges}>
              {t.ranges.map((r) => (
                <View key={r.label} style={styles.range}>
                  <View style={[styles.pill, { backgroundColor: RANGE_COLOR[r.label] }]}>
                    <Text style={styles.pillText}>{r.label}</Text>
                  </View>
                  <Text style={styles.rangeText}>{r.text}</Text>
                </View>
              ))}
            </View>
          )}
          {t.read && <Text style={styles.read}>{t.read}</Text>}
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: 16, gap: 12, paddingBottom: 36 },
  tabs: { flexDirection: 'row', backgroundColor: colors.border, borderRadius: 12, padding: 4, gap: 4 },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 9, alignItems: 'center' },
  tabOn: { backgroundColor: colors.card },
  tabText: { fontSize: 15, fontWeight: '600', color: colors.muted },
  tabTextOn: { color: colors.primary },
  intro: { fontSize: 14, color: colors.muted, lineHeight: 20 },
  term: { fontSize: 17, fontWeight: '700', color: colors.text },
  aka: { fontSize: 12, color: colors.muted, marginTop: -4 },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  read: { fontSize: 14, color: colors.muted, lineHeight: 20, fontStyle: 'italic' },
  ranges: { gap: 6, marginVertical: 2 },
  range: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  pill: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, width: 78, alignItems: 'center' },
  pillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  rangeText: { flex: 1, fontSize: 14, color: colors.text },
});
