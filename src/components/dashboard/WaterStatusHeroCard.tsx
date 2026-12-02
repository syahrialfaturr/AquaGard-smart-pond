import { LinearGradient } from 'expo-linear-gradient';
import { RefreshCw, ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react-native';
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
  const statusStyle = StatusColors[snapshot.overallStatus];

  const StatusIcon =
    snapshot.overallStatus === 'OPTIMAL'
      ? ShieldCheck
      : snapshot.overallStatus === 'WARNING'
        ? AlertTriangle
        : AlertOctagon;

  return (
    <LinearGradient
      colors={[Palette.primaryNavyDark, Palette.primaryNavy, Palette.secondaryBlue]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.card}>
      {/* Decorative subtle cyan accent ring */}
      <View style={styles.decorativeGlow} />

      <View style={styles.headerRow}>
        <View>
          <Text style={styles.eyebrow}>OVERALL WATER QUALITY</Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusPill,
                {
                  backgroundColor: statusStyle.bg,
                  borderColor: statusStyle.border,
                },
              ]}>
              <StatusIcon size={14} color={statusStyle.color} strokeWidth={2.4} />
              <Text style={[styles.statusPillText, { color: statusStyle.color }]}>
                {statusStyle.label}
              </Text>
            </View>
            <View style={styles.simTag}>
              <Text style={styles.simTagText}>
                {snapshot.isSimulated ? 'SIMULATED' : 'LIVE TELEMETRY'}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={onRefresh}
          disabled={isRefreshing}
          style={({ pressed }) => [
            styles.refreshBtn,
            pressed && styles.refreshBtnPressed,
          ]}
          accessibilityLabel="Refresh simulated telemetry">
          {isRefreshing ? (
            <ActivityIndicator size="small" color={Palette.electricCyan} />
          ) : (
            <RefreshCw size={17} color={Palette.electricCyan} strokeWidth={2.2} />
          )}
        </Pressable>
      </View>

      <Text style={styles.headline}>{snapshot.statusHeadline}</Text>
      <Text style={styles.description}>{snapshot.statusDescription}</Text>

      <View style={styles.footer}>
        <View style={styles.miniMetrics}>
          <Text style={styles.miniMetricText}>
            {snapshot.temperature.toFixed(1)} °C
          </Text>
          <View style={styles.miniDivider} />
          <Text style={styles.miniMetricText}>{snapshot.tds} ppm</Text>
          <View style={styles.miniDivider} />
          <Text style={styles.miniMetricText}>{snapshot.turbidity} NTU</Text>
        </View>
        <Text style={styles.updatedText}>{snapshot.lastUpdated}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.28)',
    position: 'relative',
    ...ElevatedShadow,
  },
  decorativeGlow: {
    position: 'absolute',
    top: -48,
    right: -42,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(0, 184, 217, 0.14)',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  eyebrow: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDarkMuted,
    letterSpacing: 0.9,
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  statusPillText: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
    letterSpacing: 0.6,
  },
  simTag: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  simTagText: {
    fontSize: 10,
    fontFamily: FontFamily.semiBold,
    color: Palette.lightCyan,
    letterSpacing: 0.6,
  },
  refreshBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  refreshBtnPressed: {
    backgroundColor: 'rgba(0, 184, 217, 0.2)',
    transform: [{ scale: 0.95 }],
  },
  headline: {
    fontSize: 20,
    lineHeight: 26,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
    marginBottom: 6,
  },
  description: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FontFamily.regular,
    color: Palette.textOnDarkMuted,
    marginBottom: 16,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.12)',
  },
  miniMetrics: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  miniMetricText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.lightCyan,
  },
  miniDivider: {
    width: 1,
    height: 11,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  updatedText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.textOnDarkMuted,
  },
});
