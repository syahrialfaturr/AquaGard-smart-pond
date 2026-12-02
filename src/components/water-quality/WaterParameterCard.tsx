import { Droplets, Thermometer, Waves } from 'lucide-react-native';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/components/common/StatusBadge';
import { TrendLineChart } from '@/components/common/TrendLineChart';
import { Palette, StatusColors } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import {
  SensorHistorySeries,
  SensorKey,
  SensorReading,
} from '@/types/sensor';

interface WaterParameterCardProps {
  reading: SensorReading;
  series: SensorHistorySeries;
  thresholdValue: number;
  thresholdLabel: string;
  highlighted?: boolean;
}

const ICONS: Record<
  SensorKey,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  temperature: Thermometer,
  tds: Droplets,
  turbidity: Waves,
};

const LINE_COLORS: Record<SensorKey, string> = {
  temperature: Palette.electricCyan,
  tds: Palette.secondaryBlue,
  turbidity: Palette.infoBlue,
};

export function WaterParameterCard({
  reading,
  series,
  thresholdValue,
  thresholdLabel,
  highlighted = false,
}: WaterParameterCardProps) {
  const Icon = ICONS[reading.key];
  const statusPalette = StatusColors[reading.status];
  const lineColor =
    reading.status === 'DANGER'
      ? Palette.dangerRed
      : reading.status === 'WARNING'
        ? Palette.warningAmber
        : LINE_COLORS[reading.key];

  return (
    <View style={[styles.card, highlighted && styles.cardHighlighted]}>
      <View style={styles.header}>
        <View style={styles.titleLeft}>
          <View
            style={[
              styles.iconBox,
              {
                backgroundColor:
                  reading.status === 'OPTIMAL'
                    ? Palette.lightCyan
                    : statusPalette.bg,
              },
            ]}>
            <Icon
              size={20}
              color={
                reading.status === 'OPTIMAL'
                  ? Palette.secondaryBlue
                  : statusPalette.color
              }
              strokeWidth={2.1}
            />
          </View>
          <View style={styles.nameCol}>
            <Text style={styles.label}>{reading.label}</Text>
            <Text style={styles.model}>{reading.sensorModel}</Text>
          </View>
        </View>

        <StatusBadge
          label={reading.status}
          variant={reading.status}
          compact
          showDot
        />
      </View>

      <View style={styles.readingRow}>
        <View style={styles.valueWrap}>
          <Text style={styles.bigValue}>
            {reading.value.toFixed(reading.decimals)}
          </Text>
          <Text style={styles.unit}>{reading.unit}</Text>
        </View>

        <View style={styles.thresholdPill}>
          <Text style={styles.thresholdCaption}>Safe Threshold</Text>
          <Text style={styles.thresholdValue}>{reading.safeRangeLabel}</Text>
        </View>
      </View>

      <Text style={styles.description}>{reading.description}</Text>

      <View style={styles.statsStrip}>
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>Min</Text>
          <Text style={styles.statVal}>
            {series.min.toFixed(reading.decimals)} {reading.unit}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>Average</Text>
          <Text style={styles.statVal}>
            {series.avg.toFixed(reading.decimals)} {reading.unit}
          </Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statCell}>
          <Text style={styles.statLabel}>Peak</Text>
          <Text style={styles.statVal}>
            {series.max.toFixed(reading.decimals)} {reading.unit}
          </Text>
        </View>
      </View>

      <TrendLineChart
        points={series.points}
        unit={reading.unit}
        decimals={reading.decimals}
        lineColor={lineColor}
        thresholdValue={thresholdValue}
        thresholdLabel={thresholdLabel}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...CardShadow,
  },
  cardHighlighted: {
    borderColor: Palette.electricCyan,
    borderWidth: 1.5,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleLeft: {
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
  nameCol: {
    flex: 1,
  },
  label: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  model: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  readingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  valueWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  bigValue: {
    fontSize: 32,
    lineHeight: 38,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    letterSpacing: -0.6,
  },
  unit: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  thresholdPill: {
    alignItems: 'flex-end',
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  thresholdCaption: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  thresholdValue: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
  },
  description: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  statsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Palette.background,
    borderRadius: Radii.md,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  statVal: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  statDivider: {
    width: 1,
    height: 22,
    backgroundColor: Palette.border,
  },
});
