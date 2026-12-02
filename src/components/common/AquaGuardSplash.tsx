import { LinearGradient } from 'expo-linear-gradient';
import * as SplashScreen from 'expo-splash-screen';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AquaGuardLogo } from '@/components/common/AquaGuardLogo';
import { Palette } from '@/constants/colors';
import { FontFamily } from '@/constants/theme';

interface AquaGuardSplashProps {
  ready: boolean;
}

export function AquaGuardSplash({ ready }: AquaGuardSplashProps) {
  const [visible, setVisible] = useState(true);
  const opacity = useSharedValue(1);
  const logoScale = useSharedValue(0.88);
  const logoOpacity = useSharedValue(0);
  const textOpacity = useSharedValue(0);

  useEffect(() => {
    logoScale.value = withTiming(1, {
      duration: 550,
      easing: Easing.out(Easing.cubic),
    });
    logoOpacity.value = withTiming(1, { duration: 450 });
    textOpacity.value = withDelay(
      180,
      withTiming(1, { duration: 450 })
    );
  }, [logoOpacity, logoScale, textOpacity]);

  useEffect(() => {
    if (!ready) return;

    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => {});
      opacity.value = withTiming(
        0,
        { duration: 420, easing: Easing.inOut(Easing.quad) },
        (finished) => {
          'worklet';
          if (finished) {
            scheduleOnRN(setVisible, false);
          }
        }
      );
    }, 950);

    return () => clearTimeout(timer);
  }, [ready, opacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  const captionStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
  }));

  if (!visible) return null;

  return (
    <Animated.View style={[styles.overlay, containerStyle]} pointerEvents="auto">
      <LinearGradient
        colors={[Palette.primaryNavyDark, Palette.primaryNavy, '#133C55']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}>
        {/* Ambient technical rings */}
        <View style={styles.ringOuter} />
        <View style={styles.ringInner} />

        <View style={styles.centerContent}>
          <Animated.View style={[styles.logoFrame, logoStyle]}>
            <AquaGuardLogo size={88} />
          </Animated.View>

          <Animated.View style={[styles.textBlock, captionStyle]}>
            <Text style={styles.brandName}>AquaGuard</Text>
            <View style={styles.dividerPill} />
            <Text style={styles.tagline}>Smart Pond Monitoring System</Text>
          </Animated.View>
        </View>

        <Animated.View style={[styles.footer, captionStyle]}>
          <View style={styles.dot} />
          <Text style={styles.footerText}>IoT Smart Aquaculture · Phase 1</Text>
        </Animated.View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringOuter: {
    position: 'absolute',
    width: 340,
    height: 340,
    borderRadius: 170,
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.14)',
  },
  ringInner: {
    position: 'absolute',
    width: 230,
    height: 230,
    borderRadius: 115,
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.24)',
    backgroundColor: 'rgba(0, 184, 217, 0.04)',
  },
  centerContent: {
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoFrame: {
    width: 116,
    height: 116,
    borderRadius: 32,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  textBlock: {
    alignItems: 'center',
  },
  brandName: {
    fontSize: 34,
    lineHeight: 40,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
    letterSpacing: -0.6,
  },
  dividerPill: {
    width: 44,
    height: 3,
    borderRadius: 2,
    backgroundColor: Palette.electricCyan,
    marginVertical: 12,
  },
  tagline: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: FontFamily.medium,
    color: Palette.textOnDarkMuted,
    letterSpacing: 0.4,
    textAlign: 'center',
  },
  footer: {
    position: 'absolute',
    bottom: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.electricCyan,
  },
  footerText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.textOnDarkMuted,
  },
});
