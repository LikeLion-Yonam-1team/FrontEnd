import { useWindowDimensions } from "react-native";

export const CONTENT_MAX_WIDTH = 680;
export const GRID_MAX_WIDTH = 1080;

export type Breakpoint = "mobile" | "tablet" | "desktop";

export interface BreakpointInfo {
  breakpoint: Breakpoint;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isTabletUp: boolean;
  width: number;
}

export function useBreakpoint(): BreakpointInfo {
  const { width } = useWindowDimensions();
  let breakpoint: Breakpoint = "mobile";
  if (width >= 1024) breakpoint = "desktop";
  else if (width >= 768) breakpoint = "tablet";

  return {
    breakpoint,
    isMobile: breakpoint === "mobile",
    isTablet: breakpoint === "tablet",
    isDesktop: breakpoint === "desktop",
    isTabletUp: breakpoint !== "mobile",
    width,
  };
}

export function gridColumns(breakpoint: Breakpoint): number {
  switch (breakpoint) {
    case "desktop":
      return 3;
    case "tablet":
      return 2;
    default:
      return 1;
  }
}
