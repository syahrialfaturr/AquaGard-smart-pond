import { Bell, Cpu, Waves } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { getTimeGreeting } from '@/services/mockService';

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
  userName,
  pondName,
  esp32Status,
  mqttState = 'Disconnected',
  unreadCount,
  onPressNotifications,
}: DashboardHeaderProps) {
  const greeting = getTimeGreeting();
  const statusDotColor =
    esp32Status === 'Online'
      ? Palette.successGreen
      : esp32Status === 'Connecting'
        ? Palette.warningAmber
        : Palette.dangerRed;

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.greetingCol}>
          <Text style={styles.greetingText}>
            {greeting}, {userName}
          </Text>
          <View style={styles.pondRow}>
            <Waves size={17} color={Palette.electricCyan} strokeWidth={2.2} />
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
          accessibilityLabel="Open pond notifications">
          <Bell size={20} color={Palette.primaryNavy} strokeWidth={2} />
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
          <Cpu size={13} color={Palette.secondaryBlue} strokeWidth={2.1} />
          <Text style={styles.espText}>ESP32 DevKit V1 · {esp32Status}</Text>
        </View>
        <Text style={styles.modeTag}>MQTT: {mqttState}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  greetingCol: {
    flex: 1,
    gap: 3,
  },
  greetingText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  pondRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  pondName: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    letterSpacing: -0.3,
    flexShrink: 1,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...CardShadow,
  },
  bellPressed: {
    transform: [{ scale: 0.96 }],
    backgroundColor: Palette.surfaceElevated,
  },
  badge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: Palette.electricCyan,
    borderWidth: 1.5,
    borderColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: FontFamily.bold,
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
    gap: 6,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.electricCyan,
  },
  espText: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
  },
  modeTag: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
});
