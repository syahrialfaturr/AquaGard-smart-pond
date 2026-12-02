import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router';
import {
  CalendarClock,
  ClipboardList,
  LayoutDashboard,
  Settings,
} from 'lucide-react-native';
import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { FontFamily } from '@/constants/theme';

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

const TAB_CONFIG: Record<
  string,
  {
    label: string;
    Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  }
> = {
  index: { label: 'Beranda', Icon: LayoutDashboard },
  feeding: { label: 'Pakan', Icon: CalendarClock },
  manager: { label: 'Kolam', Icon: ClipboardList },
  settings: { label: 'Pengaturan', Icon: Settings },
};

export function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  const bottomPad = Math.max(insets.bottom, 10);

  return (
    <View style={[styles.wrapper, { paddingBottom: bottomPad }]}>
      <View style={styles.bar}>
        {state.routes
          .filter((route) => route.name in TAB_CONFIG)
          .map((route) => {
          const index = state.routes.findIndex((r) => r.key === route.key);
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] ?? {
            label: descriptors[route.key]?.options.title ?? route.name,
            Icon: LayoutDashboard,
          };
          const { Icon, label } = config;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              Haptics.selectionAsync().catch(() => {});
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && styles.tabPressed,
              ]}>
              <View style={[styles.topIndicator, isFocused && styles.topIndicatorActive]} />
              <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
                <Icon
                  size={20}
                  color={isFocused ? Palette.electricCyan : Palette.secondaryText}
                  strokeWidth={isFocused ? 2.3 : 1.8}
                />
              </View>
              <Text
                style={[styles.label, isFocused && styles.labelActive]}
                numberOfLines={1}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: Palette.surface,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 4,
    ...Platform.select({
      ios: {
        shadowColor: Palette.primaryNavy,
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 10,
      },
      default: {
        boxShadow: '0px -4px 12px rgba(16, 42, 67, 0.06)',
      },
    }),
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    minHeight: 54,
    position: 'relative',
  },
  tabPressed: {
    opacity: 0.75,
  },
  topIndicator: {
    position: 'absolute',
    top: -4,
    width: 24,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'transparent',
  },
  topIndicatorActive: {
    backgroundColor: Palette.electricCyan,
  },
  iconWrap: {
    width: 40,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  iconWrapActive: {
    backgroundColor: Palette.lightCyan,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  labelActive: {
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
  },
});
