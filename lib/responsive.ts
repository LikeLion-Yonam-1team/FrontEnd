import { useWindowDimensions } from 'react-native';

// Single breakpoint source of truth for the whole app (no CSS media queries on RN Web).
export type Breakpoint = 'mobile' | 'tablet' | 'desktop';

const TABLET_MIN = 768;
const DESKTOP_MIN = 1024;

export function useBreakpoint() {
  const { width } = useWindowDimensions();
  const breakpoint: Breakpoint = width >= DESKTOP_MIN ? 'desktop' : width >= TABLET_MIN ? 'tablet' : 'mobile';
  return {
    width,
    breakpoint,
    isMobile: breakpoint === 'mobile',
    isTablet: breakpoint === 'tablet',
    isDesktop: breakpoint === 'desktop',
    // tablet or desktop - useful for "not mobile" layout branches
    isTabletUp: breakpoint !== 'mobile',
  };
}

// Shared max-width for form/detail screens so content doesn't stretch edge-to-edge on desktop.
export const CONTENT_MAX_WIDTH = 680;
export const GRID_MAX_WIDTH = 1080;

export function gridColumns(breakpoint: Breakpoint): number {
  if (breakpoint === 'desktop') return 3;
  if (breakpoint === 'tablet') return 2;
  return 1;
}
