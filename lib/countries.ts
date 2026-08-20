export const COUNTRY_OPTIONS = [
  { code: 'KR', name: '한국', nameEn: 'South Korea' },
  { code: 'US', name: '미국', nameEn: 'United States' },
  { code: 'FR', name: '프랑스', nameEn: 'France' },
  { code: 'IN', name: '인도', nameEn: 'India' },
  { code: 'JP', name: '일본', nameEn: 'Japan' },
  { code: 'DE', name: '독일', nameEn: 'Germany' },
  { code: 'BR', name: '브라질', nameEn: 'Brazil' },
  { code: 'GB', name: '영국', nameEn: 'United Kingdom' },
  { code: 'CN', name: '중국', nameEn: 'China' },
  { code: 'AU', name: '호주', nameEn: 'Australia' },
];

export const COUNTRY_FLAGS: Record<string, string> = {
  KR: '🇰🇷',
  US: '🇺🇸',
  FR: '🇫🇷',
  IN: '🇮🇳',
  JP: '🇯🇵',
  DE: '🇩🇪',
  BR: '🇧🇷',
  GB: '🇬🇧',
  CN: '🇨🇳',
  AU: '🇦🇺',
};

export function countryFlag(code: string | null | undefined): string {
  if (!code) return '🌐';
  return COUNTRY_FLAGS[code] ?? '🌐';
}

export function countryLabel(code: string | null | undefined, locale: 'ko' | 'en' = 'ko'): string {
  if (!code) return `${countryFlag(code)} ${locale === 'en' ? 'Unknown' : '알 수 없음'}`;
  const opt = COUNTRY_OPTIONS.find((c) => c.code === code);
  const name = opt ? (locale === 'en' ? opt.nameEn : opt.name) : code;
  return `${countryFlag(code)} ${name}`;
}

export function countryName(code: string, locale: 'ko' | 'en' = 'ko'): string {
  const opt = COUNTRY_OPTIONS.find((c) => c.code === code);
  return opt ? (locale === 'en' ? opt.nameEn : opt.name) : code;
}
