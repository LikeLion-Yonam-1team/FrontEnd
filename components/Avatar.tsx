import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';

const PALETTE_KEYS = ['coral', 'deepBlue', 'mint'] as const;

function colorForSeed(seed: string): typeof PALETTE_KEYS[number] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return PALETTE_KEYS[hash % PALETTE_KEYS.length];
}

export function Avatar({ label, size = 36 }: { label: string; size?: number }) {
  const { colors } = useAppTheme();
  const initial = (label.trim()[0] ?? '?').toUpperCase();
  const key = colorForSeed(label || '?');
  const bg = colors[`${key}Soft` as keyof typeof colors] as string;
  const fg = colors[key] as string;
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}>
      <Text style={[styles.letter, { color: fg, fontSize: size * 0.42 }]}>{initial}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  letter: { fontWeight: '800' },
});
