import React, { createContext, useContext, useEffect, useMemo, useState, useCallback } from 'react';
import { api, setApiToken, setOnUnauthorized, ApiRequestError } from '../lib/api';
import { secureStorage } from '../lib/secureStorage';

type AuthUser = { id: string; email: string; themeMode: 'light' | 'dark' | 'system'; displayName?: string | null };

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  signup: (email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateThemeMode: (mode: 'light' | 'dark' | 'system') => Promise<void>;
  updateDisplayName: (displayName: string) => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const TOKEN_KEY = 'global-collab:token';
const USER_KEY = 'global-collab:user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          secureStorage.getItem(TOKEN_KEY),
          secureStorage.getItem(USER_KEY),
        ]);
        if (storedToken && storedUser) {
          setApiToken(storedToken);
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persist = useCallback(async (nextToken: string, nextUser: AuthUser) => {
    setApiToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    await secureStorage.setItem(TOKEN_KEY, nextToken);
    await secureStorage.setItem(USER_KEY, JSON.stringify(nextUser));
  }, []);

  const signup = useCallback(async (email: string, password: string) => {
    const result = await api.signup(email, password);
    await persist(result.token, result.user);
  }, [persist]);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api.login(email, password);
    await persist(result.token, result.user);
  }, [persist]);

  const logout = useCallback(async () => {
    setApiToken(null);
    setToken(null);
    setUser(null);
    await Promise.all([secureStorage.removeItem(TOKEN_KEY), secureStorage.removeItem(USER_KEY)]);
  }, []);

  // Server-side session expiry (expired/invalid JWT) surfaces as 401 on any request;
  // treat it the same as an explicit logout instead of leaving the app in a stuck state.
  useEffect(() => {
    setOnUnauthorized(() => {
      logout();
    });
    return () => setOnUnauthorized(null);
  }, [logout]);

  const updateThemeMode = useCallback(async (mode: 'light' | 'dark' | 'system') => {
    const result = await api.updateTheme(mode);
    setUser(result.user);
    await secureStorage.setItem(USER_KEY, JSON.stringify(result.user));
  }, []);

  const updateDisplayName = useCallback(async (displayName: string) => {
    const result = await api.updateProfile(displayName);
    setUser(result.user);
    await secureStorage.setItem(USER_KEY, JSON.stringify(result.user));
  }, []);

  const value = useMemo(
    () => ({ user, token, isLoading, signup, login, logout, updateThemeMode, updateDisplayName }),
    [user, token, isLoading, signup, login, logout, updateThemeMode, updateDisplayName]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { ApiRequestError };
