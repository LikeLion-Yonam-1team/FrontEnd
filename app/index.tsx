import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '../context/AuthContext';
import { LoadingView } from '../components/StateViews';

export default function Index() {
  const { token, isLoading } = useAuth();
  if (isLoading) return <LoadingView />;
  return <Redirect href={token ? '/(main)/projects' : '/(auth)/login'} />;
}
