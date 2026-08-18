import React from 'react';
import { Feather } from '@expo/vector-icons';

// Single semantic icon set for the app — thin wrapper over Feather (bundled with Expo,
// no new dependency) so every screen uses the same stroke weight/size instead of ad-hoc emoji.
const ICONS = {
  preferences: 'clock',
  meeting: 'users',
  message: 'message-circle',
  history: 'rotate-ccw',
  culture: 'globe',
  analytics: 'bar-chart-2',
  settings: 'settings',
  addMember: 'user-plus',
  delete: 'trash-2',
  copy: 'copy',
  activity: 'activity',
  calendar: 'calendar',
  chevronRight: 'chevron-right',
  check: 'check',
  download: 'download',
  archive: 'archive',
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color = '#000', style }: { name: IconName; size?: number; color?: string; style?: any }) {
  return <Feather name={ICONS[name]} size={size} color={color} style={style} />;
}
