import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, ApiRequestError } from '../../../../../lib/api';
import { useAppTheme } from '../../../../../context/ThemeContext';
import { useLocale } from '../../../../../context/LocaleContext';
import { ErrorView, FieldError, SuccessBanner } from '../../../../../components/StateViews';
import { radii, spacing } from '../../../../../lib/theme';
import { COUNTRY_OPTIONS, countryName } from '../../../../../lib/countries';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../../../../lib/responsive';

export default function AddMemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useAppTheme();
  const { t, locale } = useLocale();
  const { isTabletUp } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'admin' | 'member'>('member');
  const [countryCode, setCountryCode] = useState('KR');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async () => {
    setError(null);
    setSuccess(false);
    if (!email.trim()) {
      setFieldErrors({ email: t('projects.addMember.emailRequired') });
      return;
    }
    setFieldErrors({});
    setIsSubmitting(true);
    try {
      await api.addMember(id, email.trim(), role, countryCode);
      setSuccess(true);
      setEmail('');
      setTimeout(() => router.back(), 700);
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.fields ? null : err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setError(t('projects.addMember.addFailed'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const submitButton = (
    <TouchableOpacity
      style={[styles.button, { backgroundColor: colors.coral, opacity: isSubmitting ? 0.7 : 1 }]}
      onPress={onSubmit}
      disabled={isSubmitting}
    >
      <Text style={styles.buttonText}>{isSubmitting ? t('projects.addMember.submitting') : t('projects.addMember.submit')}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[styles.container, isTabletUp && styles.containerWide, !isTabletUp && { paddingBottom: spacing.xl * 2 }]}
      >
        <Text style={[styles.title, { color: colors.text }]}>{t('projects.addMember.title')}</Text>
        <Text style={{ color: colors.textMuted }}>{t('projects.addMember.subtitle')}</Text>

        {error ? <ErrorView message={error} /> : null}
        {success ? <SuccessBanner message={t('projects.addMember.addSuccess')} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg }]}>
          <Text style={[styles.label, { color: colors.textMuted }]}>{t('projects.addMember.emailLabel')}</Text>
          <TextInput
            style={[styles.input, { borderColor: fieldErrors.email ? colors.red : colors.border, color: colors.text }]}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="teammate@example.com"
            placeholderTextColor={colors.textMuted}
          />
          <FieldError message={fieldErrors.email} />

          <Text style={[styles.label, { color: colors.textMuted }]}>{t('projects.addMember.roleLabel')}</Text>
          <View style={styles.row}>
            {(['member', 'admin'] as const).map((r) => (
              <TouchableOpacity
                key={r}
                style={[styles.pill, { backgroundColor: role === r ? colors.deepBlue : colors.surfaceAlt }]}
                onPress={() => setRole(r)}
              >
                <Text style={{ color: role === r ? '#fff' : colors.text, fontWeight: '600' }}>{r === 'admin' ? t('common.admin') : t('common.member')}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textMuted }]}>{t('projects.addMember.countryLabel')}</Text>
          <View style={styles.wrapRow}>
            {COUNTRY_OPTIONS.map((c) => (
              <TouchableOpacity
                key={c.code}
                style={[styles.pill, { backgroundColor: countryCode === c.code ? colors.mint : colors.surfaceAlt }]}
                onPress={() => setCountryCode(c.code)}
              >
                <Text style={{ color: countryCode === c.code ? '#fff' : colors.text, fontWeight: '600' }}>{countryName(c.code, locale)}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {isTabletUp ? submitButton : null}
        </View>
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
  label: { fontSize: 13, marginTop: spacing.xs },
  input: { borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 15, minHeight: 44 },
  row: { flexDirection: 'row', gap: spacing.xs },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  pill: { borderRadius: radii.sm, paddingVertical: spacing.xs, paddingHorizontal: spacing.sm, minHeight: 40, justifyContent: 'center' },
  button: { borderRadius: radii.md, padding: spacing.sm, alignItems: 'center', marginTop: spacing.sm, minHeight: 44, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
  stickyFooter: { padding: spacing.md, borderTopWidth: 1 },
});
