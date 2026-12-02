import { Cpu } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { SimulationScenario } from '@/types/sensor';

interface SimulatedDataBannerProps {
  scenario: SimulationScenario;
  onChangeScenario?: (next: SimulationScenario) => void;
  compact?: boolean;
}

const SCENARIO_OPTIONS: { key: SimulationScenario; label: string }[] = [
  { key: 'optimal', label: 'Optimal' },
  { key: 'warning', label: 'Warning' },
  { key: 'danger', label: 'Danger' },
];

export function SimulatedDataBanner({
  scenario,
  onChangeScenario,
  compact = false,
}: SimulatedDataBannerProps) {
  return (
    <View style={[styles.banner, compact && styles.bannerCompact]}>
      <View style={styles.topRow}>
        <View style={styles.iconBox}>
          <Cpu size={14} color={Palette.secondaryBlue} strokeWidth={2.1} />
        </View>
        <View style={styles.textCol}>
          <Text style={styles.title}>Local Simulation Mode · Mock Telemetry</Text>
          {!compact ? (
            <Text style={styles.desc}>
              Values simulate ESP32 DevKit V1 sensors before MQTT / Supabase integration.
            </Text>
          ) : null}
        </View>
      </View>

      {onChangeScenario ? (
        <View style={styles.scenarioRow}>
          <Text style={styles.scenarioCaption}>Test state:</Text>
          <View style={styles.chipsWrap}>
            {SCENARIO_OPTIONS.map((opt) => {
              const active = scenario === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  onPress={() => onChangeScenario(opt.key)}
                  style={({ pressed }) => [
                    styles.chip,
                    active && styles.chipActive,
                    pressed && styles.chipPressed,
                  ]}>
                  <Text
                    style={[
                      styles.chipText,
                      active && styles.chipTextActive,
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: Palette.softCyanTint,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: '#C4EEF5',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  bannerCompact: {
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBox: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  title: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
  },
  desc: {
    fontSize: 11,
    lineHeight: 15,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    marginTop: 1,
  },
  scenarioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(23, 107, 135, 0.1)',
  },
  scenarioCaption: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  chipsWrap: {
    flexDirection: 'row',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipActive: {
    backgroundColor: Palette.primaryNavy,
    borderColor: Palette.primaryNavy,
  },
  chipPressed: {
    opacity: 0.85,
  },
  chipText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  chipTextActive: {
    color: Palette.textOnDark,
    fontFamily: FontFamily.semiBold,
  },
});
