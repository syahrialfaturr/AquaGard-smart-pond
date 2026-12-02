import { Platform, ViewStyle } from 'react-native';
import { Palette } from './colors';

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 22,
  pill: 999,
} as const;

export const FontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semiBold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

export const Typography = {
  heroValue: {
    fontSize: 32,
    lineHeight: 38,
    fontFamily: FontFamily.bold,
    letterSpacing: -0.6,
  },
  metricValue: {
    fontSize: 26,
    lineHeight: 32,
    fontFamily: FontFamily.bold,
    letterSpacing: -0.4,
  },
  screenTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FontFamily.bold,
    letterSpacing: -0.3,
  },
  sectionTitle: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FontFamily.semiBold,
    letterSpacing: -0.1,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: FontFamily.semiBold,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamily.regular,
  },
  bodyMedium: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamily.medium,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamily.medium,
  },
  micro: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: FontFamily.semiBold,
    letterSpacing: 0.4,
  },
} as const;

export const CardShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: Palette.primaryNavy,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
  },
  android: {
    elevation: 2,
  },
  default: {
    boxShadow: '0px 4px 12px rgba(16, 42, 67, 0.06)',
  },
}) as ViewStyle;

export const ElevatedShadow: ViewStyle = Platform.select({
  ios: {
    shadowColor: Palette.primaryNavy,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
  },
  android: {
    elevation: 6,
  },
  default: {
    boxShadow: '0px 8px 20px rgba(16, 42, 67, 0.14)',
  },
}) as ViewStyle;
