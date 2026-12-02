import {
  ChevronRight,
  Droplets,
  Thermometer,
  TrendingDown,
  TrendingUp,
  Minus,
  Waves,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components/common/SectionHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette, StatusColors } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { SensorKey, SensorReading } from '@/types/sensor';

interface SensorOverviewSectionProps {
  readings: SensorReading[];
  onPressSensor: (key: SensorKey) => void;
}

const SENSOR_ICONS: Record<
  SensorKey,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  temperature: Thermometer,
  tds: Droplets,
  turbidity: Waves,
};

export function SensorOverviewSection({
  readings,
  onPressSensor,
}: SensorOverviewSectionProps) {
  return (
    <View>
      <SectionHeader
        title="Sensor Overview"
        subtitle="Simulated DS18B20, TDS V1.0 & Turbidity probes"
        rightElement={<StatusBadge label="3 ACTIVE" variant="SIMULATED" compact />}
      />

      <View style={styles.list}>
        {readings.map((sensor) => {
          const Icon = SENSOR_ICONS[sensor.key];
          const TrendIcon =
            sensor.trendDirection === 'up'
              ? TrendingUp
              : sensor.trendDirection === 'down'
                ? TrendingDown
                : Minus;

          const accentColor =
            sensor.status === 'OPTIMAL'
              ? Palette.electricCyan
              : StatusColors[sensor.status].color;

          return (
            <Pressable
              key={sensor.key}
              onPress={() => onPressSensor(sensor.key)}
              style={({ pressed }) => [
                styles.card,
                pressed && styles.cardPressed,
              ]}>
              <View style={styles.leftCol}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor:
                        sensor.status === 'OPTIMAL'
                          ? Palette.lightCyan
                          : StatusColors[sensor.status].bg,
                    },
                  ]}>
                  <Icon
                    size={22}
                    color={
                      sensor.status === 'OPTIMAL'
                        ? Palette.secondaryBlue
                        : StatusColors[sensor.status].color
                    }
                    strokeWidth={2.1}
                  />
                </View>

                <View style={styles.metaCol}>
                  <Text style={styles.sensorName}>{sensor.shortLabel}</Text>
                  <Text style={styles.sensorModel} numberOfLines={1}>
                    {sensor.sensorModel}
                  </Text>
                  <View style={styles.trendRow}>
                    <TrendIcon size={12} color={accentColor} strokeWidth={2.2} />
                    <Text style={styles.trendText}>{sensor.trendText}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.rightCol}>
                <View style={styles.valueRow}>
                  <Text style={styles.valueText}>
                    {sensor.value.toFixed(sensor.decimals)}
                  </Text>
                  <Text style={styles.unitText}>{sensor.unit}</Text>
                </View>

                <View style={styles.badgeRow}>
                  <StatusBadge
                    label={sensor.status}
                    variant={sensor.status}
                    compact
                    showDot
                  />
                  <ChevronRight size={15} color={Palette.mutedText} />
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.md,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    ...CardShadow,
  },
  cardPressed: {
    backgroundColor: Palette.surfaceElevated,
    transform: [{ scale: 0.99 }],
  },
  leftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    flex: 1,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaCol: {
    flex: 1,
    gap: 2,
  },
  sensorName: {
    fontSize: 15,
    lineHeight: 20,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  sensorModel: {
    fontSize: 11,
    lineHeight: 15,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  trendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 2,
  },
  trendText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  rightCol: {
    alignItems: 'flex-end',
    gap: 6,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  valueText: {
    fontSize: 25,
    lineHeight: 29,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    letterSpacing: -0.4,
  },
  unitText: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
});
