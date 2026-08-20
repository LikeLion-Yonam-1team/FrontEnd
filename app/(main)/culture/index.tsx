import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api, ApiRequestError } from '../../../lib/api';
import { useAppTheme } from '../../../context/ThemeContext';
import { EmptyView, ErrorView, LoadingView } from '../../../components/StateViews';
import { radii, spacing, typography } from '../../../lib/theme';
import { GRID_MAX_WIDTH, gridColumns, useBreakpoint } from '../../../lib/responsive';
import { countryFlag, countryName } from '../../../lib/countries';
import { useLocale } from '../../../context/LocaleContext';
import { Icon } from '../../../components/Icon';

export default function CultureIndexScreen() {
  const { colors } = useAppTheme();
  const { breakpoint, isTabletUp } = useBreakpoint();
  const { t, locale } = useLocale();
  const [countries, setCountries] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getCultureNorms();
      setCountries(result.countries);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('culture.index.loadFailed'));
    }
  }, [t]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const columns = gridColumns(breakpoint);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <View style={styles.titleRow}>
          <Icon name="culture" size={22} color={colors.deepBlue} />
          <Text style={[typography.h1, { color: colors.text }]}>{t('culture.index.title')}</Text>
        </View>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          {t('culture.index.subtitle')}
        </Text>

        {error ? <ErrorView message={error} onRetry={load} /> : null}

        {countries === null ? (
          <LoadingView />
        ) : countries.length === 0 ? (
          <EmptyView title={t('culture.index.empty')} />
        ) : (
          <FlatList
            data={countries}
            key={columns}
            numColumns={columns}
            keyExtractor={(item) => item.countryCode}
            contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
            columnWrapperStyle={columns > 1 ? { gap: spacing.sm } : undefined}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border },
                  columns > 1 && { flex: 1 / columns },
                ]}
                onPress={() => router.push(`/(main)/culture/${item.countryCode}`)}
              >
                <Text style={styles.flag}>{countryFlag(item.countryCode)}</Text>
                <Text style={[typography.h3, { color: colors.text }]}>{countryName(item.countryCode, locale)}</Text>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', padding: spacing.lg, gap: spacing.md },
  innerWide: { maxWidth: GRID_MAX_WIDTH },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { padding: spacing.md, gap: spacing.xs, alignItems: 'center' },
  flag: { fontSize: 32 },
});
