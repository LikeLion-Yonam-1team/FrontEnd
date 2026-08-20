import React from "react";
import { Stack } from "expo-router";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider, useThemeMode } from "../context/ThemeContext";
import { getColors } from "../lib/theme";

function ThemedStack() {
  const { mode } = useThemeMode();
  const c = getColors(mode);
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: c.surface },
        headerTintColor: c.text,
        headerTitleStyle: { fontWeight: "700" },
        contentStyle: { backgroundColor: c.background },
      }}
    >
      <Stack.Screen name="(auth)/login" options={{ headerShown: false }} />
      <Stack.Screen name="(auth)/signup" options={{ headerShown: false }} />
      <Stack.Screen name="(main)/projects/index" options={{ title: "프로젝트" }} />
      <Stack.Screen name="(main)/projects/[id]/index" options={{ title: "프로젝트 상세" }} />
      <Stack.Screen name="(main)/projects/[id]/members/add" options={{ title: "팀원 추가" }} />
      <Stack.Screen name="(main)/preferences/[projectId]" options={{ title: "근무 선호" }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <ThemedStack />
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
