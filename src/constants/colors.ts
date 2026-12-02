/**
 * AquaGuard Smart Pond — Brand & Semantic Color System
 * Visual Identity: Deep Blue + Electric Cyan
 */
export const Palette = {
  // Primary Brand Colors
  primaryNavy: '#102A43',
  primaryNavyDark: '#0A1C2E',
  primaryNavyLight: '#1E3A5F',
  secondaryBlue: '#176B87',
  electricCyan: '#00B8D9',
  electricCyanDark: '#0097B2',
  lightCyan: '#E0F7FA',
  softCyanTint: '#F0FBFD',

  // Surfaces & Backgrounds
  background: '#F4F8FB',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FBFD',

  // Text
  primaryText: '#102A43',
  secondaryText: '#64748B',
  mutedText: '#94A3B8',
  textOnDark: '#FFFFFF',
  textOnDarkMuted: '#B8D4E3',

  // Borders & Dividers
  border: '#E2E8F0',
  borderSubtle: '#EDF2F7',

  // Semantic Colors
  successGreen: '#16A34A',
  successBg: '#DCFCE7',
  successBorder: '#BBF7D0',

  warningAmber: '#F59E0B',
  warningBg: '#FEF3C7',
  warningBorder: '#FDE68A',

  dangerRed: '#DC2626',
  dangerBg: '#FEE2E2',
  dangerBorder: '#FECACA',

  infoBlue: '#0284C7',
  infoBg: '#E0F2FE',
  infoBorder: '#BAE6FD',
} as const;

export type WaterStatusLevel = 'OPTIMAL' | 'WARNING' | 'DANGER';

export const StatusColors: Record<
  WaterStatusLevel,
  {
    color: string;
    bg: string;
    border: string;
    label: string;
  }
> = {
  OPTIMAL: {
    color: Palette.successGreen,
    bg: Palette.successBg,
    border: Palette.successBorder,
    label: 'OPTIMAL',
  },
  WARNING: {
    color: Palette.warningAmber,
    bg: Palette.warningBg,
    border: Palette.warningBorder,
    label: 'WARNING',
  },
  DANGER: {
    color: Palette.dangerRed,
    bg: Palette.dangerBg,
    border: Palette.dangerBorder,
    label: 'DANGER',
  },
};
