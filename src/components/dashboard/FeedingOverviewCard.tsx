import { CalendarClock, ChevronRight, Clock, History } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette } from '@/constants/colors';
import { CardShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { FeedingHistoryItem, FeedingSchedule } from '@/types/feeding';

interface FeedingOverviewCardProps {
  nextSchedule: FeedingSchedule | null;
  lastFeeding: FeedingHistoryItem | null;
  onPressManage: () => void;
}

export function FeedingOverviewCard({
  nextSchedule,
  lastFeeding,
  onPressManage,
}: FeedingOverviewCardProps) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.titleWrap}>
          <View style={styles.iconBox}>
            <CalendarClock size={19} color={Palette.primaryNavy} strokeWidth={2.1} />
          </View>
          <View>
            <Text style={styles.title}>Feeding Overview</Text>
            <Text style={styles.subtitle}>Automated feeder schedule status</Text>
          </View>
        </View>

        <Pressable
          onPress={onPressManage}
          style={({ pressed }) => [styles.manageBtn, pressed && styles.pressed]}>
          <Text style={styles.manageText}>Manage</Text>
          <ChevronRight size={14} color={Palette.secondaryBlue} strokeWidth={2.2} />
        </Pressable>
      </View>

      <View style={styles.grid}>
        <View style={styles.statBox}>
          <View style={styles.statLabelRow}>
            <Clock size={13} color={Palette.electricCyan} strokeWidth={2.2} />
            <Text style={styles.statLabel}>Next Feeding</Text>
          </View>
          <Text style={styles.statValue}>
            {nextSchedule ? nextSchedule.timeLabel : 'No Active'}
          </Text>
          <Text style={styles.statMeta}>
            {nextSchedule
              ? `Portion: ${nextSchedule.portion}`
              : 'Enable a schedule'}
          </Text>
        </View>

        <View style={styles.statBox}>
          <View style={styles.statLabelRow}>
            <History size={13} color={Palette.secondaryBlue} strokeWidth={2.2} />
            <Text style={styles.statLabel}>Last Activity</Text>
          </View>
          <Text style={styles.statValue} numberOfLines={1}>
            {lastFeeding ? lastFeeding.portion : '—'}
          </Text>
          <Text style={styles.statMeta} numberOfLines={1}>
            {lastFeeding ? lastFeeding.executedAt : 'No history yet'}
          </Text>
        </View>
      </View>

      {lastFeeding ? (
        <View style={styles.lastStatusBar}>
          <Text style={styles.lastStatusLabel}>
            Last event ({lastFeeding.type}):
          </Text>
          <StatusBadge
            label={lastFeeding.status}
            variant={
              lastFeeding.status === 'Delayed (Interlock)'
                ? 'DANGER'
                : lastFeeding.status === 'Cancelled'
                  ? 'NEUTRAL'
                  : 'OPTIMAL'
            }
            compact
          />
        </View>
      ) : null}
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
    gap: Spacing.md,
    ...CardShadow,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Palette.softCyanTint,
    borderWidth: 1,
    borderColor: '#C4EEF5',
  },
  pressed: {
    opacity: 0.75,
  },
  manageText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
  grid: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  statBox: {
    flex: 1,
    backgroundColor: Palette.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    padding: Spacing.md,
    gap: 4,
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  statLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  statValue: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    marginTop: 2,
  },
  statMeta: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  lastStatusBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.borderSubtle,
  },
  lastStatusLabel: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
});
