import { ShieldAlert, ShieldCheck, ShieldOff } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { InterlockEvaluation } from '@/types/feeding';

interface SafetyInterlockCardProps {
  evaluation: InterlockEvaluation;
  onPressConfigure?: () => void;
}

export function SafetyInterlockCard({
  evaluation,
  onPressConfigure,
}: SafetyInterlockCardProps) {
  const isBlocked = evaluation.enabled && !evaluation.permitted;
  const isBypassed = !evaluation.enabled;

  const Icon = isBypassed
    ? ShieldOff
    : isBlocked
      ? ShieldAlert
      : ShieldCheck;

  const iconBg = isBypassed
    ? '#F1F5F9'
    : isBlocked
      ? Palette.dangerBg
      : Palette.successBg;

  const iconColor = isBypassed
    ? Palette.secondaryText
    : isBlocked
      ? Palette.dangerRed
      : Palette.successGreen;

  const badgeVariant = isBypassed
    ? 'WARNING'
    : isBlocked
      ? 'DANGER'
      : 'OPTIMAL';

  const badgeLabel = isBypassed
    ? 'DISABLED'
    : isBlocked
      ? 'FEEDING DELAYED'
      : 'ENABLED · SAFE';

  return (
    <View
      style={[
        styles.card,
        isBlocked && styles.cardBlocked,
      ]}>
      <View style={styles.headerRow}>
        <View style={styles.leftRow}>
          <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
            <Icon size={20} color={iconColor} strokeWidth={2.1} />
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.title}>Safety Interlock</Text>
            <Text style={styles.stateText}>{evaluation.stateLabel}</Text>
          </View>
        </View>

        <StatusBadge label={badgeLabel} variant={badgeVariant} compact showDot />
      </View>

      <Text style={styles.reason}>{evaluation.reason}</Text>

      <View style={styles.footerRow}>
        <Text style={styles.footnote}>
          Simulated ESP32 firmware protection check
        </Text>
        {onPressConfigure ? (
          <Pressable onPress={onPressConfigure} hitSlop={8}>
            <Text style={styles.linkText}>Configure</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    gap: 10,
    ...CardShadow,
  },
  cardBlocked: {
    borderColor: Palette.dangerBorder,
    backgroundColor: '#FFFBFB',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  stateText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  reason: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Palette.borderSubtle,
  },
  footnote: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  linkText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
});
