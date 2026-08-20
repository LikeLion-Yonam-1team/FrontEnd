import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiRequestError } from '../../../lib/api';
import { useAppTheme } from '../../../context/ThemeContext';
import { EmptyView, ErrorView, LoadingView } from '../../../components/StateViews';
import { radii, spacing, typography } from '../../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../lib/responsive';
import { BarChart } from '../../../components/BarChart';
import { useLocale } from '../../../context/LocaleContext';
import { Icon } from '../../../components/Icon';

type Analytics = {
  meetingAnalysisCount: number;
  messageAnalysisCount: number;
  avgMessageRiskScore: number;
  rewriteAppliedRate: number;
  weeklyTrend: { weekStart: string; messageAnalysisCount: number; avgRiskScore: number }[];
  topIssues: { issue: string; count: number }[];
};

export default function AnalyticsDashboardScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { colors } = useAppTheme();
  const { isTabletUp } = useBreakpoint();
  const { t } = useLocale();
  const [myRole, setMyRole] = useState<string | null>(null);
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    setForbidden(false);
    try {
      const project = await api.getProject(projectId);
      setMyRole(project.myRole);
      if (project.myRole !== 'admin') {
        setForbidden(true);
        return;
      }
      const result = await api.getAnalytics(projectId, 30);
      setAnalytics(result);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('analytics.loadFailed'));
    }
  }, [projectId, t]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.screenContainer}>
      <Stack.Screen options={{ title: t('analytics.title') }} />
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <View style={styles.titleRow}>
          <Icon name="analytics" size={22} color={colors.mint} />
          <Text style={[typography.h1, { color: colors.text }]}>{t('analytics.title')}</Text>
        </View>
        <Text style={[typography.body, { color: colors.textMuted }]}>{t('analytics.subtitle')}</Text>

        {error ? <ErrorView message={error} onRetry={load} /> : null}

        {myRole !== null && forbidden ? (
          <EmptyView title={t('analytics.forbiddenTitle')} description={t('analytics.forbiddenDescription')} />
        ) : analytics === null ? (
          !error ? <LoadingView /> : null
        ) : (
          <>
            <View style={styles.summaryRow}>
              <SummaryCard label={t('analytics.meetingAnalysisCount')} value={`${analytics.meetingAnalysisCount}${t('analytics.countUnit')}`} colors={colors} />
              <SummaryCard label={t('analytics.messageAnalysisCount')} value={`${analytics.messageAnalysisCount}${t('analytics.countUnit')}`} colors={colors} />
              <SummaryCard label={t('analytics.avgMessageRiskScore')} value={`${analytics.avgMessageRiskScore}`} colors={colors} />
              <SummaryCard label={t('analytics.rewriteAppliedRate')} value={`${Math.round(analytics.rewriteAppliedRate * 100)}%`} colors={colors} />
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
              <Text style={[typography.h2, { color: colors.text }]}>{t('analytics.weeklyTrend')}</Text>
              <BarChart
                data={analytics.weeklyTrend.map((w) => ({
                  label: new Date(w.weekStart).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' }),
                  value: w.messageAnalysisCount,
                }))}
                barColor={colors.mint}
              />
            </View>

            <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
              <Text style={[typography.h2, { color: colors.text }]}>{t('analytics.topIssues')}</Text>
              <BarChart
                data={analytics.topIssues.map((t) => ({ label: t.issue, value: t.count }))}
                barColor={colors.coral}
              />
            </View>
          </>
        )}
      </View>
    </ScrollView>
  );
}

function SummaryCard({ label, value, colors }: { label: string; value: string; colors: any }) {
  return (
    <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
      <Text style={[typography.caption, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[typography.h1, { color: colors.text, fontSize: 22, marginTop: 4 }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: { alignItems: 'center' },
  inner: { width: '100%', padding: spacing.lg, gap: spacing.md },
  innerWide: { maxWidth: CONTENT_MAX_WIDTH },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryCard: { flexGrow: 1, flexBasis: 150, padding: spacing.md },
  card: { padding: spacing.lg, gap: spacing.sm },
});
