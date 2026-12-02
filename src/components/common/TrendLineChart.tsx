import React, { useMemo, useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Line,
  LinearGradient as SvgGradient,
  Path,
  Stop,
} from 'react-native-svg';

import { Palette } from '@/constants/colors';
import { FontFamily, Radii } from '@/constants/theme';
import { HistoryPoint } from '@/types/sensor';

interface TrendLineChartProps {
  points: HistoryPoint[];
  unit: string;
  decimals?: number;
  lineColor?: string;
  thresholdValue?: number;
  thresholdLabel?: string;
  height?: number;
}

export function TrendLineChart({
  points,
  unit,
  decimals = 0,
  lineColor = Palette.electricCyan,
  thresholdValue,
  thresholdLabel,
  height = 176,
}: TrendLineChartProps) {
  const [chartWidth, setChartWidth] = useState(300);
  const [selectedIndex, setSelectedIndex] = useState<number>(
    Math.max(0, points.length - 1)
  );

  const handleLayout = (event: LayoutChangeEvent) => {
    const width = event.nativeEvent.layout.width;
    if (width > 0) {
      setChartWidth(width);
    }
  };

  const padding = { top: 20, right: 16, bottom: 28, left: 42 };
  const plotWidth = Math.max(100, chartWidth - padding.left - padding.right);
  const plotHeight = Math.max(60, height - padding.top - padding.bottom);

  const geometry = useMemo(() => {
    if (points.length === 0) return null;

    const allValues = points.map((p) => p.value);
    if (typeof thresholdValue === 'number') {
      allValues.push(thresholdValue);
    }

    const rawMin = Math.min(...allValues);
    const rawMax = Math.max(...allValues);
    const span = Math.max(rawMax - rawMin, decimals > 0 ? 1.5 : 8);
    const minVal = rawMin - span * 0.18;
    const maxVal = rawMax + span * 0.18;
    const range = Math.max(maxVal - minVal, 0.001);

    const coords = points.map((pt, idx) => {
      const x =
        points.length === 1
          ? padding.left + plotWidth / 2
          : padding.left + (idx / (points.length - 1)) * plotWidth;
      const y =
        padding.top + ((maxVal - pt.value) / range) * plotHeight;
      return { x, y, pt };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');

    const baselineY = padding.top + plotHeight;
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} L ${coords[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`
        : '';

    const thresholdY =
      typeof thresholdValue === 'number'
        ? padding.top + ((maxVal - thresholdValue) / range) * plotHeight
        : null;

    const yTicks = [
      maxVal,
      (maxVal + minVal) / 2,
      minVal,
    ].map((val) => ({
      value: val,
      y: padding.top + ((maxVal - val) / range) * plotHeight,
    }));

    return {
      coords,
      linePath,
      areaPath,
      thresholdY,
      yTicks,
    };
  }, [points, thresholdValue, decimals, plotWidth, plotHeight, padding.left, padding.top]);

  const safeIndex = Math.min(selectedIndex, Math.max(0, points.length - 1));
  const activePoint = points[safeIndex];

  if (!geometry || points.length === 0) {
    return (
      <View style={styles.emptyWrap}>
        <Text style={styles.emptyText}>No simulated points available</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper} onLayout={handleLayout}>
      {activePoint ? (
        <View style={styles.inspectorBar}>
          <Text style={styles.inspectorTime}>{activePoint.timestamp}</Text>
          <Text style={styles.inspectorValue}>
            {activePoint.value.toFixed(decimals)} {unit}
          </Text>
        </View>
      ) : null}

      <View style={{ height, position: 'relative' }}>
        <Svg width={chartWidth} height={height}>
          <Defs>
            <SvgGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={lineColor} stopOpacity={0.28} />
              <Stop offset="100%" stopColor={lineColor} stopOpacity={0.02} />
            </SvgGradient>
          </Defs>

          {/* Horizontal Grid Lines */}
          {geometry.yTicks.map((tick, idx) => (
            <Line
              key={`grid-${idx}`}
              x1={padding.left}
              y1={tick.y}
              x2={chartWidth - padding.right}
              y2={tick.y}
              stroke={Palette.border}
              strokeWidth={1}
              strokeDasharray={idx === 1 ? '4 4' : undefined}
            />
          ))}

          {/* Threshold reference line */}
          {geometry.thresholdY !== null ? (
            <Line
              x1={padding.left}
              y1={geometry.thresholdY}
              x2={chartWidth - padding.right}
              y2={geometry.thresholdY}
              stroke={Palette.warningAmber}
              strokeWidth={1.5}
              strokeDasharray="5 4"
            />
          ) : null}

          {/* Gradient Area */}
          {geometry.areaPath ? (
            <Path d={geometry.areaPath} fill="url(#areaFill)" />
          ) : null}

          {/* Line Path */}
          {geometry.linePath ? (
            <Path
              d={geometry.linePath}
              fill="none"
              stroke={lineColor}
              strokeWidth={2.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ) : null}

          {/* Data Points */}
          {geometry.coords.map((coord, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <React.Fragment key={`pt-${idx}`}>
                {isSelected ? (
                  <Circle
                    cx={coord.x}
                    cy={coord.y}
                    r={7.5}
                    fill={lineColor}
                    opacity={0.2}
                  />
                ) : null}
                <Circle
                  cx={coord.x}
                  cy={coord.y}
                  r={isSelected ? 4.5 : 3.2}
                  fill={isSelected ? Palette.primaryNavy : Palette.surface}
                  stroke={lineColor}
                  strokeWidth={2}
                />
              </React.Fragment>
            );
          })}
        </Svg>

        {/* Y-axis numeric labels */}
        {geometry.yTicks.map((tick, idx) => (
          <Text
            key={`ylabel-${idx}`}
            style={[styles.yLabel, { top: tick.y - 7 }]}
            numberOfLines={1}>
            {tick.value.toFixed(decimals)}
          </Text>
        ))}

        {/* Threshold badge */}
        {geometry.thresholdY !== null && thresholdLabel ? (
          <View
            style={[
              styles.thresholdTag,
              {
                top: Math.max(4, geometry.thresholdY - 18),
                right: padding.right,
              },
            ]}>
            <Text style={styles.thresholdTagText}>{thresholdLabel}</Text>
          </View>
        ) : null}

        {/* Touch targets for point inspection + X-axis labels */}
        {geometry.coords.map((coord, idx) => {
          const hitWidth = Math.max(28, plotWidth / points.length);
          return (
            <React.Fragment key={`touch-${idx}`}>
              <Pressable
                onPress={() => setSelectedIndex(idx)}
                style={[
                  styles.touchColumn,
                  {
                    left: coord.x - hitWidth / 2,
                    width: hitWidth,
                    height: height - 18,
                  },
                ]}
              />
              <Text
                style={[
                  styles.xLabel,
                  idx === safeIndex && styles.xLabelActive,
                  {
                    left: coord.x - 22,
                    top: height - 20,
                  },
                ]}
                numberOfLines={1}>
                {coord.pt.label}
              </Text>
            </React.Fragment>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inspectorBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.background,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  inspectorTime: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  inspectorValue: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
    color: Palette.primaryNavy,
  },
  yLabel: {
    position: 'absolute',
    left: 0,
    width: 36,
    textAlign: 'right',
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  xLabel: {
    position: 'absolute',
    width: 44,
    textAlign: 'center',
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  xLabelActive: {
    color: Palette.primaryNavy,
    fontFamily: FontFamily.semiBold,
  },
  touchColumn: {
    position: 'absolute',
    top: 0,
  },
  thresholdTag: {
    position: 'absolute',
    backgroundColor: Palette.warningBg,
    borderWidth: 1,
    borderColor: Palette.warningBorder,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  thresholdTagText: {
    fontSize: 9,
    fontFamily: FontFamily.semiBold,
    color: '#B45309',
  },
  emptyWrap: {
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
});
