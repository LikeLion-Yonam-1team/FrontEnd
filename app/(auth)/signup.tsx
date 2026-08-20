import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { useAppTheme } from '../../context/ThemeContext';
import { useLocale } from '../../context/LocaleContext';
import { ApiRequestError } from '../../lib/api';
import { ErrorView, FieldError } from '../../components/StateViews';
import { radii, spacing } from '../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../lib/responsive';

export default function SignupScreen() {
  const { colors } = useAppTheme();
  const { signup } = useAuth();
  const { t } = useLocale();
  const { isTabletUp } = useBreakpoint();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async () => {
    setError(null);
    const nextFieldErrors: Record<string, string> = {};
    if (!email) nextFieldErrors.email = t('auth.signup.emailRequired');
    if (!password) nextFieldErrors.password = t('auth.signup.passwordRequired');
    else if (password.length < 8) nextFieldErrors.password = t('auth.signup.passwordTooShort');
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    setIsSubmitting(true);
    try {
      await signup(email, password);
      router.replace('/(main)/projects');
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setError(err.fields ? null : err.message);
        setFieldErrors(err.fields ?? {});
      } else {
        setError(t('auth.signup.failed'));
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={[styles.container, isTabletUp && styles.containerWide]}>
        <Text style={[styles.hero, { color: colors.mint }]}>{t('auth.signup.hero')}</Text>
        <Text style={[styles.title, { color: colors.text }]}>{t('auth.signup.title')}</Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>{t('auth.signup.subtitle')}</Text>

        {error ? <ErrorView message={error} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg }]}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>{t('auth.signup.emailLabel')}</Text>
          <TextInput
            style={[styles.input, { borderColor: fieldErrors.email ? colors.red : colors.border, color: colors.text }]}
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <FieldError message={fieldErrors.email} />

          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>{t('auth.signup.passwordLabel')}</Text>
          <TextInput
            style={[styles.input, { borderColor: fieldErrors.password ? colors.red : colors.border, color: colors.text }]}
            placeholder={t('auth.signup.passwordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <FieldError message={fieldErrors.password} />

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.mint, opacity: isSubmitting ? 0.7 : 1 }]}
            onPress={onSubmit}
            disabled={isSubmitting}
          >
            <Text style={styles.buttonText}>{isSubmitting ? t('auth.signup.submitting') : t('auth.signup.submit')}</Text>
          </TouchableOpacity>
        </View>

        <Link href="/(auth)/login" style={[styles.link, { color: colors.deepBlue }]}>
          {t('auth.signup.loginLink')}
        </Link>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: spacing.lg, justifyContent: 'center', gap: spacing.md },
  containerWide: { maxWidth: CONTENT_MAX_WIDTH, width: '100%', alignSelf: 'center' },
  hero: { fontSize: 48, textAlign: 'center' },
  title: { fontSize: 24, fontWeight: '800', textAlign: 'center' },
  subtitle: { fontSize: 14, textAlign: 'center', marginBottom: spacing.sm },
  card: { padding: spacing.lg, gap: spacing.xs, shadowOpacity: 0.08, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } },
  fieldLabel: { fontSize: 13, marginTop: spacing.xs },
  input: { borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 16, minHeight: 44 },
  button: { borderRadius: radii.md, padding: spacing.sm, alignItems: 'center', marginTop: spacing.sm, minHeight: 44, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { textAlign: 'center', fontSize: 14, fontWeight: '600', minHeight: 44, textAlignVertical: 'center', paddingVertical: spacing.xs },
});
