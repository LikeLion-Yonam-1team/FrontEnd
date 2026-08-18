import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useAppTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useLocale } from '../../context/LocaleContext';
import { Locale } from '../../lib/i18n';
import { api, ApiRequestError } from '../../lib/api';
import { ErrorView, FieldError, SuccessBanner } from '../../components/StateViews';
import { radii, spacing, ThemeMode, typography } from '../../lib/theme';
import { CONTENT_MAX_WIDTH, useBreakpoint } from '../../lib/responsive';
import { useToast } from '../../components/Toast';
import { Icon } from '../../components/Icon';

export default function SettingsScreen() {
  const { colors, mode, setMode } = useAppTheme();
  const { user, updateDisplayName } = useAuth();
  const { t, locale, setLocale } = useLocale();
  const { showToast } = useToast();
  const { isTabletUp } = useBreakpoint();

  const OPTIONS: { key: ThemeMode; label: string; icon: string }[] = [
    { key: 'light', label: t('settings.themeLight'), icon: '☀️' },
    { key: 'dark', label: t('settings.themeDark'), icon: '🌙' },
    { key: 'system', label: t('settings.themeSystem'), icon: '⚙️' },
  ];

  const LANGUAGE_OPTIONS: { key: Locale; label: string }[] = [
    { key: 'ko', label: t('settings.languageKorean') },
    { key: 'en', label: t('settings.languageEnglish') },
  ];
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [pending, setPending] = useState<ThemeMode | null>(null);

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [isSavingName, setIsSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSavingPassword, setIsSavingPassword] = useState(false);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<Record<string, string>>({});
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const onSelect = async (next: ThemeMode) => {
    setError(null);
    setSuccess(false);
    setPending(next);
    try {
      await setMode(next);
      setSuccess(true);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : t('settings.themeSaveFailed'));
    } finally {
      setPending(null);
    }
  };

  const onSelectLanguage = (next: Locale) => {
    setLocale(next);
  };

  const onSaveDisplayName = async () => {
    if (!displayName.trim()) {
      setNameError(t('settings.displayNameRequired'));
      return;
    }
    setNameError(null);
    setIsSavingName(true);
    try {
      await updateDisplayName(displayName.trim());
      showToast(t('settings.displayNameSaved'));
    } catch (err) {
      setNameError(err instanceof ApiRequestError ? err.message : t('settings.displayNameSaveFailed'));
    } finally {
      setIsSavingName(false);
    }
  };

  const onChangePassword = async () => {
    setPasswordError(null);
    setPasswordFieldErrors({});
    if (newPassword !== confirmPassword) {
      setPasswordFieldErrors({ confirmPassword: t('settings.passwordMismatch') });
      return;
    }
    setIsSavingPassword(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast(t('settings.passwordChanged'));
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fields) setPasswordFieldErrors(err.fields);
        else setPasswordError(err.message);
      } else {
        setPasswordError(t('settings.passwordChangeFailed'));
      }
    } finally {
      setIsSavingPassword(false);
    }
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.screenContainer}>
      <View style={[styles.inner, isTabletUp && styles.innerWide]}>
        <View style={styles.titleRow}>
          <Icon name="settings" size={22} color={colors.deepBlue} />
          <Text style={[typography.h1, { color: colors.text }]}>{t('settings.title')}</Text>
        </View>
        <Text style={[typography.body, { color: colors.textMuted }]}>{user?.email}</Text>

        {error ? <ErrorView message={error} /> : null}
        {success ? <SuccessBanner message={t('settings.themeSaved')} /> : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>{t('settings.themeSection')}</Text>
          {OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.optionRow,
                { backgroundColor: mode === opt.key ? colors.mintSoft : 'transparent', borderRadius: radii.md },
              ]}
              onPress={() => onSelect(opt.key)}
              disabled={pending !== null}
            >
              <Text style={styles.optionIcon}>{opt.icon}</Text>
              <Text style={[styles.optionLabel, { color: colors.text }]}>{opt.label}</Text>
              {mode === opt.key ? <Text style={{ color: colors.mint, fontWeight: '700' }}>✓</Text> : null}
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>{t('settings.languageSection')}</Text>
          {LANGUAGE_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.optionRow,
                { backgroundColor: locale === opt.key ? colors.mintSoft : 'transparent', borderRadius: radii.md },
              ]}
              onPress={() => onSelectLanguage(opt.key)}
            >
              <Text style={[styles.optionLabel, { color: colors.text }]}>{opt.label}</Text>
              {locale === opt.key ? <Text style={{ color: colors.mint, fontWeight: '700' }}>✓</Text> : null}
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>{t('settings.displayNameSection')}</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder={t('settings.displayNamePlaceholder')}
            placeholderTextColor={colors.textMuted}
            value={displayName}
            onChangeText={setDisplayName}
          />
          <FieldError message={nameError} />
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.deepBlue, opacity: isSavingName ? 0.7 : 1 }]}
            onPress={onSaveDisplayName}
            disabled={isSavingName}
          >
            <Text style={styles.buttonText}>{isSavingName ? t('settings.saving') : t('settings.save')}</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: radii.lg, borderWidth: 1, borderColor: colors.border }]}>
          <Text style={[typography.h2, { color: colors.text, marginBottom: spacing.xs }]}>{t('settings.passwordSection')}</Text>
          {passwordError ? <ErrorView message={passwordError} /> : null}
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder={t('settings.currentPasswordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={currentPassword}
            onChangeText={setCurrentPassword}
          />
          <FieldError message={passwordFieldErrors.currentPassword} />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder={t('settings.newPasswordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={newPassword}
            onChangeText={setNewPassword}
          />
          <FieldError message={passwordFieldErrors.newPassword} />
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            placeholder={t('settings.confirmPasswordPlaceholder')}
            placeholderTextColor={colors.textMuted}
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
          <FieldError message={passwordFieldErrors.confirmPassword} />
          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.coral, opacity: isSavingPassword ? 0.7 : 1 }]}
            onPress={onChangePassword}
            disabled={isSavingPassword}
          >
            <Text style={styles.buttonText}>{isSavingPassword ? t('settings.changingPassword') : t('settings.changePassword')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screenContainer: { alignItems: 'center' },
  inner: { width: '100%', padding: spacing.lg, gap: spacing.md },
  innerWide: { maxWidth: CONTENT_MAX_WIDTH },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  card: { padding: spacing.lg, gap: spacing.xs },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.sm, minHeight: 44 },
  optionIcon: { fontSize: 20 },
  optionLabel: { flex: 1, fontSize: 15, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: radii.sm, padding: spacing.sm, fontSize: 15, minHeight: 44 },
  button: { borderRadius: radii.sm, paddingVertical: spacing.sm, alignItems: 'center', minHeight: 44, justifyContent: 'center' },
  buttonText: { color: '#fff', fontWeight: '700' },
});
