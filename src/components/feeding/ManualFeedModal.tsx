import * as Haptics from 'expo-haptics';
import { CheckCircle2, ShieldAlert, X, Zap } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { InterlockEvaluation, PortionSize } from '@/types/feeding';

interface ManualFeedModalProps {
  visible: boolean;
  initialPortion?: PortionSize;
  interlockStatus: InterlockEvaluation;
  onConfirmFeed: (portion: PortionSize) => {
    executed: boolean;
    message: string;
  };
  onClose: () => void;
}

const PORTIONS: PortionSize[] = ['Small', 'Medium', 'Large'];

const PORTION_LABELS: Record<PortionSize, string> = {
  Small: 'Kecil',
  Medium: 'Sedang',
  Large: 'Besar',
};

export function ManualFeedModal({
  visible,
  initialPortion = 'Medium',
  interlockStatus,
  onConfirmFeed,
  onClose,
}: ManualFeedModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      {visible ? (
        <ManualFeedContent
          initialPortion={initialPortion}
          interlockStatus={interlockStatus}
          onConfirmFeed={onConfirmFeed}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

function ManualFeedContent({
  initialPortion,
  interlockStatus,
  onConfirmFeed,
  onClose,
}: Omit<ManualFeedModalProps, 'visible'> & { initialPortion: PortionSize }) {
  const [selectedPortion, setSelectedPortion] =
    useState<PortionSize>(initialPortion);
  const [phase, setPhase] = useState<'confirm' | 'simulating' | 'result'>(
    'confirm'
  );
  const [resultInfo, setResultInfo] = useState<{
    executed: boolean;
    message: string;
  } | null>(null);

  const handleConfirm = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    setPhase('simulating');
    setTimeout(() => {
      const outcome = onConfirmFeed(selectedPortion);
      setResultInfo(outcome);
      setPhase('result');
    }, 700);
  };

  const blockedByInterlock =
    interlockStatus.enabled && !interlockStatus.permitted;

  return (
    <View style={styles.backdrop}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.dialog}>
        <View style={styles.header}>
          <View style={styles.iconCircle}>
            <Zap size={20} color={Palette.primaryNavy} strokeWidth={2.2} />
          </View>
          <View style={styles.headerText}>
            <Text style={styles.title}>Konfirmasi Beri Pakan</Text>
            <Text style={styles.subtitle}>Target: Servo MG996R (ESP32 MQTT)</Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10}>
            <X size={20} color={Palette.secondaryText} />
          </Pressable>
        </View>

        {phase === 'confirm' ? (
          <>
            <Text style={styles.sectionLabel}>Pilih Ukuran Porsi</Text>
            <View style={styles.portionRow}>
              {PORTIONS.map((portion) => {
                const active = selectedPortion === portion;
                return (
                  <Pressable
                    key={portion}
                    onPress={() => setSelectedPortion(portion)}
                    style={[
                      styles.portionChip,
                      active && styles.portionChipActive,
                    ]}>
                    <Text
                      style={[
                        styles.portionText,
                        active && styles.portionTextActive,
                      ]}>
                      {PORTION_LABELS[portion]}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.interlockBox,
                blockedByInterlock
                  ? styles.interlockBlocked
                  : styles.interlockSafe,
              ]}>
              <View style={styles.interlockTop}>
                <Text style={styles.interlockTitle}>
                  Pengecekan Auto-Hold Feeding
                </Text>
                <StatusBadge
                  label={blockedByInterlock ? 'DITUNDA' : 'AMAN'}
                  variant={blockedByInterlock ? 'DANGER' : 'OPTIMAL'}
                  compact
                />
              </View>
              <Text style={styles.interlockDesc}>{interlockStatus.reason}</Text>
            </View>

            <Text style={styles.disclaimer}>
              Konfirmasi akan mengirim perintah FEED_NOW via MQTT ke ESP32 dan mencatat riwayat ke Supabase.
            </Text>

            <View style={styles.actions}>
              <Pressable
                onPress={onClose}
                style={({ pressed }) => [
                  styles.cancelBtn,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirm}
                style={({ pressed }) => [
                  styles.confirmBtn,
                  blockedByInterlock && styles.confirmBtnBlocked,
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.confirmText}>
                  {blockedByInterlock ? 'Test Interlock' : 'Confirm Feed'}
                </Text>
              </Pressable>
            </View>
          </>
        ) : null}

        {phase === 'simulating' ? (
          <View style={styles.simulatingBox}>
            <ActivityIndicator size="large" color={Palette.electricCyan} />
            <Text style={styles.simulatingTitle}>
              Evaluating Safety Interlock & Logging...
            </Text>
            <Text style={styles.simulatingSub}>
              Simulating {selectedPortion} feeding request
            </Text>
          </View>
        ) : null}

        {phase === 'result' && resultInfo ? (
          <View style={styles.resultBox}>
            {resultInfo.executed ? (
              <CheckCircle2
                size={40}
                color={Palette.successGreen}
                strokeWidth={2}
              />
            ) : (
              <ShieldAlert
                size={40}
                color={Palette.dangerRed}
                strokeWidth={2}
              />
            )}
            <Text style={styles.resultTitle}>
              {resultInfo.executed
                ? 'Simulation Recorded'
                : 'Feeding Delayed by Interlock'}
            </Text>
            <Text style={styles.resultMessage}>{resultInfo.message}</Text>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [
                styles.doneBtn,
                pressed && styles.pressed,
              ]}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 28, 46, 0.55)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  dialog: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    borderWidth: 1,
    borderColor: Palette.border,
    gap: Spacing.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  sectionLabel: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  portionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  portionChip: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.background,
    alignItems: 'center',
  },
  portionChipActive: {
    backgroundColor: Palette.primaryNavy,
    borderColor: Palette.primaryNavy,
  },
  portionText: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  portionTextActive: {
    color: Palette.textOnDark,
  },
  interlockBox: {
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 6,
  },
  interlockSafe: {
    backgroundColor: Palette.softCyanTint,
    borderColor: '#C4EEF5',
  },
  interlockBlocked: {
    backgroundColor: Palette.dangerBg,
    borderColor: Palette.dangerBorder,
  },
  interlockTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  interlockTitle: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  interlockDesc: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  disclaimer: {
    fontSize: 11,
    lineHeight: 16,
    fontFamily: FontFamily.regular,
    color: Palette.mutedText,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    backgroundColor: Palette.background,
  },
  cancelText: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  confirmBtn: {
    flex: 1.3,
    paddingVertical: 13,
    borderRadius: Radii.md,
    alignItems: 'center',
    backgroundColor: Palette.electricCyan,
  },
  confirmBtnBlocked: {
    backgroundColor: Palette.dangerRed,
  },
  confirmText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
  },
  pressed: {
    opacity: 0.85,
  },
  simulatingBox: {
    paddingVertical: 28,
    alignItems: 'center',
    gap: 10,
  },
  simulatingTitle: {
    fontSize: 15,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  simulatingSub: {
    fontSize: 13,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  resultBox: {
    paddingVertical: 16,
    alignItems: 'center',
    gap: 10,
  },
  resultTitle: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    textAlign: 'center',
  },
  resultMessage: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    textAlign: 'center',
  },
  doneBtn: {
    width: '100%',
    marginTop: 8,
    paddingVertical: 13,
    borderRadius: Radii.md,
    backgroundColor: Palette.primaryNavy,
    alignItems: 'center',
  },
  doneText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
  },
});
