import React, { useCallback, useState } from 'react';
import { FlatList, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiRequestError } from '../../../../lib/api';
import { useAppTheme } from '../../../../context/ThemeContext';
import { useAuth } from '../../../../context/AuthContext';
import { useLocale } from '../../../../context/LocaleContext';
import { EmptyView, ErrorView, LoadingView } from '../../../../components/StateViews';
import { radii, spacing, typography } from '../../../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../../lib/responsive';
import { Avatar } from '../../../../components/Avatar';
import { Icon } from '../../../../components/Icon';
import { useToast } from '../../../../components/Toast';
import { countryFlag, countryLabel } from '../../../../lib/countries';
import { displayNameFor, relativeTime } from '../../../../lib/format';
import { copyToClipboard } from '../../../../lib/clipboard';
import { confirmAction } from '../../../../lib/confirm';

type Summary = {
  memberCount: number;
  countryDistribution: Record<string, number>;
  latestMeetingAnalysis: { id: string; createdAt: string; hasRecommendedSlot: boolean } | null;
  latestMessageAnalysis: { id: string; createdAt: string; riskScore: number } | null;
};

export default function ProjectDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const { t, locale } = useLocale();
  const { showToast } = useToast();
  const { isTabletUp } = useBreakpoint();
  const [data, setData] = useState<{ project: any; members: any[]; myRole: string } | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [activities, setActivities] = useState<any[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isRotating, setIsRotating] = useState(false);
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [isArchiving, setIsArchiving] = useState(false);
  const [showDeletePanel, setShowDeletePanel] = useState(false);
  const [deleteInput, setDeleteInput] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getProject(id);
      setData(result);
      const [summaryResult, activityResult] = await Promise.all([
        api.getProjectSummary(id),
        api.getActivity(id, 8, 0),
      ]);
      setSummary(summaryResult);
      setActivities(activityResult.activities);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('projects.detail.loadFailed'));
    }
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (error) return <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.background }}><ErrorView message={error} onRetry={load} /></View>;
  if (!data) return <><Stack.Screen options={{ title: t('projects.detail.title') }} /><LoadingView /></>;

  const isAdmin = data.myRole === 'admin';
  const isArchived = !!data.project.archived_at;

  const onCopyCode = async () => {
    if (!data.project.invite_code) return;
    const copied = await copyToClipboard(data.project.invite_code);
    if (copied) {
      showToast(t('projects.detail.copySuccess'));
    } else {
      showToast(`${t('projects.detail.copyFallback')}: ${data.project.invite_code}`);
    }
  };

  const onRotate = async () => {
    setIsRotating(true);
    try {
      const result = await api.rotateInviteCode(id);
      setData({ ...data, project: result.project });
      showToast(t('projects.detail.regenerateSuccess'));
    } catch (err) {
      showToast(err instanceof ApiRequestError ? err.message : t('projects.detail.regenerateFailed'));
    } finally {
      setIsRotating(false);
    }
  };

  const onToggleRole = async (member: any) => {
    const nextRole = member.role === 'admin' ? 'member' : 'admin';
    setBusyMemberId(member.id);
    try {
      await api.updateMember(id, member.id, nextRole);
      showToast(nextRole === 'admin' ? t('projects.detail.changedToAdmin') : t('projects.detail.changedToMember'));
      await load();
    } catch (err) {
      showToast(err instanceof ApiRequestError ? err.message : t('projects.detail.roleChangeFailed'));
    } finally {
      setBusyMemberId(null);
    }
  };

  const onRemoveMember = (member: any) => {
    confirmAction(
      t('projects.detail.removeConfirmTitle'),
      t('projects.detail.removeConfirmMessage', { name: displayNameFor(member) }),
      async () => {
        setBusyMemberId(member.id);
        try {
          await api.removeMember(id, member.id);
          showToast(t('projects.detail.removeSuccess'));
          await load();
        } catch (err) {
          showToast(err instanceof ApiRequestError ? err.message : t('projects.detail.removeFailed'));
        } finally {
          setBusyMemberId(null);
        }
      },
      t('projects.detail.removeConfirmLabel'),
      t('common.cancel')
    );
  };

  const onToggleArchive = async () => {
    setIsArchiving(true);
    try {
      const result = isArchived ? await api.unarchiveProject(id) : await api.archiveProject(id);
      setData({ ...data, project: result.project });
      showToast(isArchived ? t('projects.detail.unarchiveSuccess') : t('projects.detail.archiveSuccess'));
    } catch (err) {
      showToast(err instanceof ApiRequestError ? err.message : t('projects.detail.archiveActionFailed'));
    } finally {
      setIsArchiving(false);
    }
  };

  const onDeleteProject = async () => {
    if (deleteInput.trim() !== data.project.name) return;
    setIsDeleting(true);
    try {
      await api.deleteProject(id);
      showToast(t('projects.detail.deleteSuccess'));
      router.replace('/(main)/projects');
    } catch (err) {
      showToast(err instanceof ApiRequestError ? err.message : t('projects.detail.deleteFailed'));
    } finally {
      setIsDeleting(false);
    }
  };

  const ListHeader = (
    <View style={{ gap: spacing.md }}>
      <Text style={[typography.h1, { color: colors.text }]}>{data.project.name}</Text>
      {data.project.description ? <Text style={[typography.body, { color: colors.textMuted }]}>{data.project.description}</Text> : null}
      {isArchived ? (
        <View style={[styles.archivedBadge, { backgroundColor: colors.surfaceAlt }]}>
          <Text style={{ color: colors.textMuted, fontWeight: '700', fontSize: 12 }}>{t('projects.detail.archivedBadge')}</Text>
        </View>
      ) : null}

      <View style={styles.primaryGrid}>
        <TouchableOpacity
          style={[styles.primaryCard, { backgroundColor: colors.mintSoft }]}
          onPress={() => router.push(`/(main)/meeting/${id}/new`)}
        >
          <Icon name="meeting" size={22} color={colors.mint} />
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{t('projects.detail.actionMeeting')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryCard, { backgroundColor: colors.coralSoft }]}
          onPress={() => router.push(`/(main)/message/${id}/new`)}
        >
          <Icon name="message" size={22} color={colors.coral} />
          <Text style={[typography.bodyStrong, { color: colors.text }]}>{t('projects.detail.actionMessage')}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.secondaryList, { backgroundColor: colors.surface, borderRadius: radii.lg, borderColor: colors.border }]}>
        <TouchableOpacity style={styles.secondaryRow} onPress={() => router.push(`/(main)/preferences/${id}`)}>
          <Icon name="preferences" size={17} color={colors.deepBlue} />
          <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{t('projects.detail.actionPreferences')}</Text>
          <Icon name="chevronRight" size={16} color={colors.textMuted} />
        </TouchableOpacity>
        <View style={[styles.secondaryDivider, { backgroundColor: colors.border }]} />
        <TouchableOpacity style={styles.secondaryRow} onPress={() => router.push(`/(main)/history/${id}`)}>
          <Icon name="history" size={17} color={colors.textMuted} />
          <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{t('projects.detail.actionHistory')}</Text>
          <Icon name="chevronRight" size={16} color={colors.textMuted} />
        </TouchableOpacity>
        <View style={[styles.secondaryDivider, { backgroundColor: colors.border }]} />
        <TouchableOpacity style={styles.secondaryRow} onPress={() => router.push('/(main)/culture')}>
          <Icon name="culture" size={17} color={colors.textMuted} />
          <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{t('projects.detail.actionCulture')}</Text>
          <Icon name="chevronRight" size={16} color={colors.textMuted} />
        </TouchableOpacity>
        {isAdmin ? (
          <>
            <View style={[styles.secondaryDivider, { backgroundColor: colors.border }]} />
            <TouchableOpacity style={styles.secondaryRow} onPress={() => router.push(`/(main)/analytics/${id}`)}>
              <Icon name="analytics" size={17} color={colors.textMuted} />
              <Text style={[typography.body, { color: colors.text, flex: 1 }]}>{t('projects.detail.actionAnalytics')}</Text>
              <Icon name="chevronRight" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          </>
        ) : null}
      </View>

      {summary ? (
        <View style={styles.summaryRow}>
          <View style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>{t('projects.detail.countryDistribution')}</Text>
            <Text style={{ color: colors.text, fontSize: 13, marginTop: 4 }}>
              {Object.keys(summary.countryDistribution).length === 0
                ? t('projects.detail.noneYet')
                : Object.entries(summary.countryDistribution).map(([code, count]) => `${countryFlag(code)} ${count}`).join('  ')}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}
            onPress={() => router.push(`/(main)/history/${id}`)}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>{t('projects.detail.recentMeetingAnalysis')}</Text>
            <Text style={{ color: colors.text, fontSize: 13, marginTop: 4 }}>
              {summary.latestMeetingAnalysis
                ? `${new Date(summary.latestMeetingAnalysis.createdAt).toLocaleDateString()} · ${summary.latestMeetingAnalysis.hasRecommendedSlot ? t('projects.detail.hasRecommendedSlot') : t('projects.detail.analysisComplete')}`
                : t('projects.detail.noneYet')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.summaryCard, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}
            onPress={() => router.push(`/(main)/history/${id}`)}
          >
            <Text style={[typography.caption, { color: colors.textMuted }]}>{t('projects.detail.recentMessageAnalysis')}</Text>
            <Text style={{ color: colors.text, fontSize: 13, marginTop: 4 }}>
              {summary.latestMessageAnalysis
                ? `${new Date(summary.latestMessageAnalysis.createdAt).toLocaleDateString()} · ${t('projects.detail.riskScoreLabel')} ${summary.latestMessageAnalysis.riskScore}`
                : t('projects.detail.noneYet')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {isAdmin && data.project.invite_code ? (
        <View style={[styles.inviteBox, { backgroundColor: colors.mintSoft, borderRadius: radii.lg }]}>
          <Text style={[typography.caption, { color: colors.text }]}>{t('projects.detail.inviteCode')}</Text>
          <View style={styles.inviteRow}>
            <Text style={[styles.inviteCode, { color: colors.text }]}>{data.project.invite_code}</Text>
            <TouchableOpacity onPress={onCopyCode} style={[styles.tapTarget, styles.iconTextButton]}>
              <Icon name="copy" size={15} color={colors.deepBlue} />
              <Text style={{ color: colors.deepBlue, fontWeight: '700' }}>{t('projects.detail.copy')}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onRotate} disabled={isRotating} style={styles.tapTarget}>
              <Text style={{ color: colors.coral, fontWeight: '700' }}>{isRotating ? t('projects.detail.regenerating') : t('projects.detail.regenerate')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {activities !== null ? (
        <View style={[styles.activityBox, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <View style={styles.headerRow}>
            <View style={styles.sectionTitleRow}>
              <Icon name="activity" size={16} color={colors.coral} />
              <Text style={[typography.h2, { color: colors.text }]}>{t('projects.detail.recentActivity')}</Text>
            </View>
            <TouchableOpacity onPress={() => router.push({ pathname: `/(main)/history/${id}`, params: { tab: 'activity' } })} style={styles.tapTarget}>
              <Text style={{ color: colors.deepBlue, fontWeight: '700' }}>{t('projects.detail.viewAllActivity')}</Text>
            </TouchableOpacity>
          </View>
          {activities.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>{t('projects.detail.noRecentActivity')}</Text>
          ) : (
            activities.slice(0, 5).map((a) => {
              const actorLabel = a.actor_display_name || a.actor_email || t('projects.detail.unknownUser');
              return (
                <View key={a.id} style={styles.activityRow}>
                  <Avatar label={actorLabel} size={28} />
                  <Text style={[typography.body, { color: colors.text, flex: 1, fontSize: 13 }]}>
                    <Text style={{ fontWeight: '700' }}>{actorLabel}</Text> · {a.description}
                  </Text>
                  <Text style={[typography.meta, { color: colors.textMuted }]}>{relativeTime(a.created_at, locale)}</Text>
                </View>
              );
            })
          )}
        </View>
      ) : null}

      <View style={styles.headerRow}>
        <Text style={[typography.h2, { color: colors.text }]}>{t('projects.detail.membersHeader')} ({data.members.length})</Text>
        {isAdmin ? (
          <TouchableOpacity onPress={() => router.push(`/(main)/projects/${id}/members/add`)} style={[styles.tapTarget, styles.iconTextButton]}>
            <Icon name="addMember" size={15} color={colors.deepBlue} />
            <Text style={{ color: colors.deepBlue, fontWeight: '700' }}>{t('projects.detail.addMember')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    </View>
  );

  const ListFooter = isAdmin ? (
    <View style={[styles.dangerBox, { backgroundColor: colors.surface, borderRadius: radii.lg, borderColor: colors.border }]}>
      <Text style={[typography.h2, { color: colors.text }]}>{t('projects.detail.manageProject')}</Text>
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.dangerButton, { backgroundColor: colors.surfaceAlt, opacity: isArchiving ? 0.7 : 1 }]}
          onPress={onToggleArchive}
          disabled={isArchiving}
        >
          <Text style={{ color: colors.text, fontWeight: '700' }}>{isArchived ? t('projects.detail.unarchiveButton') : t('projects.detail.archiveButton')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.dangerButton, styles.iconTextButton, { backgroundColor: colors.coralSoft }]}
          onPress={() => setShowDeletePanel((v) => !v)}
        >
          <Icon name="delete" size={15} color={colors.coral} />
          <Text style={{ color: colors.coral, fontWeight: '700' }}>{t('projects.detail.deleteToggleButton')}</Text>
        </TouchableOpacity>
      </View>
      {showDeletePanel ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            {t('projects.detail.deleteInstructionsPrefix')} <Text style={{ fontWeight: '800', color: colors.text }}>{data.project.name}</Text> {t('projects.detail.deleteInstructionsSuffix')}
          </Text>
          <TextInput
            style={[styles.deleteInput, { borderColor: colors.border, color: colors.text }]}
            placeholder={data.project.name}
            placeholderTextColor={colors.textMuted}
            value={deleteInput}
            onChangeText={setDeleteInput}
            autoCapitalize="none"
          />
          <TouchableOpacity
            style={[
              styles.dangerButton,
              { backgroundColor: colors.coral, opacity: deleteInput.trim() === data.project.name && !isDeleting ? 1 : 0.5 },
            ]}
            onPress={onDeleteProject}
            disabled={deleteInput.trim() !== data.project.name || isDeleting}
          >
            <Text style={{ color: '#fff', fontWeight: '700' }}>{isDeleting ? t('projects.detail.deleting') : t('projects.detail.permanentDelete')}</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  ) : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Stack.Screen options={{ title: data.project.name }} />
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        {data.members.length === 0 ? (
          <>
            {ListHeader}
            <EmptyView title={t('projects.detail.noMembersYet')} />
            {ListFooter}
          </>
        ) : (
          <FlatList
            data={data.members}
            keyExtractor={(m) => m.id}
            ListHeaderComponent={ListHeader}
            ListFooterComponent={ListFooter}
            contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
            renderItem={({ item }) => {
              const isSelf = item.user_id === user?.id;
              const isBusy = busyMemberId === item.id;
              return (
                <View style={[styles.memberCard, { backgroundColor: colors.surface, borderRadius: radii.md, borderWidth: 1, borderColor: colors.border }]}>
                  <Avatar label={displayNameFor(item)} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.memberEmail, { color: colors.text }]}>{displayNameFor(item)}</Text>
                    <Text style={{ color: colors.textMuted }}>{item.role === 'admin' ? t('common.admin') : t('common.member')} · {countryLabel(item.country_code, locale)}</Text>
                  </View>
                  {isAdmin && !isSelf ? (
                    <View style={styles.memberActions}>
                      <TouchableOpacity onPress={() => onToggleRole(item)} disabled={isBusy} style={styles.tapTarget}>
                        <Text style={{ color: colors.deepBlue, fontWeight: '700', fontSize: 13 }}>
                          {item.role === 'admin' ? t('projects.detail.changeToMember') : t('projects.detail.changeToAdmin')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => onRemoveMember(item)} disabled={isBusy} style={styles.tapTarget}>
                        <Text style={{ color: colors.coral, fontWeight: '700', fontSize: 13 }}>{t('projects.detail.removeMember')}</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              );
            }}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', padding: spacing.lg, gap: spacing.md },
  innerWide: { maxWidth: CONTENT_MAX_WIDTH },
  primaryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  primaryCard: { flexGrow: 1, flexBasis: 140, borderRadius: radii.lg, padding: spacing.md, gap: spacing.xs, minHeight: 84, justifyContent: 'center' },
  secondaryList: { borderRadius: radii.lg, borderWidth: 1 },
  secondaryRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, minHeight: 48 },
  secondaryDivider: { height: 1, marginHorizontal: spacing.md },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  summaryCard: { flexGrow: 1, flexBasis: 150, padding: spacing.sm },
  inviteBox: { padding: spacing.md, gap: spacing.xs },
  inviteRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  inviteCode: { fontSize: 20, fontWeight: '800', letterSpacing: 2, flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  tapTarget: { minHeight: 44, justifyContent: 'center' },
  iconTextButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  memberCard: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.md },
  memberEmail: { fontSize: 15, fontWeight: '600' },
  memberActions: { alignItems: 'flex-end', gap: 4 },
  archivedBadge: { alignSelf: 'flex-start', borderRadius: radii.sm, paddingVertical: 4, paddingHorizontal: spacing.xs },
  activityBox: { padding: spacing.md, gap: spacing.xs },
  activityRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.xs, paddingVertical: 4 },
  dangerBox: { padding: spacing.md, gap: spacing.sm, borderWidth: 1, marginTop: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  dangerButton: { flex: 1, borderRadius: radii.sm, paddingVertical: spacing.sm, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  deleteInput: { borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 14, minHeight: 44 },
});
