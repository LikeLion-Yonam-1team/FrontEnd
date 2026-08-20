import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { LoadingView } from '../../components/StateViews';
import { useAppTheme } from '../../context/ThemeContext';
import { useLocale } from '../../context/LocaleContext';

export default function MainLayout() {
  const { token, isLoading } = useAuth();
  const { colors } = useAppTheme();
  const { t } = useLocale();
  if (isLoading) return <LoadingView />;
  if (!token) return <Redirect href="/(auth)/login" />;
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        headerShadowVisible: false,
        headerBackTitle: t('layout.back'),
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="projects/index" options={{ title: t('layout.projectsList') }} />
      <Stack.Screen name="projects/[id]/index" options={{ title: t('layout.projectDetail') }} />
      <Stack.Screen name="projects/[id]/members/add" options={{ title: t('layout.addMember') }} />
      <Stack.Screen name="preferences/[projectId]" options={{ title: t('layout.preferences') }} />
      <Stack.Screen name="meeting/[projectId]/new" options={{ title: t('layout.meetingNew') }} />
      <Stack.Screen name="meeting/[projectId]/result" options={{ title: t('layout.meetingResult') }} />
      <Stack.Screen name="message/[projectId]/new" options={{ title: t('layout.messageNew') }} />
      <Stack.Screen name="history/[projectId]" options={{ title: t('layout.history') }} />
      <Stack.Screen name="culture/index" options={{ title: t('layout.cultureIndex') }} />
      <Stack.Screen name="culture/[code]" options={{ title: t('layout.cultureDetail') }} />
      <Stack.Screen name="analytics/[projectId]" options={{ title: t('layout.analytics') }} />
      <Stack.Screen name="settings" options={{ title: t('layout.settings') }} />
    </Stack>
  );
}
