import React, { createContext, useContext, useEffect, useState } from "react";
import { router } from "expo-router";
import { api, setOnUnauthorized } from "../lib/api";
import { secureStorage, STORAGE_KEYS } from "../lib/secureStorage";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [storedToken, storedUser] = await Promise.all([
        secureStorage.getItem(STORAGE_KEYS.token),
        secureStorage.getItem(STORAGE_KEYS.user),
      ]);
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
      setIsLoading(false);
    })();

    setOnUnauthorized(() => {
      logout();
    });
  }, []);

  async function persistSession(nextToken: string, nextUser: AuthUser) {
    await Promise.all([
      secureStorage.setItem(STORAGE_KEYS.token, nextToken),
      secureStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser)),
    ]);
    setToken(nextToken);
    setUser(nextUser);
  }

  async function login(email: string, password: string) {
    const res = await api.post<{ token: string; user: AuthUser }>(
      "/auth/login",
      { email, password },
      { auth: false }
    );
    await persistSession(res.token, res.user);
  }

  async function signup(name: string, email: string, password: string) {
    const res = await api.post<{ token: string; user: AuthUser }>(
      "/auth/signup",
      { name, email, password },
      { auth: false }
    );
    await persistSession(res.token, res.user);
  }

  async function logout() {
    await Promise.all([
      secureStorage.removeItem(STORAGE_KEYS.token),
      secureStorage.removeItem(STORAGE_KEYS.user),
    ]);
    setToken(null);
    setUser(null);
    router.replace("/(auth)/login");
  }

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
