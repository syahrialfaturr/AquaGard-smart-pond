import { Tabs } from 'expo-router';
import React from 'react';

import { CustomTabBar } from '@/components/common/CustomTabBar';

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
        }}
      />
      <Tabs.Screen
        name="water-quality"
        options={{
          title: 'Water Quality',
        }}
      />
      <Tabs.Screen
        name="feeding"
        options={{
          title: 'Feeding Control',
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          title: 'Analytics',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
        }}
      />
    </Tabs>
  );
}
