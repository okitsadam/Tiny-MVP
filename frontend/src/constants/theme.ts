// Design tokens lifted from /app/design_guidelines.json so screens import them
// from a single source rather than peppering hex strings everywhere.

export const colors = {
  surface: "#F9F9F7",
  onSurface: "#1C1C1E",
  surfaceSecondary: "#FFFFFF",
  onSurfaceSecondary: "#1C1C1E",
  surfaceTertiary: "#F2F2F0",
  onSurfaceTertiary: "#3A3A3C",
  surfaceInverse: "#2C2C2E",
  onSurfaceInverse: "#FFFFFF",
  brand: "#4A6B53",
  brandPrimary: "#4A6B53",
  onBrandPrimary: "#FFFFFF",
  brandSecondary: "#E8F0E9",
  onBrandSecondary: "#2A3D2F",
  brandTertiary: "#F1F6F2",
  onBrandTertiary: "#4A6B53",
  success: "#34C759",
  warning: "#FF9500",
  error: "#FF3B30",
  info: "#8E8E93",
  border: "#E5E5EA",
  borderStrong: "#C7C7CC",
  divider: "#E5E5EA",
  muted: "#6B6B70",
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = {
  sm: 6,
  md: 12,
  lg: 20,
  pill: 999,
};

export const fontFamily = "PlusJakartaSans";

export const typography = {
  sm: 12,
  base: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
  display: 28,
};
