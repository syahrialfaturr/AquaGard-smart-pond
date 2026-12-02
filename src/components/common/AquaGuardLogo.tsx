import React from 'react';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop, Circle } from 'react-native-svg';

interface AquaGuardLogoProps {
  size?: number;
}

export function AquaGuardLogo({ size = 64 }: AquaGuardLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 80 80" fill="none">
      <Defs>
        <SvgGradient id="shieldGrad" x1="12" y1="8" x2="68" y2="72" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#176B87" />
          <Stop offset="100%" stopColor="#102A43" />
        </SvgGradient>
        <SvgGradient id="cyanGrad" x1="24" y1="20" x2="56" y2="62" gradientUnits="userSpaceOnUse">
          <Stop offset="0%" stopColor="#00E5FF" />
          <Stop offset="100%" stopColor="#00B8D9" />
        </SvgGradient>
      </Defs>

      {/* Outer precision shield */}
      <Path
        d="M40 6L14 16.5V37.5C14 55.2 25.1 70.6 40 75C54.9 70.6 66 55.2 66 37.5V16.5L40 6Z"
        fill="url(#shieldGrad)"
        stroke="#00B8D9"
        strokeWidth="2.2"
      />

      {/* Inner water droplet */}
      <Path
        d="M40 19C40 19 26.5 34.4 26.5 44.5C26.5 52 32.5 58 40 58C47.5 58 53.5 52 53.5 44.5C53.5 34.4 40 19 40 19Z"
        fill="url(#cyanGrad)"
      />

      {/* Smart wave pulse inside droplet */}
      <Path
        d="M30.5 45.5C33 43 35.5 43 38 45.5C40.5 48 43 48 45.5 45.5C47 44 48.3 43.7 49.5 44.2"
        stroke="#102A43"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Subtle sensor highlight */}
      <Circle cx="36" cy="34" r="2.2" fill="#E0F7FA" opacity={0.9} />
    </Svg>
  );
}
