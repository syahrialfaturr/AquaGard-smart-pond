import { CalendarPlus, Droplets, Zap } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components/common/SectionHeader';
import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';

interface QuickActionsRowProps {
  onFeedNow: () => void;
  onWaterQuality: () => void;
  onFeedingSchedule: () => void;
}

export function QuickActionsRow({
  onFeedNow,
  onWaterQuality,
  onFeedingSchedule,
}: QuickActionsRowProps) {
  return (
    <View>
      <SectionHeader
        title="Quick Actions"
        subtitle="Instant pond control & diagnostics"
      />
      <View style={styles.row}>
        <Pressable
          onPress={onFeedNow}
          style={({ pressed }) => [
            styles.primaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <View style={styles.primaryIconWrap}>
            <Zap size={20} color={Palette.primaryNavy} strokeWidth={2.2} />
          </View>
          <Text style={styles.primaryLabel}>Feed Now</Text>
          <Text style={styles.primarySub}>Simulate</Text>
        </Pressable>

        <Pressable
          onPress={onWaterQuality}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <View style={styles.secondaryIconWrap}>
            <Droplets size={20} color={Palette.secondaryBlue} strokeWidth={2.1} />
          </View>
          <Text style={styles.secondaryLabel}>Water Quality</Text>
          <Text style={styles.secondarySub}>Trends</Text>
        </Pressable>

        <Pressable
          onPress={onFeedingSchedule}
          style={({ pressed }) => [
            styles.secondaryBtn,
            pressed && styles.btnPressed,
          ]}>
          <View style={styles.secondaryIconWrap}>
            <CalendarPlus size={20} color={Palette.secondaryBlue} strokeWidth={2.1} />
          </View>
          <Text style={styles.secondaryLabel}>Schedule</Text>
          <Text style={styles.secondarySub}>Manage</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  primaryBtn: {
    flex: 1,
    backgroundColor: Palette.primaryNavy,
    borderRadius: Radii.lg,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 5,
    ...CardShadow,
  },
  primaryIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Palette.electricCyan,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  primaryLabel: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDark,
    textAlign: 'center',
  },
  primarySub: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.lightCyan,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 14,
    paddingHorizontal: 10,
    alignItems: 'center',
    gap: 5,
    ...CardShadow,
  },
  secondaryIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  secondaryLabel: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
    textAlign: 'center',
  },
  secondarySub: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  btnPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.92,
  },
});
