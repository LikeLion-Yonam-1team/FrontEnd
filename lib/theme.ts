// 공용 테마 토큰 — 오프화이트/코랄/딥블루/민트 + 다크모드
export type ThemeMode = "light" | "dark";

export const colors = {
  light: {
    background: "#FAF7F2", // 오프화이트
    surface: "#FFFFFF",
    text: "#1F2430",
    textMuted: "#6B7280",
    border: "#E9E4DC",
    coral: "#FF6F5E",
    deepBlue: "#274472",
    mint: "#3FBF9F",
    danger: "#D64545",
    warning: "#E0A72C",
    success: "#2FA86C",
  },
  dark: {
    background: "#14171F",
    surface: "#1E2230",
    text: "#F1EFEA",
    textMuted: "#9AA1AE",
    border: "#2C3140",
    coral: "#FF8A7A",
    deepBlue: "#6C8FC7",
    mint: "#5FD9BA",
    danger: "#F27878",
    warning: "#F0C15C",
    success: "#57C98C",
  },
};

export const radius = {
  sm: 8,
  md: 14,
  lg: 22,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export function shadow(mode: ThemeMode) {
  return {
    shadowColor: "#000",
    shadowOpacity: mode === "light" ? 0.06 : 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  };
}

export function getColors(mode: ThemeMode) {
  return colors[mode];
}
