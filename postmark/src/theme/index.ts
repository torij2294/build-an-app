import { Platform, TextStyle } from "react-native";

/**
 * Postmark Design Tokens — Crisp White, Deep Charcoal Monochrome & Liquid Glass
 * Strictly zero orange accents anywhere.
 */
export const colors = {
  // Midnight Globe Space
  spaceBg: "#050811",
  spaceMid: "#0B1428",
  spaceLight: "#14274A",

  // Pure White & Editorial Surfaces
  white: "#FFFFFF",
  surface: "#FFFFFF",
  surfaceSoft: "#F7F7F8",
  surfaceSubtle: "#EFEFF2",

  // Monochrome Ink Hierarchy
  ink: "#111113",
  inkSecondary: "#636368",
  inkMuted: "#96969C",
  inkInverse: "#FFFFFF",
  inkInverseSecondary: "rgba(255, 255, 255, 0.72)",
  inkInverseMuted: "rgba(255, 255, 255, 0.48)",

  // Hairlines & Borders
  hairline: "rgba(17, 17, 19, 0.08)",
  hairlineStrong: "rgba(17, 17, 19, 0.16)",
  hairlineInverse: "rgba(255, 255, 255, 0.22)",

  // Semantic Diff & Status (strictly no orange)
  diffAccept: "#246E4B",
  diffAcceptBg: "rgba(36, 110, 75, 0.12)",
  diffRemove: "#9A2B2B",
  diffRemoveBg: "rgba(196, 54, 54, 0.11)",
  syncActive: "#246E4B",

  // Glass Fallback Tints (when Liquid Glass or transparency is reduced)
  glassDarkFallback: "rgba(18, 22, 32, 0.82)",
  glassLightFallback: "rgba(255, 255, 255, 0.92)",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  card: 24,
  sheet: 32,
  pill: 9999,
} as const;

export const fonts = {
  serif: Platform.select({
    ios: "Georgia",
    android: "serif",
    default: "Georgia",
  }),
  sans: Platform.select({
    ios: "System",
    android: "sans-serif",
    default: "system-ui",
  }),
  mono: Platform.select({
    ios: "Menlo",
    android: "monospace",
    default: "monospace",
  }),
} as const;

export const typography = {
  masthead: {
    fontFamily: fonts.serif,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.6,
    color: colors.ink,
  },
  title: {
    fontFamily: fonts.serif,
    fontSize: 26,
    fontWeight: "700",
    letterSpacing: -0.4,
    color: colors.ink,
  },
  articleHeadline: {
    fontFamily: fonts.serif,
    fontSize: 19,
    fontWeight: "700",
    lineHeight: 24,
    color: colors.ink,
  },
  headline: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink,
  },
  body: {
    fontSize: 15,
    lineHeight: 23,
    fontWeight: "400",
    color: "#242428",
  },
  subhead: {
    fontSize: 13.5,
    lineHeight: 19,
    fontWeight: "400",
    color: colors.inkSecondary,
  },
  monoKicker: {
    fontFamily: fonts.mono,
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 1.1,
    textTransform: "uppercase",
    color: colors.inkSecondary,
  },
  caption: {
    fontSize: 12,
    fontWeight: "500",
    color: colors.inkMuted,
  },
} as const satisfies Record<string, TextStyle>;

export const shadows = {
  polaroid: "0 8px 20px rgba(17, 17, 19, 0.13)",
  card: "0 3px 12px rgba(17, 17, 19, 0.05)",
  dock: "0 12px 32px rgba(0, 0, 0, 0.24)",
  sheet: "0 -14px 36px rgba(0, 0, 0, 0.28)",
} as const;
