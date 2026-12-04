/**
 * Smart Hisab design system tokens.
 *
 * The app is intentionally light-only for Phase 1 to keep the premium,
 * consistent fintech look described in the product spec. All styling is
 * StyleSheet-based and consumes these tokens.
 */
import { Platform, TextStyle } from 'react-native';

export const colors = {
  primary: '#087F5B',
  primaryDark: '#065F46',
  primarySoft: '#E6F2EC',

  background: '#F7F8F6',
  card: '#FFFFFF',

  text: '#17211D',
  textSecondary: '#7B8580',
  textInverse: '#FFFFFF',

  border: '#E8ECE9',

  positive: '#16A34A',
  positiveSoft: '#E4F6EA',
  negative: '#DC5A5A',
  negativeSoft: '#FBEAEA',
  warning: '#F59E0B',
  warningSoft: '#FDF1DD',

  overlay: 'rgba(23, 33, 29, 0.45)',
  skeleton: '#EDF0EE',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  pill: 999,
} as const;

const fontFamily = Platform.select({
  ios: {
    regular: 'System',
    rounded: 'System',
  },
  default: {
    regular: 'System',
    rounded: 'System',
  },
});

export const typography = {
  largeTitle: {
    fontSize: 34,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  heading: {
    fontSize: 18,
    fontWeight: '600',
  },
  body: {
    fontSize: 16,
    fontWeight: '500',
  },
  bodyRegular: {
    fontSize: 16,
    fontWeight: '400',
  },
  caption: {
    fontSize: 13,
    fontWeight: '500',
  },
  small: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  /** Large emphasised numbers used on the dashboard/summary cards. */
  amount: {
    fontSize: 32,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  amountSmall: {
    fontSize: 17,
    fontWeight: '700',
  },
} satisfies Record<string, TextStyle>;

export const shadows = {
  card: {
    shadowColor: '#0B2018',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  floating: {
    shadowColor: '#0B2018',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 18,
    elevation: 6,
  },
} as const;

export const theme = {
  colors,
  spacing,
  radius,
  typography,
  shadows,
  fontFamily,
} as const;

export type Theme = typeof theme;
