import React, { useState } from 'react';
import { LayoutChangeEvent, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';

import { Palette } from '@/constants/colors';
import { FontFamily, Radii } from '@/constants/theme';
import { FeedingActivityPoint } from '@/data/mockAnalyticsData';

interface FeedingActivityChartProps {
  data: FeedingActivityPoint[];
  height?: number;
}

export function FeedingActivityChart({
  data,
  height = 176,
}: FeedingActivityChartProps) {
  const [chartWidth, setChartWidth] = useState(300);
  const [selectedIdx, setSelectedIdx] = useState(Math.max(0, data.length - 1));

  const onLayout = (e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    if (w > 0) setChartWidth(w);
  };

  const padding = { top: 16, right: 12, bottom: 28, left: 28 };
  const plotWidth = Math.max(100, chartWidth - padding.left - padding.right);
  const plotHeight = Math.max(60, height - padding.top - padding.bottom);

  const maxTotal = Math.max(
    2,
    ...data.map((d) => d.completedCount + d.delayedCount)
  );

  const safeIdx = Math.min(selectedIdx, Math.max(0, data.length - 1));
  const selectedItem = data[safeIdx];
  const slotWidth = plotWidth / Math.max(1, data.length);
  const barWidth = Math.min(26, Math.max(12, slotWidth * 0.48));

  return (
    <View style={styles.wrapper} onLayout={onLayout}>
      {selectedItem ? (
        <View style={styles.legendRow}>
          <View style={styles.legendGroup}>
            <View style={[styles.swatch, { backgroundColor: Palette.electricCyan }]} />
            <Text style={styles.legendText}>Simulated</Text>
            <View
              style={[
                styles.swatch,
                { backgroundColor: Palette.warningAmber, marginLeft: 8 },
              ]}
            />
            <Text style={styles.legendText}>Delayed</Text>
          </View>
          <Text style={styles.detailText} numberOfLines={1}>
            {selectedItem.label}: {selectedItem.detail}
          </Text>
        </View>
      ) : null}

      <View style={{ height, position: 'relative' }}>
        <Svg width={chartWidth} height={height}>
          {[0, 0.5, 1].map((ratio, idx) => {
            const y = padding.top + plotHeight * ratio;
            return (
              <Line
                key={`bgrid-${idx}`}
                x1={padding.left}
                y1={y}
                x2={chartWidth - padding.right}
                y2={y}
                stroke={Palette.border}
                strokeWidth={1}
              />
            );
          })}

          {data.map((item, idx) => {
            const xCenter = padding.left + slotWidth * idx + slotWidth / 2;
            const barX = xCenter - barWidth / 2;
            const completedH = (item.completedCount / maxTotal) * plotHeight;
            const delayedH = (item.delayedCount / maxTotal) * plotHeight;
            const baseBottom = padding.top + plotHeight;
            const completedY = baseBottom - completedH;
            const delayedY = completedY - delayedH;

            return (
              <React.Fragment key={`bar-${item.label}`}>
                {completedH > 0 ? (
                  <Rect
                    x={barX}
                    y={completedY}
                    width={barWidth}
                    height={completedH}
                    rx={4}
                    fill={
                      idx === safeIdx
                        ? Palette.primaryNavy
                        : Palette.electricCyan
                    }
                  />
                ) : (
                  <Rect
                    x={barX}
                    y={baseBottom - 3}
                    width={barWidth}
                    height={3}
                    rx={1.5}
                    fill={Palette.border}
                  />
                )}
                {delayedH > 0 ? (
                  <Rect
                    x={barX}
                    y={delayedY}
                    width={barWidth}
                    height={Math.max(4, delayedH - 2)}
                    rx={4}
                    fill={Palette.warningAmber}
                  />
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>

        <Text style={[styles.yText, { top: padding.top - 7 }]}>{maxTotal}</Text>
        <Text style={[styles.yText, { top: padding.top + plotHeight - 7 }]}>0</Text>

        {data.map((item, idx) => {
          const xCenter = padding.left + slotWidth * idx + slotWidth / 2;
          return (
            <React.Fragment key={`lbl-${item.label}`}>
              <Pressable
                onPress={() => setSelectedIdx(idx)}
                style={[
                  styles.hitSlot,
                  {
                    left: padding.left + slotWidth * idx,
                    width: slotWidth,
                    height: height - 20,
                  },
                ]}
              />
              <Text
                style={[
                  styles.xText,
                  idx === safeIdx && styles.xTextActive,
                  { left: xCenter - 20, top: height - 20 },
                ]}
                numberOfLines={1}>
                {item.label}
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
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.background,
    borderRadius: Radii.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
    gap: 8,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  legendGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  swatch: {
    width: 8,
    height: 8,
    borderRadius: 2,
  },
  legendText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  detailText: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
    flexShrink: 1,
  },
  yText: {
    position: 'absolute',
    left: 0,
    width: 22,
    textAlign: 'right',
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  xText: {
    position: 'absolute',
    width: 40,
    textAlign: 'center',
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  xTextActive: {
    color: Palette.primaryNavy,
    fontFamily: FontFamily.semiBold,
  },
  hitSlot: {
    position: 'absolute',
    top: 0,
  },
});
