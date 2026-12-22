import { useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { dbmRange, HISTORY_MS, stats, type Sample } from '../lib/history';
import { colors } from './ui';

const H = 84;
const PAD_L = 34; // room for dBm labels
const PAD_R = 44; // room for the latest-value label
const PAD_T = 6;
const PAD_B = 16; // room for time labels
const GAP_MS = 15000; // a longer gap than this breaks the line (e.g. the screen was closed)

function ago(ms: number): string {
  const s = Math.round(ms / 1000);
  return s < 60 ? `${s} s ago` : `${Math.round(s / 60)} min ago`;
}

/** One cell's signal strength over the last 10 minutes. Touch and drag to read any point. */
export function SignalChart({ samples, now }: { samples: Sample[]; now: number }) {
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<Sample | null>(null);
  const st = stats(samples);
  if (!st) return null;

  const { lo, hi } = dbmRange(samples);
  const span = Math.min(HISTORY_MS, Math.max(60000, now - samples[0].t));
  const start = now - span;
  const plotW = Math.max(1, width - PAD_L - PAD_R);
  const plotH = H - PAD_T - PAD_B;
  const x = (t: number) => PAD_L + ((t - start) / span) * plotW;
  const y = (dbm: number) => PAD_T + ((hi - dbm) / (hi - lo)) * plotH;

  let d = '';
  samples.forEach((s, i) => {
    const gap = i === 0 || s.t - samples[i - 1].t > GAP_MS;
    d += `${gap ? 'M' : 'L'}${x(s.t).toFixed(1)},${y(s.dbm).toFixed(1)}`;
  });
  const last = samples[samples.length - 1];
  const grid: number[] = [];
  for (let v = hi; v >= lo; v -= 10) grid.push(v);

  const pick = (e: GestureResponderEvent) => {
    const tx = start + ((e.nativeEvent.locationX - PAD_L) / plotW) * span;
    let best = samples[0];
    for (const s of samples) if (Math.abs(s.t - tx) < Math.abs(best.t - tx)) best = s;
    setHover(best);
  };

  return (
    <View style={{ gap: 2 }}>
      <View
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={pick}
        onResponderMove={pick}
        onResponderRelease={() => setHover(null)}
        onResponderTerminate={() => setHover(null)}
        style={{ height: H }}
        accessibilityLabel={`Signal history: now ${st.latest} dBm, lowest ${st.min}, highest ${st.max}`}
      >
        {width > 0 && (
          <Svg width={width} height={H}>
            {grid.map((v) => (
              <Line key={v} x1={PAD_L} x2={PAD_L + plotW} y1={y(v)} y2={y(v)} stroke={colors.border} strokeWidth={1} />
            ))}
            {grid.map((v) => (
              <SvgText key={`l${v}`} x={PAD_L - 4} y={y(v) + 3} fontSize={9} fill={colors.muted} textAnchor="end">
                {v}
              </SvgText>
            ))}
            <SvgText x={PAD_L} y={H - 3} fontSize={9} fill={colors.muted}>
              {ago(span)}
            </SvgText>
            <SvgText x={PAD_L + plotW} y={H - 3} fontSize={9} fill={colors.muted} textAnchor="end">
              now
            </SvgText>
            <Path d={d} stroke={colors.primary} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            <Circle cx={x(last.t)} cy={y(last.dbm)} r={4} fill={colors.primary} stroke={colors.card} strokeWidth={2} />
            <SvgText x={x(last.t) + 7} y={y(last.dbm) + 4} fontSize={11} fontWeight="700" fill={colors.text}>
              {last.dbm}
            </SvgText>
            {hover && (
              <>
                <Line x1={x(hover.t)} x2={x(hover.t)} y1={PAD_T} y2={PAD_T + plotH} stroke={colors.muted} strokeWidth={1} />
                <Circle cx={x(hover.t)} cy={y(hover.dbm)} r={5} fill={colors.primary} stroke={colors.card} strokeWidth={2} />
              </>
            )}
          </Svg>
        )}
      </View>
      <Text style={styles.caption}>
        {hover
          ? `${hover.dbm} dBm · ${ago(now - hover.t)}`
          : `Last ${ago(span).replace(' ago', '')}: low ${st.min}, avg ${st.avg}, high ${st.max} dBm`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  caption: { fontSize: 12, color: colors.muted, fontVariant: ['tabular-nums'] },
});
