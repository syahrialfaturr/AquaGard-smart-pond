import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii } from '@/constants/theme';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <View style={styles.container}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [
              styles.item,
              selected && styles.itemSelected,
              pressed && !selected && styles.itemPressed,
            ]}>
            <Text
              style={[styles.label, selected && styles.labelSelected]}
              numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#E9F1F7',
    borderRadius: Radii.md,
    padding: 4,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  item: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 10,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemSelected: {
    backgroundColor: Palette.primaryNavy,
    ...CardShadow,
  },
  itemPressed: {
    backgroundColor: 'rgba(16, 42, 67, 0.06)',
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  labelSelected: {
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDark,
  },
});
