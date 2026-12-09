import { Bell, Cpu, Waves } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { Esp32ConnectionStatus, MqttConnectionState } from '@/types/device';

interface DashboardHeaderProps {
  userName: string;
  pondName: string;
  esp32Status: Esp32ConnectionStatus;
  mqttState?: MqttConnectionState;
  unreadCount: number;
  onPressNotifications: () => void;
}

export function DashboardHeader({
  pondName,
  esp32Status,
  mqttState = 'Disconnected',
  unreadCount,
  onPressNotifications,
}: DashboardHeaderProps) {
  const statusDotColor =
    esp32Status === 'Online'
      ? Palette.successGreen
      : esp32Status === 'Connecting'
        ? Palette.warningAmber
        : Palette.dangerRed;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.titleCol}>
          <Text style={styles.contextText}>Pemantauan Kolam</Text>
          <View style={styles.pondRow}>
            <Waves size={18} color={Palette.secondaryBlue} strokeWidth={1.8} />
            <Text style={styles.pondName} numberOfLines={1}>
              {pondName}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onPressNotifications}
          style={({ pressed }) => [
            styles.bellButton,
            pressed && styles.bellPressed,
          ]}
          accessibilityLabel="Buka notifikasi kolam">
          <Bell size={18} color={Palette.primaryNavy} strokeWidth={1.8} />
          {unreadCount > 0 ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {unreadCount > 9 ? '9+' : unreadCount}
              </Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      <View style={styles.deviceStrip}>
        <View style={styles.espPill}>
          <View style={[styles.onlineDot, { backgroundColor: statusDotColor }]} />
          <Cpu size={14} color={Palette.secondaryText} strokeWidth={1.8} />
          <Text style={styles.espText}>ESP32 DevKit V1 · {esp32Status}</Text>
        </View>
        <Text style={styles.modeTag}>MQTT: {mqttState}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  titleCol: {
    flex: 1,
    gap: 4,
  },
  contextText: {
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  pondRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pondName: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
    flexShrink: 1,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellPressed: {
    backgroundColor: Palette.surfaceElevated,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Palette.primaryNavy,
    borderWidth: 1.5,
    borderColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: FontFamily.semiBold,
    fontVariant: ['tabular-nums'],
    color: Palette.textOnDark,
  },
  deviceStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  espPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  espText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.primaryText,
  },
  modeTag: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
});
