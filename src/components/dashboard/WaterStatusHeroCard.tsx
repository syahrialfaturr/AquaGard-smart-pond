import {
  AlertOctagon,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react-native';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, StatusColors } from '@/constants/colors';
import { ElevatedShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { WaterQualitySnapshot } from '@/types/sensor';

interface WaterStatusHeroCardProps {
  snapshot: WaterQualitySnapshot;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function WaterStatusHeroCard({
  snapshot,
  isRefreshing,
  onRefresh,
}: WaterStatusHeroCardProps) {
  const hasTelemetry = snapshot.lastUpdated !== 'No telemetry yet';
  const statusStyle = StatusColors[snapshot.overallStatus];

  const StatusIcon = !hasTelemetry
    ? WifiOff
    : snapshot.overallStatus === 'OPTIMAL'
      ? ShieldCheck
      : snapshot.overallStatus === 'WARNING'
        ? AlertTriangle
        : AlertOctagon;

  const headline = !hasTelemetry
    ? 'Menunggu Data ESP32'
    : snapshot.overallStatus === 'OPTIMAL'
      ? 'Kondisi Air Kolam Optimal'
      : snapshot.overallStatus === 'WARNING'
        ? 'Perlu Perhatian Kualitas Air'
        : 'Kualitas Air Berstatus Bahaya';

  const description = !hasTelemetry
    ? 'Pastikan ESP32 terhubung ke Wi-Fi dan broker MQTT, lalu tarik ke bawah untuk menyegarkan.'
    : snapshot.overallStatus === 'OPTIMAL'
      ? 'Semua parameter air berada dalam batas aman untuk jadwal pemberian pakan.'
      : snapshot.overallStatus === 'WARNING'
        ? 'Salah satu parameter mendekati ambang batas. Pantau kejernihan dan suhu air.'
        : 'Parameter air melewati batas aman. Auto-Hold Feeding menunda pakan otomatis.';

  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View
          style={[
            styles.statusPill,
            hasTelemetry
              ? {
                  backgroundColor: statusStyle.bg,
                  borderColor: statusStyle.border,
                }
              : {
                  backgroundColor: '#1E3A5F',
                  borderColor: 'rgba(255,255,255,0.18)',
                },
          ]}>
          <StatusIcon
            size={14}
            color={hasTelemetry ? statusStyle.color : Palette.textOnDarkMuted}
            strokeWidth={2.4}
          />
          <Text
            style={[
              styles.statusPillText,
              {
                color: hasTelemetry
                  ? statusStyle.color
                  : Palette.textOnDarkMuted,
              },
            ]}>
            {hasTelemetry ? statusStyle.label : 'MENUNGGU'}
          </Text>
        </View>

        <Pressable
          onPress={onRefresh}
          disabled={isRefreshing}
          style={({ pressed }) => [
            styles.refreshBtn,
            pressed && styles.refreshBtnPressed,
          ]}
          accessibilityLabel="Segarkan data telemetri">
          {isRefreshing ? (
            <ActivityIndicator size="small" color={Palette.electricCyan} />
          ) : (
            <RefreshCw size={17} color={Palette.electricCyan} strokeWidth={2.2} />
          )}
        </Pressable>
      </View>

      <Text style={styles.headline}>{headline}</Text>
      <Text style={styles.description}>{description}</Text>

      <View style={styles.footer}>
        {hasTelemetry ? (
          <View style={styles.miniMetrics}>
            <Text style={styles.miniMetricText}>
              {snapshot.temperature.toFixed(1)} °C
            </Text>
            <View style={styles.miniDivider} />
            <Text style={styles.miniMetricText}>
              {Math.round(snapshot.tds)} ppm
            </Text>
            <View style={styles.miniDivider} />
            <Text style={styles.miniMetricText}>
              {snapshot.turbidity.toFixed(1)} NTU
            </Text>
          </View>
        ) : (
          <Text style={styles.waitingHint}>Belum ada pembacaan sensor</Text>
        )}
        <Text style={styles.updatedText}>{snapshot.lastUpdated}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.primaryNavy,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    ...ElevatedShadow,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 11,
    fontFamily: FontFamily.bold,
    letterSpacing: 0.4,
  },
  refreshBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtnPressed: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  headline: {
    fontSize: 20,
    lineHeight: 28,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDark,
  },
  description: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FontFamily.regular,
    color: Palette.textOnDarkMuted,
  },
  footer: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  miniMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  miniMetricText: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    fontVariant: ['tabular-nums'],
    color: Palette.textOnDark,
  },
  miniDivider: {
    width: 1,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  waitingHint: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.textOnDarkMuted,
  },
  updatedText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.textOnDarkMuted,
  },
});
