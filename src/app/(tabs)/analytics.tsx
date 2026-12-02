import { BarChart3 } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { FeedingActivityChart } from '@/components/analytics/FeedingActivityChart';
import { ScreenContainer } from '@/components/common/ScreenContainer';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { SimulatedDataBanner } from '@/components/common/SimulatedDataBanner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { TrendLineChart } from '@/components/common/TrendLineChart';
import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { MOCK_FEEDING_ACTIVITY } from '@/data/mockAnalyticsData';
import { TIME_RANGE_LABELS } from '@/data/mockSensorData';
import { useFeeding } from '@/hooks/useFeeding';
import { useWaterQuality } from '@/hooks/useWaterQuality';
import { TimeRangeFilter } from '@/types/sensor';

const TIME_OPTIONS: { value: TimeRangeFilter; label: string }[] = [
  { value: '24h', label: TIME_RANGE_LABELS['24h'] },
  { value: '7d', label: TIME_RANGE_LABELS['7d'] },
  { value: '30d', label: TIME_RANGE_LABELS['30d'] },
];

export default function AnalyticsScreen() {
  const [range, setRange] = useState<TimeRangeFilter>('7d');
  const {
    scenario,
    thresholds,
    historyBySensor,
    refreshTelemetry,
    isRefreshing,
  } = useWaterQuality(range);
  const { history } = useFeeding();

  const feedingActivity = MOCK_FEEDING_ACTIVITY[range];

  const summaryMetrics = useMemo(() => {
    const tempAvg = historyBySensor.temperature.avg;
    const tdsAvg = historyBySensor.tds.avg;
    const turbAvg = historyBySensor.turbidity.avg;
    const totalCycles = feedingActivity.reduce(
      (sum, item) => sum + item.completedCount,
      0
    );
    return { tempAvg, tdsAvg, turbAvg, totalCycles };
  }, [historyBySensor, feedingActivity]);

  return (
    <ScreenContainer refreshing={isRefreshing} onRefresh={refreshTelemetry}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <BarChart3 size={20} color={Palette.primaryNavy} strokeWidth={2.2} />
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.title}>Analytics</Text>
            <Text style={styles.subtitle}>
              Historical water quality & feeding patterns
            </Text>
          </View>
        </View>
        <StatusBadge label="SIMULATED" variant="SIMULATED" compact />
      </View>

      <SimulatedDataBanner scenario={scenario} compact />

      <SegmentedControl
        options={TIME_OPTIONS}
        value={range}
        onChange={setRange}
      />

      {/* Summary KPI Row */}
      <View style={styles.kpiGrid}>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Avg Temp</Text>
          <Text style={styles.kpiValue}>
            {summaryMetrics.tempAvg.toFixed(1)} °C
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Avg TDS</Text>
          <Text style={styles.kpiValue}>
            {Math.round(summaryMetrics.tdsAvg)} ppm
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Avg Turb.</Text>
          <Text style={styles.kpiValue}>
            {Math.round(summaryMetrics.turbAvg)} NTU
          </Text>
        </View>
        <View style={styles.kpiCard}>
          <Text style={styles.kpiLabel}>Feedings</Text>
          <Text style={styles.kpiValue}>
            {summaryMetrics.totalCycles}
          </Text>
        </View>
      </View>

      {/* Temperature History */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.chartTitle}>Temperature History</Text>
            <Text style={styles.chartSub}>DS18B20 · {TIME_RANGE_LABELS[range]}</Text>
          </View>
          <Text style={styles.chartBadge}>
            Limit ≤ {thresholds.maxTemperature.toFixed(1)} °C
          </Text>
        </View>
        <TrendLineChart
          points={historyBySensor.temperature.points}
          unit="°C"
          decimals={1}
          lineColor={Palette.electricCyan}
          thresholdValue={thresholds.maxTemperature}
          thresholdLabel={`Max ${thresholds.maxTemperature.toFixed(1)}°C`}
        />
      </View>

      {/* TDS History */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.chartTitle}>TDS History</Text>
            <Text style={styles.chartSub}>TDS Sensor V1.0 · {TIME_RANGE_LABELS[range]}</Text>
          </View>
          <Text style={styles.chartBadge}>
            Limit ≤ {thresholds.maxTds} ppm
          </Text>
        </View>
        <TrendLineChart
          points={historyBySensor.tds.points}
          unit="ppm"
          decimals={0}
          lineColor={Palette.secondaryBlue}
          thresholdValue={thresholds.maxTds}
          thresholdLabel={`Max ${thresholds.maxTds} ppm`}
        />
      </View>

      {/* Turbidity History */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.chartTitle}>Turbidity History</Text>
            <Text style={styles.chartSub}>Turbidity Sensor · {TIME_RANGE_LABELS[range]}</Text>
          </View>
          <Text style={styles.chartBadge}>
            Limit ≤ {thresholds.maxTurbidity} NTU
          </Text>
        </View>
        <TrendLineChart
          points={historyBySensor.turbidity.points}
          unit="NTU"
          decimals={0}
          lineColor={Palette.infoBlue}
          thresholdValue={thresholds.maxTurbidity}
          thresholdLabel={`Max ${thresholds.maxTurbidity} NTU`}
        />
      </View>

      {/* Feeding Activity History */}
      <View style={styles.chartCard}>
        <View style={styles.chartHeader}>
          <View>
            <Text style={styles.chartTitle}>Feeding Activity History</Text>
            <Text style={styles.chartSub}>
              {history.length} total local log entries · {TIME_RANGE_LABELS[range]}
            </Text>
          </View>
          <Text style={styles.chartBadge}>MG996R Mock</Text>
        </View>
        <FeedingActivityChart data={feedingActivity} />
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
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingVertical: 11,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 3,
    ...CardShadow,
  },
  kpiLabel: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  kpiValue: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.primaryNavy,
  },
  chartCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...CardShadow,
  },
  chartHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chartTitle: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  chartSub: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    marginTop: 1,
  },
  chartBadge: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
    backgroundColor: Palette.softCyanTint,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: '#C4EEF5',
    overflow: 'hidden',
  },
});
