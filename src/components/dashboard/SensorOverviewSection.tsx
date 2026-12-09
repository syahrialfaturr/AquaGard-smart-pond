import {
  Droplets,
  Package,
  Thermometer,
  Waves,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SectionHeader } from '@/components/common/SectionHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette, StatusColors } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { SensorKey, SensorReading } from '@/types/sensor';

interface SensorOverviewSectionProps {
  readings: SensorReading[];
  feedStockPct?: number;
  isLive?: boolean;
  onPressSensor: (key: SensorKey) => void;
  onPressFeedStock?: () => void;
}

const SENSOR_ICONS: Record<
  SensorKey,
  React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>
> = {
  temperature: Thermometer,
  tds: Droplets,
  turbidity: Waves,
};

const SENSOR_LABELS_ID: Record<SensorKey, string> = {
  temperature: 'Suhu Air',
  tds: 'Kadar TDS',
  turbidity: 'Kekeruhan',
};

export function SensorOverviewSection({
  readings,
  feedStockPct = 0,
  isLive = true,
  onPressSensor,
  onPressFeedStock,
}: SensorOverviewSectionProps) {
  const hasAnyValue =
    isLive ||
    readings.some((r) => r.value !== 0) ||
    feedStockPct > 0;

  const clampedStock = Math.max(0, Math.min(100, Math.round(feedStockPct)));
  const stockStatus =
    clampedStock <= 15 ? 'DANGER' : clampedStock <= 30 ? 'WARNING' : 'OPTIMAL';

  return (
    <View>
      <SectionHeader
        title="Ringkasan Sensor"
        subtitle="Pembacaan langsung dari ESP32"
      />

      <View style={styles.grid}>
        {readings.map((sensor) => {
          const Icon = SENSOR_ICONS[sensor.key];
          const isNormal = !hasAnyValue || sensor.status === 'OPTIMAL';

          return (
            <Pressable
              key={sensor.key}
              onPress={() => onPressSensor(sensor.key)}
              style={({ pressed }) => [
                styles.gridCard,
                pressed && styles.cardPressed,
              ]}>
              <View style={styles.cardTop}>
                <View
                  style={[
                    styles.iconBox,
                    {
                      backgroundColor: isNormal
                        ? Palette.lightCyan
                        : StatusColors[sensor.status].bg,
                    },
                  ]}>
                  <Icon
                    size={18}
                    color={
                      isNormal
                        ? Palette.secondaryBlue
                        : StatusColors[sensor.status].color
                    }
                    strokeWidth={2.1}
                  />
                </View>
                {hasAnyValue ? (
                  <StatusBadge
                    label={sensor.status}
                    variant={sensor.status}
                    compact
                  />
                ) : (
                  <StatusBadge label="--" variant="NEUTRAL" compact />
                )}
              </View>

              <View style={styles.valueRow}>
                <Text style={styles.valueText}>
                  {hasAnyValue ? sensor.value.toFixed(sensor.decimals) : '--'}
                </Text>
                <Text style={styles.unitText}>{sensor.unit}</Text>
              </View>

              <Text style={styles.sensorName} numberOfLines={1}>
                {SENSOR_LABELS_ID[sensor.key]}
              </Text>
              <Text style={styles.sensorModel} numberOfLines={1}>
                {sensor.safeRangeLabel}
              </Text>
            </Pressable>
          );
        })}

        {/* Stok Pakan Card (HC-SR04 Ultrasonic) */}
        <Pressable
          onPress={onPressFeedStock}
          style={({ pressed }) => [
            styles.gridCard,
            pressed && styles.cardPressed,
          ]}>
          <View style={styles.cardTop}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor:
                    !hasAnyValue || stockStatus === 'OPTIMAL'
                      ? Palette.lightCyan
                      : StatusColors[stockStatus].bg,
                },
              ]}>
              <Package
                size={18}
                color={
                  !hasAnyValue || stockStatus === 'OPTIMAL'
                    ? Palette.secondaryBlue
                    : StatusColors[stockStatus].color
                }
                strokeWidth={2.1}
              />
            </View>
            {hasAnyValue ? (
              <StatusBadge
                label={stockStatus}
                variant={stockStatus}
                compact
              />
            ) : (
              <StatusBadge label="--" variant="NEUTRAL" compact />
            )}
          </View>

          <View style={styles.valueRow}>
            <Text style={styles.valueText}>
              {hasAnyValue ? clampedStock : '--'}
            </Text>
            <Text style={styles.unitText}>%</Text>
          </View>

          <Text style={styles.sensorName} numberOfLines={1}>
            Stok Pakan
          </Text>
          <View style={styles.stockTrack}>
            <View
              style={[
                styles.stockFill,
                {
                  width: `${hasAnyValue ? clampedStock : 0}%`,
                  backgroundColor:
                    stockStatus === 'OPTIMAL'
                      ? Palette.electricCyan
                      : StatusColors[stockStatus].color,
                },
              ]}
            />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  gridCard: {
    width: '48.5%',
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 6,
  },
  cardPressed: {
    backgroundColor: Palette.surfaceElevated,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  valueText: {
    fontSize: 24,
    lineHeight: 28,
    fontFamily: FontFamily.semiBold,
    fontVariant: ['tabular-nums'],
    color: Palette.primaryText,
  },
  unitText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  sensorName: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  sensorModel: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  stockTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.borderSubtle,
    overflow: 'hidden',
    marginTop: 4,
  },
  stockFill: {
    height: '100%',
    borderRadius: 3,
  },
});
