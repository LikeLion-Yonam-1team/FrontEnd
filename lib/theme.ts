export type ThemeMode = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

export const radii = { sm: 10, md: 16, lg: 24, xl: 32 };
export const spacing = { xs: 6, sm: 12, md: 20, lg: 28, xl: 40 };

// Shared type scale — screens should prefer these over ad-hoc fontSize numbers.
export const typography = {
  h1: { fontSize: 28, fontWeight: '800' as const, lineHeight: 36 },
  h2: { fontSize: 20, fontWeight: '700' as const, lineHeight: 27 },
  h3: { fontSize: 16, fontWeight: '700' as const, lineHeight: 22 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 22 },
  bodyStrong: { fontSize: 15, fontWeight: '700' as const, lineHeight: 22 },
  caption: { fontSize: 12, fontWeight: '600' as const, lineHeight: 16 },
  meta: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
};

const lightPalette = {
  background: '#F3EEE4',
  surface: '#FFFFFF',
  surfaceAlt: '#EDE6D8',
  border: '#DCD2C0',
  text: '#2B2621',
  textMuted: '#746A5D',
  coral: '#FF7A63',
  coralSoft: '#FFE3DC',
  deepBlue: '#1E3A5F',
  deepBlueSoft: '#DCE6F0',
  mint: '#3FBFA0',
  mintSoft: '#DBF3EC',
  green: '#3FBFA0',
  yellow: '#E8A93B',
  red: '#E8604C',
  shadow: 'rgba(43, 38, 33, 0.10)',
};

const darkPalette = {
  background: '#181613',
  surface: '#231F1B',
  surfaceAlt: '#2C2721',
  border: '#3A332B',
  text: '#F3EFE8',
  textMuted: '#B5AB9D',
  coral: '#FF8F7A',
  coralSoft: '#4A2C25',
  deepBlue: '#7DA3D0',
  deepBlueSoft: '#22344A',
  mint: '#5FD6B8',
  mintSoft: '#1F3D35',
  green: '#5FD6B8',
  yellow: '#F0BE63',
  red: '#F17E6B',
  shadow: 'rgba(0, 0, 0, 0.35)',
};

export const palettes: Record<ResolvedTheme, typeof lightPalette> = {
  light: lightPalette,
  dark: darkPalette,
};

export function shadowStyle(resolved: ResolvedTheme) {
  return {
    shadowColor: palettes[resolved].shadow,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 18,
    elevation: 5,
    borderWidth: 1,
    borderColor: palettes[resolved].border,
  };
}

// Lightweight card treatment (border only, no shadow) for dense lists/rows.
export function cardBorder(resolved: ResolvedTheme) {
  return { borderWidth: 1, borderColor: palettes[resolved].border };
}

export function riskColor(resolved: ResolvedTheme, level: 'green' | 'yellow' | 'red') {
  const p = palettes[resolved];
  return level === 'green' ? p.green : level === 'yellow' ? p.yellow : p.red;
}

const riskLabelByLocale: Record<'ko' | 'en', Record<'green' | 'yellow' | 'red', string>> = {
  ko: { green: '무난해요', yellow: '조율이 필요해요', red: '부담이 커요' },
  en: { green: 'Comfortable', yellow: 'Needs coordination', red: 'High burden' },
};

export function riskLabel(level: 'green' | 'yellow' | 'red', locale: 'ko' | 'en' = 'ko'): string {
  return riskLabelByLocale[locale][level];
}
