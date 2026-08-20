// Shared display-name fallback: show the chosen display name, or the email's
// local part (before @) when the user hasn't set one.
export function displayNameFor(user: { email: string; displayName?: string | null } | null | undefined): string {
  if (!user) return '';
  if (user.displayName && user.displayName.trim().length > 0) return user.displayName;
  return user.email.split('@')[0];
}

// Coarse "n분 전" / "n min ago" style relative time for activity feeds. Falls back to a locale
// date string once the gap is large enough that a relative label stops being useful.
export function relativeTime(iso: string, locale: 'ko' | 'en' = 'ko'): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return iso;
  const diffMs = Date.now() - then;
  const diffSec = Math.floor(diffMs / 1000);
  if (locale === 'en') {
    if (diffSec < 60) return 'just now';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHour = Math.floor(diffMin / 60);
    if (diffHour < 24) return `${diffHour}h ago`;
    const diffDay = Math.floor(diffHour / 24);
    if (diffDay < 30) return `${diffDay}d ago`;
    return new Date(iso).toLocaleDateString();
  }
  if (diffSec < 60) return '방금 전';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}분 전`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}시간 전`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 30) return `${diffDay}일 전`;
  return new Date(iso).toLocaleDateString();
}
