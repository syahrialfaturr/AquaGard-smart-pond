import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { Palette } from '@/constants/colors';
import { FontFamily, Spacing } from '@/constants/theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  rightElement?: React.ReactNode;
  style?: ViewStyle;
}

export function SectionHeader({
  title,
  subtitle,
  rightElement,
  style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.textWrap}>
        <Text style={styles.title}>{title}</Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
      {rightElement ? <View>{rightElement}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  textWrap: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
    letterSpacing: -0.1,
  },
  subtitle: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    marginTop: 2,
  },
});
