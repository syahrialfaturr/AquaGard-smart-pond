import { LinearGradient } from 'expo-linear-gradient';
import {
  CalendarClock,
  CheckCircle2,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { SectionHeader } from '@/components/common/SectionHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ManualFeedModal } from '@/components/feeding/ManualFeedModal';
import { ScheduleCard } from '@/components/feeding/ScheduleCard';
import { ScheduleFormModal } from '@/components/feeding/ScheduleFormModal';
import { Palette } from '@/constants/colors';
import { CardShadow, ElevatedShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { useFeeding } from '@/hooks/useFeeding';
import { useWaterQuality } from '@/hooks/useWaterQuality';
import { FeedingSchedule, PortionSize } from '@/types/feeding';

const PORTIONS: PortionSize[] = ['Small', 'Medium', 'Large'];

export default function FeedingControlScreen() {
  const { scenario } = useWaterQuality('24h');
  const {
    interlockStatus,
    schedules,
    history,
    addSchedule,
    updateSchedule,
    toggleScheduleActive,
    deleteSchedule,
    executeSimulatedManualFeed,
    runDueScheduleInterlockSimulation,
  } = useFeeding();

  const [selectedPortion, setSelectedPortion] = useState<PortionSize>('Medium');
  const [feedModalOpen, setFeedModalOpen] = useState(false);
  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] =
    useState<FeedingSchedule | null>(null);
  const [interlockTestResult, setInterlockTestResult] = useState<string | null>(
    null
  );

  const handleOpenCreate = () => {
    setEditingSchedule(null);
    setScheduleModalOpen(true);
  };

  const handleOpenEdit = (schedule: FeedingSchedule) => {
    setEditingSchedule(schedule);
    setScheduleModalOpen(true);
  };

  const handleConfirmDelete = (schedule: FeedingSchedule) => {
    Alert.alert(
      'Delete Feeding Schedule',
      `Remove the ${schedule.timeLabel} (${schedule.portion}) schedule?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteSchedule(schedule.id),
        },
      ]
    );
  };

  const handleSaveSchedule = (payload: {
    time24: string;
    portion: PortionSize;
    active: boolean;
    label?: string;
  }) => {
    if (editingSchedule) {
      updateSchedule(editingSchedule.id, payload);
    } else {
      addSchedule(payload);
    }
  };

  const handleSimulateDueCheck = () => {
    const target =
      schedules.find((s) => s.active) ??
      schedules[0] ?? {
        id: 'sim',
        time24: '07:00',
        timeLabel: '07:00 AM',
        portion: selectedPortion,
        active: true,
      };
    const outcome = runDueScheduleInterlockSimulation(target);
    setInterlockTestResult(
      outcome.permitted
        ? `Schedule (${target.timeLabel}) permitted: ${outcome.evaluation.reason}`
        : `Schedule (${target.timeLabel}) delayed: ${outcome.evaluation.reason}`
    );
  };

  const blocked = interlockStatus.enabled && !interlockStatus.permitted;

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <CalendarClock
              size={20}
              color={Palette.primaryNavy}
              strokeWidth={2.2}
            />
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.title}>Feeding Control</Text>
            <Text style={styles.subtitle}>
              Smart feeder schedule & Safety Interlock
            </Text>
          </View>
        </View>
        <StatusBadge label="MG996R MOCK" variant="SIMULATED" compact />
      </View>

      {/* Manual Feeding Hero Card */}
      <LinearGradient
        colors={[Palette.primaryNavyDark, Palette.primaryNavy, Palette.secondaryBlue]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.manualCard}>
        <View style={styles.manualTop}>
          <View>
            <Text style={styles.manualEyebrow}>MANUAL FEEDING</Text>
            <Text style={styles.manualTitle}>Instant Ration Dispatch</Text>
          </View>
          <StatusBadge
            label={blocked ? 'INTERLOCK ARMED' : 'READY (SIMULATED)'}
            variant={blocked ? 'DANGER' : 'INFO'}
            compact
          />
        </View>

        <Text style={styles.manualDesc}>
          Select a portion size to simulate a manual feed request through the Safety Interlock check.
        </Text>

        <View style={styles.portionChipsRow}>
          {PORTIONS.map((p) => {
            const active = selectedPortion === p;
            return (
              <Pressable
                key={p}
                onPress={() => setSelectedPortion(p)}
                style={[
                  styles.portionChip,
                  active && styles.portionChipActive,
                ]}>
                <Text
                  style={[
                    styles.portionChipText,
                    active && styles.portionChipTextActive,
                  ]}>
                  {p}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => setFeedModalOpen(true)}
          style={({ pressed }) => [
            styles.feedNowBtn,
            pressed && styles.feedNowPressed,
          ]}>
          <Zap size={19} color={Palette.primaryNavy} strokeWidth={2.4} />
          <Text style={styles.feedNowText}>FEED NOW</Text>
        </Pressable>

        <Text style={styles.hardwareNote}>
          Simulation only · Does not activate physical MG996R servo in Phase 1
        </Text>
      </LinearGradient>

      {/* Safety Interlock Workflow Card */}
      <View style={[styles.interlockCard, blocked && styles.interlockCardBlocked]}>
        <View style={styles.interlockHeader}>
          <View style={styles.interlockLeft}>
            {blocked ? (
              <ShieldAlert size={20} color={Palette.dangerRed} />
            ) : (
              <ShieldCheck size={20} color={Palette.successGreen} />
            )}
            <View style={styles.interlockTitleCol}>
              <Text style={styles.interlockTitle}>Safety Interlock Workflow</Text>
              <Text style={styles.interlockSub}>
                Current pond scenario: {scenario.toUpperCase()}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={handleSimulateDueCheck}
            style={({ pressed }) => [
              styles.testBtn,
              pressed && styles.pressed,
            ]}>
            <Text style={styles.testBtnText}>Simulate Due Check</Text>
          </Pressable>
        </View>

        <Text style={styles.interlockReason}>{interlockStatus.reason}</Text>

        {interlockTestResult ? (
          <View
            style={[
              styles.testResultBox,
              blocked ? styles.testResultBlocked : styles.testResultOk,
            ]}>
            <CheckCircle2
              size={14}
              color={blocked ? Palette.dangerRed : Palette.successGreen}
            />
            <Text style={styles.testResultText}>{interlockTestResult}</Text>
          </View>
        ) : null}
      </View>

      {/* Feeding Schedule Section */}
      <View>
        <SectionHeader
          title="Feeding Schedule"
          subtitle={`${schedules.filter((s) => s.active).length} of ${schedules.length} active`}
          rightElement={
            <Pressable
              onPress={handleOpenCreate}
              style={({ pressed }) => [
                styles.addBtn,
                pressed && styles.pressed,
              ]}>
              <Plus size={15} color={Palette.textOnDark} strokeWidth={2.4} />
              <Text style={styles.addBtnText}>Add Schedule</Text>
            </Pressable>
          }
        />

        {schedules.length === 0 ? (
          <View style={styles.emptyCard}>
            <CalendarClock size={28} color={Palette.mutedText} />
            <Text style={styles.emptyTitle}>No Feeding Schedules</Text>
            <Text style={styles.emptyDesc}>
              Tap &quot;Add Schedule&quot; to configure automated daily feeding times.
            </Text>
          </View>
        ) : (
          <View style={styles.listGap}>
            {schedules.map((item) => (
              <ScheduleCard
                key={item.id}
                schedule={item}
                onToggleActive={() => toggleScheduleActive(item.id)}
                onEdit={() => handleOpenEdit(item)}
                onDelete={() => handleConfirmDelete(item)}
              />
            ))}
          </View>
        )}
      </View>

      {/* Feeding History Section */}
      <View>
        <SectionHeader
          title="Feeding History"
          subtitle="Recent simulated execution & interlock logs"
          rightElement={
            <StatusBadge label={`${history.length} LOGS`} variant="NEUTRAL" compact />
          }
        />

        <View style={styles.listGap}>
          {history.map((item) => (
            <View key={item.id} style={styles.historyCard}>
              <View style={styles.historyTop}>
                <View>
                  <Text style={styles.historyTime}>{item.executedAt}</Text>
                  <Text style={styles.historyMeta}>
                    {item.type} · Portion: {item.portion}
                  </Text>
                </View>
                <StatusBadge
                  label={item.status}
                  variant={
                    item.status === 'Delayed (Interlock)'
                      ? 'DANGER'
                      : item.status === 'Cancelled'
                        ? 'NEUTRAL'
                        : 'OPTIMAL'
                  }
                  compact
                />
              </View>
              <Text style={styles.historyNote}>{item.note}</Text>
            </View>
          ))}
        </View>
      </View>

      <ManualFeedModal
        visible={feedModalOpen}
        initialPortion={selectedPortion}
        interlockStatus={interlockStatus}
        onConfirmFeed={executeSimulatedManualFeed}
        onClose={() => setFeedModalOpen(false)}
      />

      <ScheduleFormModal
        visible={scheduleModalOpen}
        editingSchedule={editingSchedule}
        onSave={handleSaveSchedule}
        onClose={() => setScheduleModalOpen(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  manualCard: {
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.28)',
    ...ElevatedShadow,
  },
  manualTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  manualEyebrow: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.electricCyan,
    letterSpacing: 0.9,
  },
  manualTitle: {
    fontSize: 19,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
    marginTop: 2,
  },
  manualDesc: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: FontFamily.regular,
    color: Palette.textOnDarkMuted,
  },
  portionChipsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 2,
  },
  portionChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
  },
  portionChipActive: {
    backgroundColor: Palette.lightCyan,
    borderColor: Palette.electricCyan,
  },
  portionChipText: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDarkMuted,
  },
  portionChipTextActive: {
    color: Palette.primaryNavy,
    fontFamily: FontFamily.bold,
  },
  feedNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Palette.electricCyan,
    borderRadius: Radii.md,
    paddingVertical: 15,
    marginTop: 4,
  },
  feedNowPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  feedNowText: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Palette.primaryNavyDark,
    letterSpacing: 0.8,
  },
  hardwareNote: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: Palette.textOnDarkMuted,
    textAlign: 'center',
  },
  interlockCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    gap: 10,
    ...CardShadow,
  },
  interlockCardBlocked: {
    borderColor: Palette.dangerBorder,
    backgroundColor: '#FFFBFB',
  },
  interlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  interlockLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    flex: 1,
  },
  interlockTitleCol: {
    flex: 1,
  },
  interlockTitle: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  interlockSub: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  testBtn: {
    backgroundColor: Palette.softCyanTint,
    borderWidth: 1,
    borderColor: '#B2EBF2',
    borderRadius: Radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  testBtnText: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
  interlockReason: {
    fontSize: 12,
    lineHeight: 18,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  testResultBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 10,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  testResultOk: {
    backgroundColor: Palette.successBg,
    borderColor: Palette.successBorder,
  },
  testResultBlocked: {
    backgroundColor: Palette.dangerBg,
    borderColor: Palette.dangerBorder,
  },
  testResultText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 16,
    fontFamily: FontFamily.medium,
    color: Palette.primaryText,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.primaryNavy,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  addBtnText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDark,
  },
  pressed: {
    opacity: 0.78,
  },
  listGap: {
    gap: Spacing.md,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 28,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  emptyDesc: {
    fontSize: 13,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    textAlign: 'center',
  },
  historyCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 6,
    ...CardShadow,
  },
  historyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  historyTime: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  historyMeta: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryBlue,
    marginTop: 1,
  },
  historyNote: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
});
