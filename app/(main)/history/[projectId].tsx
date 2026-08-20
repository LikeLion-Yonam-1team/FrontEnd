import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiRequestError } from '../../../lib/api';
import { useAppTheme } from '../../../context/ThemeContext';
import { EmptyView, ErrorView, LoadingView } from '../../../components/StateViews';
import { radii, riskColor, riskLabel, spacing, typography } from '../../../lib/theme';
import { GRID_MAX_WIDTH, useBreakpoint } from '../../../lib/responsive';
import { relativeTime } from '../../../lib/format';
import { useLocale } from '../../../context/LocaleContext';
import { Avatar } from '../../../components/Avatar';
import { Icon } from '../../../components/Icon';

type Tab = 'meeting' | 'message' | 'activity';

const ACTIVITY_PAGE_SIZE = 20;

export default function HistoryScreen() {
  const { projectId, tab: initialTab } = useLocalSearchParams<{ projectId: string; tab?: string }>();
  const { colors, resolved } = useAppTheme();
  const { isTabletUp } = useBreakpoint();
  const { t, locale } = useLocale();
  const [tab, setTab] = useState<Tab>(initialTab === 'activity' ? 'activity' : 'meeting');
  const [meetingAnalyses, setMeetingAnalyses] = useState<any[] | null>(null);
  const [messageAnalyses, setMessageAnalyses] = useState<any[] | null>(null);
  const [activities, setActivities] = useState<any[] | null>(null);
  const [activityOffset, setActivityOffset] = useState(0);
  const [hasMoreActivity, setHasMoreActivity] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [meetings, messages, activity] = await Promise.all([
        api.listMeetingAnalyses(projectId),
        api.listMessageAnalyses(projectId),
        api.getActivity(projectId, ACTIVITY_PAGE_SIZE, 0),
      ]);
      setMeetingAnalyses(meetings.analyses);
      setMessageAnalyses(messages.analyses);
      setActivities(activity.activities);
      setActivityOffset(activity.activities.length);
      setHasMoreActivity(activity.activities.length === ACTIVITY_PAGE_SIZE);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('history.loadFailed'));
    }
  }, [projectId, t]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onLoadMoreActivity = async () => {
    setIsLoadingMore(true);
    try {
      const result = await api.getActivity(projectId, ACTIVITY_PAGE_SIZE, activityOffset);
      setActivities((prev) => [...(prev ?? []), ...result.activities]);
      setActivityOffset((prev) => prev + result.activities.length);
      setHasMoreActivity(result.activities.length === ACTIVITY_PAGE_SIZE);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('history.loadMoreFailed'));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const list = tab === 'meeting' ? meetingAnalyses : tab === 'message' ? messageAnalyses : activities;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <Text style={[typography.h1, { color: colors.text }]}>{t('history.title')}</Text>

        <View style={[styles.tabRow, { backgroundColor: colors.surfaceAlt, borderRadius: radii.md }]}>
          <TouchableOpacity
            style={[styles.tab, tab === 'meeting' && { backgroundColor: colors.surface, borderRadius: radii.sm }]}
            onPress={() => setTab('meeting')}
          >
            <Icon name="meeting" size={15} color={tab === 'meeting' ? colors.mint : colors.textMuted} />
            <Text style={{ color: tab === 'meeting' ? colors.text : colors.textMuted, fontWeight: '700' }}>{t('history.tabMeeting')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'message' && { backgroundColor: colors.surface, borderRadius: radii.sm }]}
            onPress={() => setTab('message')}
          >
            <Icon name="message" size={15} color={tab === 'message' ? colors.coral : colors.textMuted} />
            <Text style={{ color: tab === 'message' ? colors.text : colors.textMuted, fontWeight: '700' }}>{t('history.tabMessage')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, tab === 'activity' && { backgroundColor: colors.surface, borderRadius: radii.sm }]}
            onPress={() => setTab('activity')}
          >
            <Icon name="activity" size={15} color={tab === 'activity' ? colors.deepBlue : colors.textMuted} />
            <Text style={{ color: tab === 'activity' ? colors.text : colors.textMuted, fontWeight: '700' }}>{t('history.tabActivity')}</Text>
          </TouchableOpacity>
        </View>

        {error ? <ErrorView message={error} onRetry={load} /> : null}

        {list === null ? (
          <LoadingView />
        ) : list.length === 0 ? (
          <EmptyView title={tab === 'activity' ? t('history.emptyActivity') : t('history.emptyAnalyses')} />
        ) : (
          <FlatList
            data={list}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
            renderItem={({ item }) =>
              tab === 'meeting' ? (
                <MeetingHistoryRow item={item} projectId={projectId} colors={colors} resolved={resolved} t={t} locale={locale} />
              ) : tab === 'message' ? (
                <MessageHistoryRow item={item} colors={colors} t={t} />
              ) : (
                <ActivityHistoryRow item={item} colors={colors} t={t} locale={locale} />
              )
            }
            ListFooterComponent={
              tab === 'activity' && hasMoreActivity ? (
                <TouchableOpacity
                  onPress={onLoadMoreActivity}
                  disabled={isLoadingMore}
                  style={[styles.loadMore, { backgroundColor: colors.surfaceAlt, opacity: isLoadingMore ? 0.7 : 1 }]}
                >
                  <Text style={{ color: colors.text, fontWeight: '700' }}>{isLoadingMore ? t('history.loadingMore') : t('history.loadMore')}</Text>
                </TouchableOpacity>
              ) : null
            }
          />
        )}
      </View>
    </View>
  );
}

