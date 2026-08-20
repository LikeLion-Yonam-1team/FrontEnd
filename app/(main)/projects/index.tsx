import React, { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { api, ApiRequestError } from '../../../lib/api';
import { useAuth } from '../../../context/AuthContext';
import { useAppTheme } from '../../../context/ThemeContext';
import { useLocale } from '../../../context/LocaleContext';
import { EmptyView, ErrorView, LoadingView } from '../../../components/StateViews';
import { radii, spacing, typography } from '../../../lib/theme';
import { GRID_MAX_WIDTH, gridColumns, useBreakpoint } from '../../../lib/responsive';
import { COUNTRY_OPTIONS } from '../../../lib/countries';
import { useToast } from '../../../components/Toast';
import { Icon } from '../../../components/Icon';

export default function ProjectsScreen() {
  const { colors } = useAppTheme();
  const { logout } = useAuth();
  const { t } = useLocale();
  const { showToast } = useToast();
  const { breakpoint, isTabletUp } = useBreakpoint();
  const [projects, setProjects] = useState<any[] | null>(null);
  const [archivedProjects, setArchivedProjects] = useState<any[] | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [joinCountry, setJoinCountry] = useState('KR');
  const [isJoining, setIsJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [all, active] = await Promise.all([api.listProjects(true), api.listProjects(false)]);
      const activeIds = new Set(active.projects.map((p: any) => p.id));
      setProjects(active.projects);
      setArchivedProjects(all.projects.filter((p: any) => !activeIds.has(p.id)));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('projects.list.loadFailed'));
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onCreate = async () => {
    if (!name.trim()) {
      setError(t('projects.list.nameRequired'));
      return;
    }
    setIsCreating(true);
    setError(null);
    try {
      await api.createProject(name.trim(), '', 'KR');
      setName('');
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('projects.list.createFailed'));
    } finally {
      setIsCreating(false);
    }
  };

  const onJoin = async () => {
    if (!joinCode.trim()) {
      setJoinError(t('projects.list.joinCodeRequired'));
      return;
    }
    setIsJoining(true);
    setJoinError(null);
    try {
      const result = await api.joinProject(joinCode.trim(), joinCountry);
      setJoinCode('');
      showToast(t('projects.list.joinSuccess'));
      await load();
      router.push(`/(main)/projects/${result.projectId}`);
    } catch (err) {
      setJoinError(err instanceof ApiRequestError ? err.message : t('projects.list.joinFailed'));
    } finally {
      setIsJoining(false);
    }
  };

  const columns = gridColumns(breakpoint);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <View style={styles.headerRow}>
          <Text style={[typography.h1, { color: colors.text }]}>{t('projects.list.title')}</Text>
          <TouchableOpacity onPress={() => router.push('/(main)/settings')} style={[styles.tapTarget, styles.iconTextButton]}>
            <Icon name="settings" size={16} color={colors.deepBlue} />
            <Text style={{ color: colors.deepBlue, fontWeight: '600' }}>{t('projects.list.settings')}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.createRow, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder={t('projects.list.newNamePlaceholder')}
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
          />
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: colors.coral, opacity: isCreating ? 0.7 : 1 }]}
            onPress={onCreate}
            disabled={isCreating}
          >
            <Text style={styles.createButtonText}>{isCreating ? t('projects.list.creating') : t('projects.list.create')}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.joinRow, { backgroundColor: colors.mintSoft, borderRadius: radii.lg }]}>
          <View style={styles.iconTextButton}>
            <Icon name="addMember" size={16} color={colors.mint} />
            <Text style={[typography.bodyStrong, { color: colors.text }]}>{t('projects.list.joinTitle')}</Text>
          </View>
          <View style={styles.joinInputRow}>
            <TextInput
              style={[styles.input, { borderColor: colors.border, color: colors.text, flex: 1 }]}
              placeholder={t('projects.list.joinCodePlaceholder')}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              value={joinCode}
              onChangeText={setJoinCode}
            />
            <View style={[styles.countryPicker, { borderColor: colors.border }]}>
              {COUNTRY_OPTIONS.map((c) => (
                <TouchableOpacity
                  key={c.code}
                  onPress={() => setJoinCountry(c.code)}
                  style={[styles.countryChip, joinCountry === c.code && { backgroundColor: colors.mintSoft, borderRadius: radii.sm }]}
                >
                  <Text style={{ color: joinCountry === c.code ? colors.mint : colors.textMuted, fontWeight: '700' }}>{c.code}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TouchableOpacity
            style={[styles.createButton, { backgroundColor: colors.mint, opacity: isJoining ? 0.7 : 1, alignSelf: 'flex-start' }]}
            onPress={onJoin}
            disabled={isJoining}
          >
            <Text style={styles.createButtonText}>{isJoining ? t('projects.list.joining') : t('projects.list.join')}</Text>
          </TouchableOpacity>
          {joinError ? <Text style={{ color: colors.red, fontSize: 12 }}>{joinError}</Text> : null}
        </View>

        {error ? <ErrorView message={error} onRetry={load} /> : null}

        {projects === null ? (
          <LoadingView />
        ) : projects.length === 0 ? (
          <>
            <EmptyView title={t('projects.list.emptyTitle')} description={t('projects.list.emptyDescription')} />
            {archivedProjects && archivedProjects.length > 0 ? (
              <ArchivedSection
                archivedProjects={archivedProjects}
                showArchived={showArchived}
                setShowArchived={setShowArchived}
                columns={columns}
                colors={colors}
              />
            ) : null}
          </>
        ) : (
          <FlatList
            data={projects}
            key={columns}
            numColumns={columns}
            keyExtractor={(item) => item.id}
            refreshControl={<RefreshControl refreshing={false} onRefresh={load} tintColor={colors.coral} />}
            contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xl }}
            columnWrapperStyle={columns > 1 ? { gap: spacing.sm } : undefined}
            ListFooterComponent={
              archivedProjects && archivedProjects.length > 0 ? (
                <ArchivedSection
                  archivedProjects={archivedProjects}
                  showArchived={showArchived}
                  setShowArchived={setShowArchived}
                  columns={columns}
                  colors={colors}
                />
              ) : null
            }
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.card,
                  { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border },
                  columns > 1 && { flex: 1 / columns },
                ]}
                onPress={() => router.push(`/(main)/projects/${item.id}`)}
              >
                <Text style={[typography.h3, { color: colors.text }]}>{item.name}</Text>
                {item.description ? <Text style={[typography.body, { color: colors.textMuted }]}>{item.description}</Text> : null}
              </TouchableOpacity>
            )}
          />
        )}

        <TouchableOpacity onPress={logout} style={[styles.logout, styles.tapTarget]}>
          <Text style={{ color: colors.textMuted }}>{t('projects.list.logout')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function ArchivedSection({ archivedProjects, showArchived, setShowArchived, columns, colors }: {
  archivedProjects: any[];
  showArchived: boolean;
  setShowArchived: (updater: (v: boolean) => boolean) => void;
  columns: number;
  colors: any;
}) {
  const { t } = useLocale();
  return (
    <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
      <TouchableOpacity
        style={[styles.archivedHeader, styles.iconTextButton, { backgroundColor: colors.surfaceAlt, borderRadius: radii.md }]}
        onPress={() => setShowArchived((v) => !v)}
      >
        <Icon name="archive" size={15} color={colors.textMuted} />
        <Text style={{ color: colors.text, fontWeight: '700' }}>
          {t('projects.list.archivedHeader')} ({archivedProjects.length}) {showArchived ? '▲' : '▼'}
        </Text>
      </TouchableOpacity>
      {showArchived ? (
        <View style={[styles.archivedGrid, columns > 1 && { flexDirection: 'row', flexWrap: 'wrap' }]}>
          {archivedProjects.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[
                styles.card,
                styles.archivedCard,
                { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border },
                columns > 1 && { flex: 1 / columns },
              ]}
              onPress={() => router.push(`/(main)/projects/${item.id}`)}
            >
              <Text style={[typography.h3, { color: colors.text }]}>{item.name}</Text>
              {item.description ? <Text style={[typography.body, { color: colors.textMuted }]}>{item.description}</Text> : null}
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center' },
  inner: { flex: 1, width: '100%', padding: spacing.lg, gap: spacing.md },
  innerWide: { maxWidth: GRID_MAX_WIDTH },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tapTarget: { minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  iconTextButton: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  createRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.sm, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 15, minHeight: 44 },
  createButton: { borderRadius: radii.sm, paddingVertical: spacing.sm, paddingHorizontal: spacing.md, minHeight: 44, justifyContent: 'center' },
  createButtonText: { color: '#fff', fontWeight: '700' },
  card: { padding: spacing.md, gap: spacing.xs, shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  logout: { alignItems: 'center', paddingVertical: spacing.sm },
  joinRow: { padding: spacing.sm, gap: spacing.xs },
  joinLabel: { fontSize: 13, fontWeight: '700' },
  joinInputRow: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center', flexWrap: 'wrap' },
  countryPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  countryChip: { paddingVertical: 6, paddingHorizontal: 8, minHeight: 32, justifyContent: 'center' },
  archivedHeader: { padding: spacing.sm, minHeight: 44, justifyContent: 'center' },
  archivedGrid: { gap: spacing.sm },
  archivedCard: { opacity: 0.55 },
});
