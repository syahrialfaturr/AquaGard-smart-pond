import { useLocalSearchParams } from 'expo-router';
import { Droplets } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { SimulatedDataBanner } from '@/components/common/SimulatedDataBanner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { WaterParameterCard } from '@/components/water-quality/WaterParameterCard';
import { Palette } from '@/constants/colors';
import { FontFamily, Spacing } from '@/constants/theme';
import { TIME_RANGE_LABELS } from '@/data/mockSensorData';
import { useWaterQuality } from '@/hooks/useWaterQuality';
import { SensorKey, TimeRangeFilter } from '@/types/sensor';

const TIME_OPTIONS: { value: TimeRangeFilter; label: string }[] = [
  { value: '24h', label: TIME_RANGE_LABELS['24h'] },
  { value: '7d', label: TIME_RANGE_LABELS['7d'] },
  { value: '30d', label: TIME_RANGE_LABELS['30d'] },
];

export default function WaterQualityScreen() {
  const { focus } = useLocalSearchParams<{ focus?: SensorKey }>();
  const [range, setRange] = useState<TimeRangeFilter>('24h');

  const {
    snapshot,
    readings,
    thresholds,
    scenario,
    setScenario,
    refreshTelemetry,
    isRefreshing,
    historyBySensor,
  } = useWaterQuality(range);

  const orderedReadings = useMemo(() => {
    if (!focus) return readings;
    const focused = readings.find((r) => r.key === focus);
    if (!focused) return readings;
    return [focused, ...readings.filter((r) => r.key !== focus)];
  }, [readings, focus]);

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={refreshTelemetry}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <Droplets size={20} color={Palette.primaryNavy} strokeWidth={2.2} />
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.title}>Water Quality</Text>
            <Text style={styles.subtitle}>
              Detailed sensor readings & historical trends
            </Text>
          </View>
        </View>
        <StatusBadge
          label={snapshot.overallStatus}
          variant={snapshot.overallStatus}
          showDot
        />
      </View>

      <SimulatedDataBanner
        scenario={scenario}
        onChangeScenario={setScenario}
      />

      <SegmentedControl
        options={TIME_OPTIONS}
        value={range}
        onChange={setRange}
      />

      <View style={styles.cardsList}>
        {orderedReadings.map((reading) => {
          const thresholdValue =
            reading.key === 'temperature'
              ? thresholds.maxTemperature
              : reading.key === 'tds'
                ? thresholds.maxTds
                : thresholds.maxTurbidity;

          const thresholdLabel =
            reading.key === 'temperature'
              ? `Max ${thresholds.maxTemperature.toFixed(1)} °C`
              : reading.key === 'tds'
                ? `Max ${thresholds.maxTds} ppm`
                : `Max ${thresholds.maxTurbidity} NTU`;

          return (
            <WaterParameterCard
              key={reading.key}
              reading={reading}
              series={historyBySensor[reading.key]}
              thresholdValue={thresholdValue}
              thresholdLabel={thresholdLabel}
              highlighted={focus === reading.key}
            />
          );
        })}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  cardsList: {
    gap: Spacing.lg,
  },
});
