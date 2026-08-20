import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiRequestError } from '../../../lib/api';
import { useAppTheme } from '../../../context/ThemeContext';
import { ErrorView, LoadingView } from '../../../components/StateViews';
import { radii, spacing, typography } from '../../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../lib/responsive';
import { countryFlag, countryName } from '../../../lib/countries';
import { useLocale } from '../../../context/LocaleContext';
import { CULTURE_DESCRIPTIONS_EN } from '../../../lib/cultureDescriptionsEn';

export default function CultureDetailScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const { colors } = useAppTheme();
  const { isTabletUp } = useBreakpoint();
  const { t, locale } = useLocale();
  const [country, setCountry] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);

  function scoreLabel(value: number): string {
    if (value >= 0.7) return t('culture.detail.levelHigh');
    if (value >= 0.4) return t('culture.detail.levelMedium');
    return t('culture.detail.levelLow');
  }

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getCultureNorms();
      const found = result.countries.find((c) => c.countryCode === code);
      if (!found) {
        setError(t('culture.detail.notFound'));
        return;
      }
      setCountry(found);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('culture.detail.loadFailed'));
    }
  }, [code, t]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (error) return <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.background }}><ErrorView message={error} onRetry={load} /></View>;
  if (!country) return <><Stack.Screen options={{ title: t('culture.detail.title') }} /><LoadingView /></>;

  const displayName = countryName(country.countryCode, locale);
  const description = locale === 'en' ? (CULTURE_DESCRIPTIONS_EN[country.countryCode] ?? country.description) : country.description;

  const rows: { label: string; value: string }[] = [
    { label: t('culture.detail.workHours'), value: t('culture.detail.hourRange', { start: country.workStartHour, end: country.workEndHour }) },
    { label: t('culture.detail.lunchHours'), value: t('culture.detail.hourRange', { start: country.lunchStartHour, end: country.lunchEndHour }) },
    { label: t('culture.detail.nightMeetingAversion'), value: scoreLabel(country.nightMeetingAversion) },
    { label: t('culture.detail.directnessNorm'), value: scoreLabel(country.directnessNorm) },
    { label: t('culture.detail.politenessExpectation'), value: scoreLabel(country.politenessExpectation) },
  ];

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.screenContainer}>
      <Stack.Screen options={{ title: displayName }} />
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <Text style={styles.flag}>{countryFlag(country.countryCode)}</Text>
        <Text style={[typography.h1, { color: colors.text }]}>{displayName}</Text>

        {description ? (
          <Text style={[typography.body, { color: colors.textMuted }]}>{description}</Text>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg }]}>
          {rows.map((r) => (
            <View key={r.label} style={styles.row}>
              <Text style={{ color: colors.textMuted, fontSize: 14 }}>{r.label}</Text>
              <View style={[styles.badge, { backgroundColor: colors.mintSoft }]}>
                <Text style={{ color: colors.mint, fontWeight: '700', fontSize: 13 }}>{r.value}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={[styles.disclaimer, { color: colors.textMuted }]}>
          {t('culture.detail.disclaimer')}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: { alignItems: 'center' },
  inner: { width: '100%', padding: spacing.lg, gap: spacing.sm },
  innerWide: { maxWidth: CONTENT_MAX_WIDTH },
  flag: { fontSize: 48 },
  card: { padding: spacing.lg, gap: spacing.sm, marginTop: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  badge: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: spacing.sm },
  disclaimer: { fontSize: 12, marginTop: spacing.md, lineHeight: 18 },
});
