import { Pressable, StyleSheet, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

export const colors = {
  bg: '#F6F4EF',
  card: '#FFFFFF',
  text: '#1C1B1A',
  muted: '#6B6760',
  border: '#E4E0D8',
  primary: '#1F4E8C',
  primaryText: '#FFFFFF',
  bad: '#C0392B',
  ok: '#D68910',
  good: '#1E8449',
  info: '#2471A3',
};

/** Green for strong, amber for usable, red for weak (input 0..1). */
export function signalColor(f: number): string {
  return f >= 0.66 ? colors.good : f >= 0.33 ? colors.ok : colors.bad;
}

export function Button({
  label,
  onPress,
  color = colors.primary,
  variant = 'solid',
  disabled,
  style,
}: {
  label: string;
  onPress: () => void;
  color?: string;
  variant?: 'solid' | 'outline';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const solid = variant === 'solid';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.btn,
        solid ? { backgroundColor: color } : { borderColor: color, borderWidth: 1.5 },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.75 },
        style,
      ]}
    >
      <Text style={[styles.btnText, { color: solid ? colors.primaryText : color }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle | ViewStyle[] }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.row, style]}>{children}</View>;
}

export function Banner({ tone, title, body, children }: { tone: 'good' | 'warn'; title: string; body: string; children?: ReactNode }) {
  const c = tone === 'good' ? { bg: '#E8F6EC', border: '#9FD5B0', fg: '#1B5E31' } : { bg: '#FFF4E0', border: '#F0C27A', fg: '#7A4B00' };
  return (
    <View style={[styles.banner, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={[styles.bannerTitle, { color: c.fg }]}>{title}</Text>
      <Text style={{ color: c.fg, lineHeight: 20 }}>{body}</Text>
      {children}
    </View>
  );
}

/** Label / value pair in a fixed-width font, for readings. */
export function Reading({ label, value, style }: { label: string; value: string; style?: TextStyle }) {
  return (
    <View style={styles.reading}>
      <Text style={styles.readingLabel}>{label}</Text>
      <Text style={[styles.readingValue, style]}>{value}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export const mono = { fontFamily: 'monospace' } as const;

const styles = StyleSheet.create({
  btn: {
    minHeight: 48,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: 16, fontWeight: '600' },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', gap: 10 },
  banner: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 },
  bannerTitle: { fontWeight: '700', fontSize: 16 },
  reading: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  readingLabel: { color: colors.muted, fontSize: 14 },
  readingValue: { color: colors.text, fontSize: 14, fontFamily: 'monospace' },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: colors.muted, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: 6 },
});
