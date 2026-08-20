import React from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useThemeMode } from "../context/ThemeContext";
import { getColors, radius, spacing } from "../lib/theme";

export function LoadingView({ label = "불러오는 중이에요..." }: { label?: string }) {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  return (
    <View style={styles.center}>
      <ActivityIndicator size="large" color={c.deepBlue} />
      <Text style={[styles.muted, { color: c.textMuted }]}>{label}</Text>
    </View>
  );
}

export function EmptyView({ title, description }: { title: string; description?: string }) {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  return (
    <View style={styles.center}>
      <Text style={[styles.title, { color: c.text }]}>{title}</Text>
      {description ? <Text style={[styles.muted, { color: c.textMuted }]}>{description}</Text> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  return (
    <View style={[styles.banner, { backgroundColor: c.danger + "18", borderColor: c.danger }]}>
      <Text style={{ color: c.danger }}>{message}</Text>
      {onRetry ? (
        <TouchableOpacity onPress={onRetry} style={styles.retryBtn} accessibilityRole="button">
          <Text style={{ color: c.deepBlue, fontWeight: "600" }}>다시 시도하기</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  return (
    <View style={[styles.banner, { backgroundColor: c.success + "18", borderColor: c.success }]}>
      <Text style={{ color: c.success }}>{message}</Text>
    </View>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  if (!message) return null;
  return <Text style={[styles.fieldError, { color: c.danger }]}>{message}</Text>;
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center", padding: spacing.lg, gap: spacing.xs },
  title: { fontSize: 16, fontWeight: "600" },
  muted: { fontSize: 13, textAlign: "center" },
  banner: {
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: spacing.sm,
    marginVertical: spacing.xs,
    gap: spacing.xs,
  },
  retryBtn: { minHeight: 44, justifyContent: "center", alignItems: "flex-start" },
  fieldError: { fontSize: 12, marginTop: 2, marginBottom: spacing.xs },
});
