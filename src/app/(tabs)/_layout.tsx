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
          title: 'Beranda',
        }}
      />
      <Tabs.Screen
        name="feeding"
        options={{
          title: 'Pakan',
        }}
      />
      <Tabs.Screen
        name="manager"
        options={{
          title: 'Kolam',
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Pengaturan',
        }}
      />
      <Tabs.Screen
        name="water-quality"
        options={{
          href: null,
          title: 'Kualitas Air',
        }}
      />
      <Tabs.Screen
        name="analytics"
        options={{
          href: null,
          title: 'Analitik',
        }}
      />
    </Tabs>
  );
}
