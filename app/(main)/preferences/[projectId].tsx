import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiRequestError } from '../../../lib/api';
import { useAppTheme } from '../../../context/ThemeContext';
import { useLocale } from '../../../context/LocaleContext';
import { ErrorView, LoadingView, SuccessBanner } from '../../../components/StateViews';
import { radii, spacing } from '../../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../lib/responsive';

function HourField({ label, value, onChange, colors }: { label: string; value: string; onChange: (v: string) => void; colors: any }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <TextInput
        style={[styles.input, { borderColor: colors.border, color: colors.text }]}
        keyboardType="number-pad"
        placeholder="0-23"
        placeholderTextColor={colors.textMuted}
        value={value}
        onChangeText={onChange}
        maxLength={2}
      />
    </View>
  );
}

export default function PreferencesScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { colors } = useAppTheme();
  const { t } = useLocale();
  const { isTabletUp } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [preferredStart, setPreferredStart] = useState('');
  const [preferredEnd, setPreferredEnd] = useState('');
  const [avoidStart, setAvoidStart] = useState('');
  const [avoidEnd, setAvoidEnd] = useState('');
  const [lunchStart, setLunchStart] = useState('');
  const [lunchEnd, setLunchEnd] = useState('');
  const [nightOk, setNightOk] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getPreference(projectId);
      const p = result.preference;
      if (p) {
        setPreferredStart(p.preferred_start_hour?.toString() ?? '');
        setPreferredEnd(p.preferred_end_hour?.toString() ?? '');
        setAvoidStart(p.avoid_start_hour?.toString() ?? '');
        setAvoidEnd(p.avoid_end_hour?.toString() ?? '');
        setLunchStart(p.lunch_start_hour?.toString() ?? '');
        setLunchEnd(p.lunch_end_hour?.toString() ?? '');
        setNightOk(Boolean(p.night_meeting_ok));
      }
      setLoaded(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('preferences.loadFailed'));
      setLoaded(true);
    }
  }, [projectId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toNum = (v: string) => (v.trim() === '' ? null : Number(v));

  const onSave = async () => {
    setError(null);
    setSuccess(false);
    setIsSaving(true);
    try {
      await api.savePreference(projectId, {
        preferredStartHour: toNum(preferredStart),
        preferredEndHour: toNum(preferredEnd),
        avoidStartHour: toNum(avoidStart),
        avoidEndHour: toNum(avoidEnd),
        lunchStartHour: toNum(lunchStart),
        lunchEndHour: toNum(lunchEnd),
        nightMeetingOk: nightOk,
      });
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('preferences.saveFailed'));
    } finally {
      setIsSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;

  const saveButton = (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: colors.coral, opacity: isSaving ? 0.7 : 1 }]}
      onPress={onSave}
      disabled={isSaving}
    >
      <Text style={styles.buttonText}>{isSaving ? t('preferences.saving') : t('preferences.save')}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.container, isTabletUp && styles.containerWide, !isTabletUp && { paddingBottom: spacing.xl * 2 }]}
      >
        <Text style={[styles.title, { color: colors.text }]}>{t('preferences.title')}</Text>
        <Text style={{ color: colors.textMuted }}>
          {t('preferences.subtitle')}
        </Text>

        {error ? <ErrorView message={error} onRetry={load} /> : null}
        {success ? <SuccessBanner message={t('preferences.saveSuccess')} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg }]}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('preferences.preferredHours')}</Text>
          <View style={styles.row}>
            <HourField label={t('preferences.start')} value={preferredStart} onChange={setPreferredStart} colors={colors} />
            <HourField label={t('preferences.end')} value={preferredEnd} onChange={setPreferredEnd} colors={colors} />
          </View>

          <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('preferences.avoidHours')}</Text>
          <View style={styles.row}>
            <HourField label={t('preferences.start')} value={avoidStart} onChange={setAvoidStart} colors={colors} />
            <HourField label={t('preferences.end')} value={avoidEnd} onChange={setAvoidEnd} colors={colors} />
          </View>

          <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('preferences.lunchHours')}</Text>
          <View style={styles.row}>
            <HourField label={t('preferences.start')} value={lunchStart} onChange={setLunchStart} colors={colors} />
            <HourField label={t('preferences.end')} value={lunchEnd} onChange={setLunchEnd} colors={colors} />
          </View>

          <View style={[styles.switchRow]}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('preferences.nightMeetingOk')}</Text>
            <Switch value={nightOk} onValueChange={setNightOk} trackColor={{ true: colors.mint }} />
          </View>

          {isTabletUp ? saveButton : null}
        </View>
      </ScrollView>

      {!isTabletUp ? (
        <View style={[styles.stickyFooter, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          {saveButton}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  containerWide: { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '800' },
  card: { padding: spacing.lg, gap: spacing.sm },
  sectionLabel: { fontSize: 15, fontWeight: '700', marginTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm },
  label: { fontSize: 12 },
  input: { borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 15, minHeight: 44 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm, minHeight: 44 },
  button: { borderRadius: radii.md, padding: spacing.sm, alignItems: 'center', marginTop: spacing.md, minHeight: 44, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  stickyFooter: { padding: spacing.md, borderTopWidth: 1 },
});
