import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Palette, StatusColors, WaterStatusLevel } from '@/constants/colors';
import { FontFamily, Radii } from '@/constants/theme';

type BadgeVariant = WaterStatusLevel | 'INFO' | 'SIMULATED' | 'NEUTRAL';

interface StatusBadgeProps {
  label: string;
  variant?: BadgeVariant;
  showDot?: boolean;
  compact?: boolean;
  style?: ViewStyle;
}

export function StatusBadge({
  label,
  variant = 'NEUTRAL',
  showDot = false,
  compact = false,
  style,
}: StatusBadgeProps) {
  const colors = getBadgeColors(variant);

  return (
    <View
      style={[
        styles.badge,
        compact && styles.badgeCompact,
        {
          backgroundColor: colors.bg,
          borderColor: colors.border,
        },
        style,
      ]}>
      {showDot ? (
        <View style={[styles.dot, { backgroundColor: colors.color }]} />
      ) : null}
      <Text
        style={[
          styles.text,
          compact && styles.textCompact,
          { color: colors.color },
        ]}
        numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

function getBadgeColors(variant: BadgeVariant) {
  if (variant === 'OPTIMAL' || variant === 'WARNING' || variant === 'DANGER') {
    return StatusColors[variant];
  }
  if (variant === 'INFO') {
    return {
      color: Palette.infoBlue,
      bg: Palette.infoBg,
      border: Palette.infoBorder,
    };
  }
  if (variant === 'SIMULATED') {
    return {
      color: Palette.secondaryBlue,
      bg: Palette.lightCyan,
      border: '#B2EBF2',
    };
  }
  return {
    color: Palette.secondaryText,
    bg: '#F1F5F9',
    border: Palette.border,
  };
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeCompact: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  text: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: FontFamily.semiBold,
    letterSpacing: 0.4,
  },
  textCompact: {
    fontSize: 10,
    lineHeight: 13,
  },
});
