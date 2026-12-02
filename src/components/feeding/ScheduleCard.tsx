import { Clock, Pencil, Trash2 } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { FeedingSchedule } from '@/types/feeding';

interface ScheduleCardProps {
  schedule: FeedingSchedule;
  onToggleActive: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

export function ScheduleCard({
  schedule,
  onToggleActive,
  onEdit,
  onDelete,
}: ScheduleCardProps) {
  return (
    <View
      style={[
        styles.card,
        !schedule.active && styles.cardInactive,
      ]}>
      <View style={styles.topRow}>
        <View style={styles.leftCol}>
          <View
            style={[
              styles.iconBox,
              !schedule.active && styles.iconBoxInactive,
            ]}>
            <Clock
              size={19}
              color={schedule.active ? Palette.secondaryBlue : Palette.mutedText}
              strokeWidth={2.1}
            />
          </View>
          <View style={styles.infoCol}>
            <Text
              style={[
                styles.timeText,
                !schedule.active && styles.textMuted,
              ]}>
              {schedule.timeLabel}
            </Text>
            <Text style={styles.labelText} numberOfLines={1}>
              {schedule.label ?? 'Scheduled Ration'}
            </Text>
          </View>
        </View>

        <Switch
          value={schedule.active}
          onValueChange={onToggleActive}
          trackColor={{ false: '#CBD5E1', true: Palette.electricCyan }}
          thumbColor={Palette.surface}
        />
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.badges}>
          <StatusBadge
            label={`Portion: ${schedule.portion}`}
            variant={schedule.active ? 'INFO' : 'NEUTRAL'}
            compact
          />
          <StatusBadge
            label={schedule.active ? 'ACTIVE' : 'PAUSED'}
            variant={schedule.active ? 'OPTIMAL' : 'NEUTRAL'}
            compact
          />
        </View>

        <View style={styles.actions}>
          <Pressable
            onPress={onEdit}
            style={({ pressed }) => [
              styles.iconActionBtn,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={`Edit ${schedule.timeLabel} schedule`}>
            <Pencil size={15} color={Palette.primaryNavy} strokeWidth={2} />
          </Pressable>
          <Pressable
            onPress={onDelete}
            style={({ pressed }) => [
              styles.iconActionBtn,
              styles.deleteBtn,
              pressed && styles.pressed,
            ]}
            accessibilityLabel={`Delete ${schedule.timeLabel} schedule`}>
            <Trash2 size={15} color={Palette.dangerRed} strokeWidth={2} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    gap: 12,
    ...CardShadow,
  },
  cardInactive: {
    backgroundColor: '#F9FBFD',
    opacity: 0.85,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  leftCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxInactive: {
    backgroundColor: '#EDF2F7',
  },
  infoCol: {
    flex: 1,
  },
  timeText: {
    fontSize: 19,
    lineHeight: 24,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  textMuted: {
    color: Palette.secondaryText,
  },
  labelText: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.borderSubtle,
    gap: 8,
  },
  badges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconActionBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  pressed: {
    opacity: 0.72,
  },
});
