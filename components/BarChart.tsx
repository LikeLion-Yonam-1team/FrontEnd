import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLocale } from '../context/LocaleContext';
import { radii, spacing } from '../lib/theme';

export type BarChartProps = {
  data: { label: string; value: number }[];
  barColor?: string;
  valueFormatter?: (value: number) => string;
  emptyMessage?: string;
};

// Small hand-built horizontal bar chart - no charting library. Bars are Views whose width
// is a percentage of the max value in the dataset.
export function BarChart({ data, barColor, valueFormatter, emptyMessage }: BarChartProps) {
  const { colors } = useAppTheme();
  const { t } = useLocale();
  const color = barColor ?? colors.mint;

  if (data.length === 0) {
    return <Text style={{ color: colors.textMuted, fontSize: 13 }}>{emptyMessage ?? t('analytics.chartEmpty')}</Text>;
  }

  const max = Math.max(...data.map((d) => d.value), 1);

  return (
    <View style={styles.container}>
      {data.map((d, idx) => {
        const pct = Math.max((d.value / max) * 100, d.value > 0 ? 3 : 0);
        return (
          <View key={`${d.label}-${idx}`} style={styles.row}>
            <Text style={[styles.label, { color: colors.text }]} numberOfLines={1}>{d.label}</Text>
            <View style={[styles.track, { backgroundColor: colors.surfaceAlt, borderRadius: radii.sm }]}>
              <View style={[styles.bar, { width: `${pct}%`, backgroundColor: color, borderRadius: radii.sm }]} />
            </View>
            <Text style={[styles.value, { color: colors.textMuted }]}>{valueFormatter ? valueFormatter(d.value) : d.value}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  label: { width: 90, fontSize: 12, fontWeight: '600' },
  track: { flex: 1, height: 14, overflow: 'hidden' },
  bar: { height: '100%' },
  value: { width: 44, fontSize: 12, fontWeight: '700', textAlign: 'right' },
});
