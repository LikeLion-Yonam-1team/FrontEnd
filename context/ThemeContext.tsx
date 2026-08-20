import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";
import { api } from "../lib/api";
import { ThemeMode } from "../lib/theme";

type ThemePreference = "light" | "dark" | "system";

interface ThemeContextValue {
  preference: ThemePreference;
  mode: ThemeMode;
  setPreference: (pref: ThemePreference) => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");

  useEffect(() => {
    api
      .get<{ theme: ThemePreference }>("/users/me/theme")
      .then((res) => setPreferenceState(res.theme))
      .catch(() => {
        // 저장된 설정이 없으면 system 기본값 유지
      });
  }, []);

  const mode: ThemeMode = useMemo(() => {
    if (preference === "system") return systemScheme === "dark" ? "dark" : "light";
    return preference;
  }, [preference, systemScheme]);

  async function setPreference(pref: ThemePreference) {
    setPreferenceState(pref);
    await api.patch("/users/me/theme", { theme: pref });
  }

  return (
    <ThemeContext.Provider value={{ preference, mode, setPreference }}>{children}</ThemeContext.Provider>
  );
}

export function useThemeMode() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useThemeMode must be used within ThemeProvider");
  return ctx;
}
