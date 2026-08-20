import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiRequestError } from '../../../../lib/api';
import { useAppTheme } from '../../../../context/ThemeContext';
import { useLocale } from '../../../../context/LocaleContext';
import { ErrorView, LoadingView } from '../../../../components/StateViews';
import { radii, spacing } from '../../../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../../lib/responsive';
import { confirmAction } from '../../../../lib/confirm';
import { useToast } from '../../../../components/Toast';

type SlotDraft = { id: string; label: string; utcHour: string };

export default function NewMeetingAnalysisScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { colors } = useAppTheme();
  const { t } = useLocale();
  const { isTabletUp } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [members, setMembers] = useState<any[] | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [slots, setSlots] = useState<SlotDraft[]>([{ id: 's1', label: t('meeting.new.defaultSlotLabel'), utcHour: '1' }]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuggesting, setIsSuggesting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getProject(projectId);
      setMembers(result.members);
      setSelectedIds(new Set(result.members.map((m: any) => m.user_id)));
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('meeting.new.loadFailed'));
    }
  }, [projectId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleMember = (userId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  const addSlot = () => {
    setSlots((prev) => [...prev, { id: `s${prev.length + 1}-${Date.now()}`, label: '', utcHour: '' }]);
  };

  const removeSlot = (id: string) => setSlots((prev) => prev.filter((s) => s.id !== id));

  const updateSlot = (id: string, field: 'label' | 'utcHour', value: string) => {
    setSlots((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const onSuggestSlots = async () => {
    if (!members || selectedIds.size === 0) {
      setError(t('meeting.new.participantsRequired'));
      return;
    }
    const runSuggest = async () => {
      setIsSuggesting(true);
      setError(null);
      try {
        const participants = members
          .filter((m) => selectedIds.has(m.user_id))
          .map((m) => ({ userId: m.user_id, displayName: m.email, countryCode: m.country_code }));
        const result = await api.suggestMeetingSlots(projectId, participants);
        setSlots(result.slots.map((s, idx) => ({ id: `suggested-${idx}-${Date.now()}`, label: s.label, utcHour: String(s.utcHour) })));
        showToast(t('meeting.new.suggestSuccess'));
      } catch (err) {
        showToast(err instanceof ApiRequestError ? err.message : t('meeting.new.suggestFailed'));
      } finally {
        setIsSuggesting(false);
      }
    };

    const hasCustomInput = slots.some((s) => s.label.trim() && s.label.trim() !== t('meeting.new.defaultSlotLabel'));
    if (hasCustomInput) {
      confirmAction(t('meeting.new.overwriteConfirmTitle'), t('meeting.new.overwriteConfirmMessage'), runSuggest, t('meeting.new.overwriteConfirmLabel'), t('common.cancel'));
    } else {
      await runSuggest();
    }
  };

  const onSubmit = async () => {
    setError(null);
    if (selectedIds.size === 0) {
      setError(t('meeting.new.participantsRequired'));
      return;
    }
    const parsedSlots = slots
      .filter((s) => s.label.trim() && s.utcHour.trim() !== '')
      .map((s) => ({ id: s.id, label: s.label.trim(), utcHour: Number(s.utcHour) }));
    if (parsedSlots.length === 0) {
      setError(t('meeting.new.slotsRequired'));
      return;
    }
    if (parsedSlots.some((s) => Number.isNaN(s.utcHour) || s.utcHour < 0 || s.utcHour > 23)) {
      setError(t('meeting.new.slotsInvalid'));
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await api.runMeetingAnalysis(projectId, parsedSlots, Array.from(selectedIds));
      router.replace(`/(main)/meeting/${projectId}/result?analysisId=${result.analysis.id}`);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('meeting.new.analyzeFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!members) return error ? <View style={{ flex: 1, padding: spacing.lg }}><ErrorView message={error} onRetry={load} /></View> : <LoadingView />;

  const submitButton = (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: colors.coral, opacity: isSubmitting ? 0.7 : 1 }]}
      onPress={onSubmit}
      disabled={isSubmitting}
    >
      <Text style={styles.buttonText}>{isSubmitting ? t('meeting.new.analyzing') : t('meeting.new.submit')}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.container, isTabletUp && styles.containerWide, !isTabletUp && { paddingBottom: spacing.xl * 2 }]}
      >
        <Text style={[styles.title, { color: colors.text }]}>{t('meeting.new.title')}</Text>
        <Text style={{ color: colors.textMuted }}>{t('meeting.new.subtitle')}</Text>

        {error ? <ErrorView message={error} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg }]}>
          <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('meeting.new.participants')}</Text>
          {members.map((m) => (
            <TouchableOpacity key={m.id} style={styles.checkRow} onPress={() => toggleMember(m.user_id)}>
              <View
                style={[
                  styles.checkbox,
                  { borderColor: colors.border, backgroundColor: selectedIds.has(m.user_id) ? colors.mint : 'transparent' },
                ]}
              />
              <Text style={{ color: colors.text }}>{m.email} · {m.country_code}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg }]}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionLabel, { color: colors.text }]}>{t('meeting.new.candidateSlots')}</Text>
            <TouchableOpacity
              onPress={onSuggestSlots}
              disabled={isSuggesting}
              style={[styles.suggestButton, { backgroundColor: colors.deepBlueSoft, opacity: isSuggesting ? 0.7 : 1 }]}
            >
              <Text style={{ color: colors.deepBlue, fontWeight: '700', fontSize: 13 }}>
                {isSuggesting ? t('meeting.new.suggesting') : t('meeting.new.autoSuggest')}
              </Text>
            </TouchableOpacity>
          </View>
          {slots.map((s) => (
            <View key={s.id} style={styles.slotRow}>
              <TextInput
                style={[styles.slotLabelInput, { borderColor: colors.border, color: colors.text }]}
                placeholder={t('meeting.new.slotLabelPlaceholder')}
                placeholderTextColor={colors.textMuted}
                value={s.label}
                onChangeText={(v) => updateSlot(s.id, 'label', v)}
              />
              <TextInput
                style={[styles.slotHourInput, { borderColor: colors.border, color: colors.text }]}
                placeholder={t('meeting.new.slotHourPlaceholder')}
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                maxLength={2}
                value={s.utcHour}
                onChangeText={(v) => updateSlot(s.id, 'utcHour', v)}
              />
              <TouchableOpacity onPress={() => removeSlot(s.id)} style={styles.tapTarget}>
                <Text style={{ color: colors.coral, fontWeight: '700' }}>{t('meeting.new.remove')}</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity onPress={addSlot} style={styles.tapTarget}>
            <Text style={{ color: colors.deepBlue, fontWeight: '700' }}>{t('meeting.new.addSlot')}</Text>
          </TouchableOpacity>
        </View>

        {isTabletUp ? submitButton : null}
      </ScrollView>

      {!isTabletUp ? (
        <View style={[styles.stickyFooter, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          {submitButton}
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
  sectionLabel: { fontSize: 15, fontWeight: '700' },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: spacing.xs },
  suggestButton: { borderRadius: radii.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, minHeight: 36, justifyContent: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.xs, minHeight: 44 },
  checkbox: { width: 20, height: 20, borderRadius: 6, borderWidth: 2 },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  slotLabelInput: { flex: 1, borderWidth: 1, borderRadius: radii.sm, padding: spacing.xs, fontSize: 14, minHeight: 44 },
  slotHourInput: { width: 56, borderWidth: 1, borderRadius: radii.sm, padding: spacing.xs, fontSize: 14, textAlign: 'center', minHeight: 44 },
  tapTarget: { minHeight: 44, justifyContent: 'center' },
  button: { borderRadius: radii.md, padding: spacing.sm, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  stickyFooter: { padding: spacing.md, borderTopWidth: 1 },
});
