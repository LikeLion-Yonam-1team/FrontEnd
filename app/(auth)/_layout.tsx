import React from 'react';
import { Redirect, Stack } from 'expo-router';
import { useAuth } from '../../context/AuthContext';
import { LoadingView } from '../../components/StateViews';

export default function AuthLayout() {
  const { token, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  if (token) return <Redirect href="/(main)/projects" />;
  return <Stack screenOptions={{ headerShown: false }} />;
}
