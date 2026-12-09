import { CalendarPlus, Droplets, Zap } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components/common/SectionHeader';
import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';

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
        title="Aksi Cepat"
        subtitle="Kendali langsung kolam & jadwal"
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
          <Text style={styles.primaryLabel}>Beri Pakan</Text>
          <Text style={styles.primarySub}>Manual</Text>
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
          <Text style={styles.secondaryLabel}>Grafik Air</Text>
          <Text style={styles.secondarySub}>Riwayat</Text>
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
          <Text style={styles.secondaryLabel}>Jadwal</Text>
          <Text style={styles.secondarySub}>Otomasi</Text>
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
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 4,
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
    paddingVertical: 12,
    paddingHorizontal: 12,
    alignItems: 'center',
    gap: 4,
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
