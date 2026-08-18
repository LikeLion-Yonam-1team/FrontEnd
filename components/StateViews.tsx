import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../context/ThemeContext';
import { useLocale } from '../context/LocaleContext';
import { radii, spacing } from '../lib/theme';

export function LoadingView({ label }: { label?: string }) {
  const { colors } = useAppTheme();
  const { t } = useLocale();
  return (
    <View style={[styles.center, { paddingVertical: spacing.xl }]}>
      <ActivityIndicator color={colors.coral} size="large" />
      <Text style={[styles.label, { color: colors.textMuted }]}>{label ?? t('stateViews.loadingDefault')}</Text>
    </View>
  );
}

export function EmptyView({ title, description }: { title: string; description?: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.center, { paddingVertical: spacing.xl }]}>
      <Text style={[styles.icon]}>🌱</Text>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {description ? <Text style={[styles.label, { color: colors.textMuted }]}>{description}</Text> : null}
    </View>
  );
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  const { colors } = useAppTheme();
  const { t } = useLocale();
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: colors.coralSoft, borderRadius: radii.md, borderColor: colors.coral },
      ]}
    >
      <Text style={[styles.bannerText, { color: colors.text }]}>😌 {message}</Text>
      {onRetry ? (
        <TouchableOpacity onPress={onRetry} style={styles.retryTap} accessibilityRole="button">
          <Text style={[styles.retry, { color: colors.deepBlue }]}>{t('common.retry')}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

// Inline, field-level validation message shown right under an input.
export function FieldError({ message }: { message?: string | null }) {
  const { colors } = useAppTheme();
  if (!message) return null;
  return <Text style={[styles.fieldError, { color: colors.red }]}>{message}</Text>;
}

export function SuccessBanner({ message }: { message: string }) {
  const { colors } = useAppTheme();
  return (
    <View style={[styles.banner, { backgroundColor: colors.mintSoft, borderRadius: radii.md, borderColor: colors.mint }]}>
      <Text style={[styles.bannerText, { color: colors.text }]}>🌿 {message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center', gap: spacing.xs },
  icon: { fontSize: 32, marginBottom: spacing.xs },
  title: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 14, textAlign: 'center', paddingHorizontal: spacing.lg },
  banner: { borderWidth: 1, padding: spacing.md, gap: spacing.xs, marginVertical: spacing.sm },
  bannerText: { fontSize: 14, lineHeight: 20 },
  retryTap: { minHeight: 44, justifyContent: 'center' },
  retry: { fontSize: 14, fontWeight: '700' },
  fieldError: { fontSize: 12, marginTop: 2 },
});
