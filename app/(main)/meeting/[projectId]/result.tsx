import React, { useCallback, useState } from 'react';
import { Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';
import { api, ApiRequestError } from '../../../../lib/api';
import { useAppTheme } from '../../../../context/ThemeContext';
import { useLocale } from '../../../../context/LocaleContext';
import { ErrorView, LoadingView, SuccessBanner } from '../../../../components/StateViews';
import { radii, riskColor, riskLabel, spacing, typography } from '../../../../lib/theme';
import { CONTENT_MAX_WIDTH, GRID_MAX_WIDTH, useBreakpoint } from '../../../../lib/responsive';
import { copyToClipboard } from '../../../../lib/clipboard';
import { useToast } from '../../../../components/Toast';
import { Icon } from '../../../../components/Icon';

export default function MeetingResultScreen() {
  const { analysisId } = useLocalSearchParams<{ analysisId: string }>();
  const { colors, resolved } = useAppTheme();
  const { t, locale } = useLocale();
  const { isTabletUp } = useBreakpoint();
  const { showToast } = useToast();
  const [analysis, setAnalysis] = useState<any | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedSlotId, setExpandedSlotId] = useState<string | null>(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const result = await api.getMeetingAnalysis(analysisId);
      setAnalysis(result.analysis);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('meeting.result.loadFailed'));
    }
  }, [analysisId]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const onSelect = async (slot: any) => {
    setIsSelecting(true);
    setSuccess(false);
    setError(null);
    try {
      const result = await api.selectMeetingSlot(analysisId, { slotId: slot.slotId, label: slot.label });
      setAnalysis(result.analysis);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('meeting.result.selectFailed'));
    } finally {
      setIsSelecting(false);
    }
  };

  const onExportIcs = async () => {
    if (Platform.OS !== 'web') {
      showToast(t('meeting.result.webOnly'));
      return;
    }
    setIsExporting(true);
    try {
      const icsText = await api.exportMeetingIcs(analysisId);
      const blob = new Blob([icsText], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `meeting-${analysisId}.ics`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(err instanceof ApiRequestError ? err.message : t('meeting.result.icsExportFailed'));
    } finally {
      setIsExporting(false);
    }
  };

  const onCopySummary = async () => {
    if (!analysis) return;
    const results: any[] = analysis.results ?? [];
    const lines = [
      t('meeting.result.summaryTitle'),
      ...results.map((s) => `- ${s.label}: ${riskLabel(s.level as 'green' | 'yellow' | 'red', locale)} (${s.score})`),
    ];
    if (analysis.selected_slot) lines.push(`${t('meeting.result.finalSelectionLine')}: ${analysis.selected_slot.label}`);
    const copied = await copyToClipboard(lines.join('\n'));
    showToast(copied ? t('meeting.result.copySuccess') : t('meeting.result.copyUnsupported'));
  };

  if (error && !analysis) return <View style={{ flex: 1, padding: spacing.lg, backgroundColor: colors.background }}><ErrorView message={error} onRetry={load} /></View>;
  if (!analysis) return <LoadingView />;

  const results: any[] = analysis.results ?? [];
  const selectedSlotId = analysis.selected_slot?.slotId;
  const activeSlotId = expandedSlotId ?? (isTabletUp ? results[0]?.slotId ?? null : null);
  const activeSlot = results.find((s) => s.slotId === activeSlotId) ?? null;

  const DetailPanel = ({ slot }: { slot: any }) => {
    const isSelected = selectedSlotId === slot.slotId;
    return (
      <View style={styles.detailBox}>
        {slot.participantBreakdown.map((p: any) => (
          <View key={p.userId} style={[styles.participantBox, { borderTopColor: colors.border }]}>
            <Text style={[styles.participantName, { color: colors.text }]}>{p.displayName} ({p.countryCode ?? t('meeting.result.unregisteredCountry')}, {t('meeting.result.localHourLabel', { hour: p.localHour })})</Text>
            {p.reasons.map((r: string, idx: number) => (
              <Text key={idx} style={{ color: colors.textMuted, fontSize: 13 }}>· {r}</Text>
            ))}
          </View>
        ))}
        {isSelected ? (
          <View style={[styles.selectedTag, { backgroundColor: colors.deepBlueSoft }]}>
            <Text style={{ color: colors.deepBlue, fontWeight: '700' }}>{t('meeting.result.finalSelectedTag')}</Text>
          </View>
        ) : (
          <TouchableOpacity
            style={[styles.selectButton, { backgroundColor: colors.mint, opacity: isSelecting ? 0.7 : 1 }]}
            onPress={() => onSelect(slot)}
            disabled={isSelecting}
          >
            <Text style={styles.selectButtonText}>{t('meeting.result.selectThisSlot')}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const SlotRow = ({ slot }: { slot: any }) => {
    const isExpanded = expandedSlotId === slot.slotId;
    const isActive = isTabletUp ? activeSlotId === slot.slotId : isExpanded;
    const color = riskColor(resolved, slot.level);
    const isSelected = selectedSlotId === slot.slotId;
    return (
      <TouchableOpacity
        key={slot.slotId}
        style={[
          styles.slotCard,
          {
            backgroundColor: colors.surface,
            borderRadius: radii.lg,
            borderColor: isSelected ? colors.deepBlue : isActive ? colors.mint : colors.border,
            borderWidth: isSelected || isActive ? 2 : 1,
          },
        ]}
        onPress={() => setExpandedSlotId(isTabletUp ? slot.slotId : (isExpanded ? null : slot.slotId))}
      >
        <View style={styles.slotHeaderRow}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={[styles.slotLabel, { color: colors.text }]}>{slot.label}</Text>
          {slot.isRecommended ? (
            <View style={[styles.recommendedBadge, { backgroundColor: colors.mintSoft }]}>
              <Text style={[styles.recommendedText, { color: colors.mint }]}>{t('meeting.result.recommended')}</Text>
            </View>
          ) : null}
          <Text style={[styles.slotBadge, { color }]}>{riskLabel(slot.level as 'green' | 'yellow' | 'red', locale)} · {slot.score}</Text>
        </View>

        {!isTabletUp && isExpanded ? <DetailPanel slot={slot} /> : null}
      </TouchableOpacity>
    );
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.screenContainer}>
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <Text style={[typography.h1, { color: colors.text }]}>{t('meeting.result.title')}</Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>
          {t('meeting.result.subtitle')}
        </Text>

        {error ? <ErrorView message={error} /> : null}
        {success ? <SuccessBanner message={t('meeting.result.selectSuccess')} /> : null}

        <View style={styles.exportRow}>
          <TouchableOpacity onPress={onCopySummary} style={[styles.exportButton, { backgroundColor: colors.surfaceAlt }]}>
            <Icon name="copy" size={14} color={colors.text} />
            <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{t('meeting.result.copySummary')}</Text>
          </TouchableOpacity>
          {analysis.selected_slot ? (
            Platform.OS === 'web' ? (
              <TouchableOpacity
                onPress={onExportIcs}
                disabled={isExporting}
                style={[styles.exportButton, { backgroundColor: colors.deepBlueSoft, opacity: isExporting ? 0.7 : 1 }]}
              >
                <Icon name="download" size={14} color={colors.deepBlue} />
                <Text style={{ color: colors.deepBlue, fontWeight: '700', fontSize: 13 }}>
                  {isExporting ? t('meeting.result.downloading') : t('meeting.result.downloadIcs')}
                </Text>
              </TouchableOpacity>
            ) : (
              <Text style={{ color: colors.textMuted, fontSize: 12, alignSelf: 'center' }}>{t('meeting.result.icsWebOnly')}</Text>
            )
          ) : null}
        </View>

        {isTabletUp ? (
          <View style={styles.twoColRow}>
            <View style={styles.listCol}>
              {results.map((slot) => <SlotRow key={slot.slotId} slot={slot} />)}
            </View>
            <View style={[styles.detailCol, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
              {activeSlot ? (
                <>
                  <Text style={[styles.slotLabel, { color: colors.text, marginBottom: spacing.xs }]}>{activeSlot.label}</Text>
                  <DetailPanel slot={activeSlot} />
                </>
              ) : (
                <Text style={{ color: colors.textMuted }}>{t('meeting.result.selectDetailPrompt')}</Text>
              )}
            </View>
          </View>
        ) : (
          results.map((slot) => <SlotRow key={slot.slotId} slot={slot} />)
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: { alignItems: 'center' },
  inner: { width: '100%', padding: spacing.lg, gap: spacing.sm },
  innerWide: { maxWidth: GRID_MAX_WIDTH },
  title: { fontSize: 22, fontWeight: '800' },
  exportRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, alignItems: 'center' },
  exportButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radii.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, minHeight: 40, justifyContent: 'center' },
  twoColRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  listCol: { flex: 1, gap: spacing.sm, maxWidth: CONTENT_MAX_WIDTH / 1.4 },
  detailCol: { flex: 1, padding: spacing.lg, minHeight: 200 },
  slotCard: { padding: spacing.md, gap: spacing.xs },
  slotHeaderRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, minHeight: 44 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  slotLabel: { flex: 1, fontSize: 16, fontWeight: '700' },
  slotBadge: { fontSize: 13, fontWeight: '700' },
  recommendedBadge: { borderRadius: 999, paddingVertical: 3, paddingHorizontal: 8 },
  recommendedText: { fontSize: 11, fontWeight: '800' },
  detailBox: { gap: spacing.xs, marginTop: spacing.xs },
  participantBox: { borderTopWidth: 1, paddingTop: spacing.xs, gap: 2 },
  participantName: { fontWeight: '600', fontSize: 14 },
  selectedTag: { borderRadius: radii.sm, padding: spacing.xs, alignItems: 'center', marginTop: spacing.xs },
  selectButton: { borderRadius: radii.sm, padding: spacing.xs, alignItems: 'center', marginTop: spacing.xs, minHeight: 44, justifyContent: 'center' },
  selectButtonText: { color: '#fff', fontWeight: '700' },
});
