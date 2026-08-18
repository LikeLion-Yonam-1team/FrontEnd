import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiRequestError } from '../../../../lib/api';
import { useAppTheme } from '../../../../context/ThemeContext';
import { useLocale } from '../../../../context/LocaleContext';
import { ErrorView, FieldError, SuccessBanner } from '../../../../components/StateViews';
import { radii, riskColor, spacing, typography } from '../../../../lib/theme';
import { COUNTRY_OPTIONS, countryName } from '../../../../lib/countries';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../../lib/responsive';
import { copyToClipboard } from '../../../../lib/clipboard';
import { useToast } from '../../../../components/Toast';
import { Icon } from '../../../../components/Icon';

export default function NewMessageAnalysisScreen() {
  const { projectId } = useLocalSearchParams<{ projectId: string }>();
  const { colors, resolved } = useAppTheme();
  const { t, locale } = useLocale();
  const { isTabletUp } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const { showToast } = useToast();
  const [text, setText] = useState('');
  const [recipientCountry, setRecipientCountry] = useState('US');
  const [recipientRole, setRecipientRole] = useState<'admin' | 'member'>('member');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApplying, setIsApplying] = useState(false);
  const [analysis, setAnalysis] = useState<any | null>(null);
  const [usedFallback, setUsedFallback] = useState(false);
  const [decision, setDecision] = useState<'applied' | 'kept_original' | null>(null);

  const onAnalyze = async () => {
    setError(null);
    setDecision(null);
    if (!text.trim()) {
      setFieldErrors({ text: t('message.new.textRequired') });
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      const result = await api.runMessageAnalysis(projectId, text.trim(), recipientCountry, recipientRole);
      setAnalysis(result.analysis);
      setUsedFallback(result.usedFallbackNorm);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.fields ? null : err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setError(t('message.new.analyzeFailed'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const onDecide = async (status: 'applied' | 'kept_original') => {
    if (!analysis) return;
    setIsApplying(true);
    setError(null);
    try {
      const result = await api.applyMessageAnalysis(analysis.id, status);
      setAnalysis(result.analysis);
      setDecision(status);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('message.new.decideFailed'));
    } finally {
      setIsApplying(false);
    }
  };

  const level = analysis ? (analysis.risk_score >= 55 ? 'red' : analysis.risk_score >= 25 ? 'yellow' : 'green') : 'green';

  const onCopySummary = async () => {
    if (!analysis) return;
    const lines = [
      `${t('message.new.riskLabelPrefix')} ${analysis.risk_score}%`,
      t('message.new.issuesLabel'),
      ...(analysis.issues ?? []).map((issue: string) => `- ${issue}`),
      t('message.new.suggestionLabel'),
      analysis.suggested_text,
    ];
    const copied = await copyToClipboard(lines.join('\n'));
    showToast(copied ? t('message.new.copySuccess') : t('message.new.copyUnsupported'));
  };

  const analyzeButton = (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: colors.coral, opacity: isSubmitting ? 0.7 : 1 }]}
      onPress={onAnalyze}
      disabled={isSubmitting}
    >
      <Text style={styles.buttonText}>{isSubmitting ? t('message.new.analyzing') : t('message.new.analyze')}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.container, isTabletUp && styles.containerWide, !isTabletUp && { paddingBottom: spacing.xl * 2 }]}
      >
        <View style={styles.titleRow}>
          <Icon name="message" size={22} color={colors.coral} />
          <Text style={[typography.h1, { color: colors.text }]}>{t('message.new.title')}</Text>
        </View>
        <Text style={[typography.body, { color: colors.textMuted }]}>{t('message.new.subtitle')}</Text>

        {error ? <ErrorView message={error} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>{t('message.new.messageLabel')}</Text>
          <TextInput
            style={[styles.textarea, { borderColor: fieldErrors.text ? colors.red : colors.border, color: colors.text }]}
            multiline
            numberOfLines={4}
            placeholder={t('message.new.messagePlaceholder')}
            placeholderTextColor={colors.textMuted}
            value={text}
            onChangeText={setText}
          />
          <FieldError message={fieldErrors.text} />

          <Text style={[typography.caption, { color: colors.textMuted }]}>{t('message.new.recipientCountryLabel')}</Text>
          <View style={styles.wrapRow}>
            {COUNTRY_OPTIONS.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={[styles.pill, { backgroundColor: recipientCountry === c.code ? colors.deepBlue : colors.surfaceAlt }]}
                onPress={() => setRecipientCountry(c.code)}
              >
                <Text style={{ color: recipientCountry === c.code ? '#fff' : colors.text, fontWeight: '600' }}>{countryName(c.code, locale)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[typography.caption, { color: colors.textMuted }]}>{t('message.new.recipientRoleLabel')}</Text>
          <View style={styles.row}>
            {(['member', 'admin'] as const).map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.pill, { backgroundColor: recipientRole === r ? colors.mint : colors.surfaceAlt }]}
                onPress={() => setRecipientRole(r)}
              >
                <Text style={{ color: recipientRole === r ? '#fff' : colors.text, fontWeight: '600' }}>{r === 'admin' ? t('common.admin') : t('common.member')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {isTabletUp ? analyzeButton : null}
        </View>

        {analysis ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
            <View style={styles.riskRow}>
              <View style={[styles.dot, { backgroundColor: riskColor(resolved, level) }]} />
              <Text style={[styles.riskText, { color: colors.text }]}>{t('message.new.riskScore')} {analysis.risk_score}%</Text>
            </View>
            {usedFallback ? <Text style={{ color: colors.textMuted, fontSize: 12 }}>{t('message.new.fallbackNote')}</Text> : null}

            <Text style={[typography.h3, { color: colors.text }]}>{t('message.new.issuesHeader')}</Text>
            {(analysis.issues ?? []).map((issue: string, idx: number) => (
              <Text key={idx} style={{ color: colors.textMuted }}>· {issue}</Text>
            ))}

            <Text style={[typography.h3, { color: colors.text }]}>{t('message.new.suggestionHeader')}</Text>
            <View style={[styles.suggestionBox, { backgroundColor: colors.mintSoft, borderRadius: radii.md }]}>
              <Text style={{ color: colors.text }}>{analysis.suggested_text}</Text>
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>{analysis.rewrite_reason}</Text>

            <TouchableOpacity onPress={onCopySummary} style={[styles.copyButton, { backgroundColor: colors.surfaceAlt }]}>
              <Icon name="copy" size={13} color={colors.text} />
              <Text style={{ color: colors.text, fontWeight: '700', fontSize: 13 }}>{t('message.new.copySummary')}</Text>
            </TouchableOpacity>

            {decision ? (
              <SuccessBanner message={decision === 'applied' ? t('message.new.appliedMessage') : t('message.new.keptOriginalMessage')} />
            ) : (
              <View style={styles.row}>
                <TouchableOpacity
                  style={[styles.decisionButton, { backgroundColor: colors.mint, opacity: isApplying ? 0.7 : 1 }]}
                  onPress={() => onDecide('applied')}
                  disabled={isApplying}
                >
                  <Text style={styles.buttonText}>{t('message.new.applySuggestion')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.decisionButton, { backgroundColor: colors.deepBlue, opacity: isApplying ? 0.7 : 1 }]}
                  onPress={() => onDecide('kept_original')}
                  disabled={isApplying}
                >
                  <Text style={styles.buttonText}>{t('message.new.keepOriginal')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        ) : null}
      </ScrollView>

      {!isTabletUp ? (
        <View style={[styles.stickyFooter, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: Math.max(insets.bottom, spacing.sm) }]}>
          {analyzeButton}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: spacing.lg, gap: spacing.md },
  containerWide: { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { padding: spacing.lg, gap: spacing.sm },
  label: { fontSize: 13 },
  textarea: { borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 15, minHeight: 90, textAlignVertical: 'top' },
  row: { flexDirection: 'row', gap: spacing.xs },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: { borderRadius: radii.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, minHeight: 40, justifyContent: 'center' },
  button: { borderRadius: radii.md, padding: spacing.sm, alignItems: 'center', marginTop: spacing.sm, minHeight: 44, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  riskRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  dot: { width: 16, height: 16, borderRadius: 8 },
  riskText: { fontSize: 18, fontWeight: '800' },
  sectionLabel: { fontSize: 15, fontWeight: '700', marginTop: spacing.xs },
  suggestionBox: { padding: spacing.sm },
  copyButton: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: radii.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' },
  decisionButton: { flex: 1, borderRadius: radii.md, padding: spacing.sm, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  stickyFooter: { padding: spacing.md, borderTopWidth: 1 },
});