function ActivityHistoryRow({ item, colors, t, locale }: any) {
  const actorLabel = item.actor_display_name || item.actor_email || t('history.unknownUser');
  return (
    <View style={[styles.card, styles.activityCard, { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border }]}>
      <Avatar label={actorLabel} size={32} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[typography.bodyStrong, { color: colors.text }]}>
          <Text style={{ fontWeight: '800' }}>{actorLabel}</Text> · {item.description}
        </Text>
        <Text style={[typography.meta, { color: colors.textMuted }]}>{relativeTime(item.created_at, locale)}</Text>
      </View>
    </View>
  );
}

function MeetingHistoryRow({ item, projectId, colors, resolved, t, locale }: any) {
  const top: any = (item.results ?? [])[0];
  const isDecided = !!item.selected_slot;
  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border }]}
      onPress={() => router.push(`/(main)/meeting/${projectId}/result?analysisId=${item.id}`)}
    >
      <Text style={{ color: colors.textMuted, fontSize: 12 }}>{new Date(item.created_at).toLocaleString()}</Text>
      <Text style={[typography.bodyStrong, { color: colors.text }]}>
        {top ? `${top.label} ${t('history.meetingSlotMore', { count: Math.max((item.results?.length ?? 1) - 1, 0) })}` : t('history.meetingSlotFallback')}
      </Text>
      <View style={styles.badgeRow}>
        {top ? (
          <View style={[styles.pill, { backgroundColor: colors.mintSoft }]}>
            <Text style={{ color: riskColor(resolved, top.level), fontWeight: '700', fontSize: 12 }}>{riskLabel(top.level as 'green' | 'yellow' | 'red', locale)}</Text>
          </View>
        ) : null}
        <View style={[styles.pill, { backgroundColor: isDecided ? colors.deepBlueSoft : colors.surfaceAlt }]}>
          <Text style={{ color: isDecided ? colors.deepBlue : colors.textMuted, fontWeight: '700', fontSize: 12 }}>
            {isDecided ? t('history.finalSelected') : t('history.undecided')}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

function MessageHistoryRow({ item, colors, t }: any) {
  const isDecided = item.applied_status !== 'pending';
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border }]}>
      <Text style={[typography.meta, { color: colors.textMuted }]}>{new Date(item.created_at).toLocaleString()}</Text>
      <Text style={[typography.bodyStrong, { color: colors.text }]} numberOfLines={2}>{item.original_text}</Text>
      <View style={styles.badgeRow}>
        <View style={[styles.pill, { backgroundColor: colors.coralSoft }]}>
          <Text style={{ color: colors.coral, fontWeight: '700', fontSize: 12 }}>{t('history.riskScorePrefix')} {item.risk_score}</Text>
        </View>
        <View style={[styles.pill, { backgroundColor: isDecided ? colors.deepBlueSoft : colors.surfaceAlt }]}>
          <Text style={{ color: isDecided ? colors.deepBlue : colors.textMuted, fontWeight: '700', fontSize: 12 }}>
            {item.applied_status === 'applied' ? t('history.appliedRewrite') : item.applied_status === 'kept_original' ? t('history.keptOriginal') : t('history.undecided')}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', padding: spacing.lg, gap: spacing.md },
  innerWide: { maxWidth: GRID_MAX_WIDTH },
  tabRow: { flexDirection: 'row', padding: 4, gap: 4 },
  tab: { flex: 1, flexDirection: 'row', gap: 6, paddingVertical: spacing.xs, alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  card: { padding: spacing.md, gap: spacing.xs },
  activityCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  badgeRow: { flexDirection: 'row', gap: spacing.xs },
  pill: { paddingVertical: 3, paddingHorizontal: 8, borderRadius: 999 },
  loadMore: { padding: spacing.sm, alignItems: 'center', borderRadius: radii.md, minHeight: 44, justifyContent: 'center' },
});
