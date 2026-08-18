import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { palettes, ResolvedTheme, ThemeMode } from '../lib/theme';
import { useAuth } from './AuthContext';

type ThemeContextValue = {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  colors: (typeof palettes)['light'];
  setMode: (mode: ThemeMode) => Promise<void>;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const { user, updateThemeMode } = useAuth();

  const mode: ThemeMode = user?.themeMode ?? 'system';
  const resolved: ResolvedTheme = mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
  const colors = palettes[resolved];

  const value = useMemo(
    () => ({ mode, resolved, colors, setMode: updateThemeMode }),
    [mode, resolved, colors, updateThemeMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useAppTheme must be used within ThemeProvider');
  return ctx;
}
