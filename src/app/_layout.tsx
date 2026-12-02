import '@/polyfills';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from '@expo-google-fonts/inter';
import { DefaultTheme, ThemeProvider, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AquaGuardSplash } from '@/components/common/AquaGuardSplash';
import { Palette } from '@/constants/colors';
import { AquaGuardProvider } from '@/context/AquaGuardContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

const AquaGuardTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Palette.electricCyan,
    background: Palette.background,
    card: Palette.surface,
    text: Palette.primaryText,
    border: Palette.border,
    notification: Palette.electricCyan,
  },
};

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  const isReady = fontsLoaded || Boolean(fontError);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={AquaGuardTheme}>
        <AquaGuardProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          </Stack>
          <AquaGuardSplash ready={isReady} />
        </AquaGuardProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
