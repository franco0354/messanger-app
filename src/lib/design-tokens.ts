/**
 * Design Tokens — Single source of truth for the Messenger UI visual system.
 *
 * Philosophy:
 * - Minimalism first: content (messages) over chrome.
 * - One calm accent color (Indigo) tuned for WCAG AA (>= 4.5:1) contrast in light & dark.
 * - Strictly 2 font weights (400 Regular, 600 Semibold) on Inter.
 * - 8pt spacing grid, soft radii (12 cards, 20 bubbles, full avatars/pills).
 * - Hairline 1px separators and subtle glass blur strictly on sticky headers & composer.
 */

export const APP_META = {
  name: "Chat App",
  tagline: "Calm, fast messaging for the people who matter.",
  iconStrokeWidth: 1.5,
} as const;

export const COLOR_TOKENS = {
  light: {
    // Surfaces
    bgCanvas: "#FAFAFA",
    bgSurface: "#FFFFFF",
    bgSurfaceSubtle: "#F2F3F5",
    bgSurfaceHover: "#ECEEF1",
    bgSurfaceActive: "#EEF1FF",
    bgBubbleIncoming: "#EFEFF2",
    bgGlass: "rgba(250, 250, 250, 0.80)",
    bgGlassSurface: "rgba(255, 255, 255, 0.82)",

    // Single Accent (Calm Indigo — #4862FA passes WCAG AA 4.77:1 with #FFFFFF)
    accent: "#4862FA",
    accentHover: "#3B55EB",
    accentSoft: "rgba(72, 98, 250, 0.10)",
    accentSoftHover: "rgba(72, 98, 250, 0.16)",
    accentText: "#3B55EB",
    accentForeground: "#FFFFFF",

    // Typography (WCAG AA+)
    textPrimary: "#111113",
    textSecondary: "#6B7280",
    textTertiary: "#9CA3AF",

    // Hairline borders
    borderHairline: "rgba(17, 17, 19, 0.07)",
    borderStrong: "rgba(17, 17, 19, 0.13)",

    // Semantic (used sparingly)
    statusOnline: "#10B981",
    statusDestructive: "#DC2626",
    statusDestructiveSoft: "rgba(220, 38, 38, 0.10)",
    statusWarning: "#D97706",
  },
  dark: {
    // Surfaces
    bgCanvas: "#0E0E10",
    bgSurface: "#141417",
    bgSurfaceSubtle: "#1C1C20",
    bgSurfaceHover: "#222227",
    bgSurfaceActive: "#1A1D2E",
    bgBubbleIncoming: "#1E1E23",
    bgGlass: "rgba(14, 14, 16, 0.80)",
    bgGlassSurface: "rgba(20, 20, 23, 0.82)",

    // Single Accent (Same Indigo family — #4862FA fill w/ white = 4.77:1; #758BFF text on #0E0E10 = 6.33:1)
    accent: "#4862FA",
    accentHover: "#5A72FF",
    accentSoft: "rgba(117, 139, 255, 0.14)",
    accentSoftHover: "rgba(117, 139, 255, 0.22)",
    accentText: "#758BFF",
    accentForeground: "#FFFFFF",

    // Typography (WCAG AA+)
    textPrimary: "#F4F4F6",
    textSecondary: "#9CA3AF",
    textTertiary: "#6B7280",

    // Hairline borders
    borderHairline: "rgba(255, 255, 255, 0.08)",
    borderStrong: "rgba(255, 255, 255, 0.15)",

    // Semantic
    statusOnline: "#10B981",
    statusDestructive: "#EF4444",
    statusDestructiveSoft: "rgba(239, 68, 68, 0.15)",
    statusWarning: "#F59E0B",
  },
} as const;

/** 8pt spacing grid (plus 4px micro step for tight bubble grouping) */
export const SPACING_TOKENS = {
  0: "0px",
  micro: "4px",
  1: "8px",
  2: "16px",
  3: "24px",
  4: "32px",
  5: "40px",
  6: "48px",
  7: "56px",
  8: "64px",
} as const;

export const RADIUS_TOKENS = {
  tail: "6px",
  card: "12px",
  bubble: "20px",
  sheet: "24px",
  full: "9999px",
} as const;

/** Strict type scale: 12 / 14 / 16 / 20 / 28 (+ 15px message body, lh 1.4) */
export const TYPOGRAPHY_TOKENS = {
  fontFamily: "var(--font-inter), Inter, -apple-system, BlinkMacSystemFont, sans-serif",
  weights: {
    regular: 400,
    semibold: 600,
  },
  scale: {
    xs: { size: "12px", lineHeight: "16px", letterSpacing: "0em" },
    sm: { size: "14px", lineHeight: "20px", letterSpacing: "0em" },
    message: { size: "15px", lineHeight: "1.4", letterSpacing: "-0.006em" },
    base: { size: "16px", lineHeight: "22px", letterSpacing: "-0.01em" },
    lg: { size: "20px", lineHeight: "26px", letterSpacing: "-0.018em" },
    xl: { size: "28px", lineHeight: "34px", letterSpacing: "-0.025em" },
  },
} as const;

export const SHADOW_TOKENS = {
  light: {
    subtle: "0 1px 2px rgba(17, 17, 19, 0.04)",
    float: "0 8px 24px -4px rgba(17, 17, 19, 0.09), 0 2px 6px -1px rgba(17, 17, 19, 0.04)",
    sheet: "0 16px 48px -8px rgba(17, 17, 19, 0.16)",
  },
  dark: {
    subtle: "0 1px 2px rgba(0, 0, 0, 0.25)",
    float: "0 10px 28px -4px rgba(0, 0, 0, 0.50), 0 2px 8px -1px rgba(0, 0, 0, 0.30)",
    sheet: "0 20px 56px -8px rgba(0, 0, 0, 0.65)",
  },
} as const;

export const MOTION_TOKENS = {
  duration: {
    fast: "150ms",
    normal: "200ms",
    slow: "250ms",
  },
  easing: {
    easeOut: "cubic-bezier(0.22, 1, 0.36, 1)",
    spring: "cubic-bezier(0.34, 1.4, 0.64, 1)",
    sheet: "cubic-bezier(0.32, 0.72, 0, 1)",
  },
} as const;

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";
