import { Clock, Minus, Plus, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { FeedingSchedule, PortionSize } from '@/types/feeding';

interface ScheduleFormModalProps {
  visible: boolean;
  editingSchedule: FeedingSchedule | null;
  onSave: (payload: {
    time24: string;
    portion: PortionSize;
    active: boolean;
    label?: string;
  }) => void;
  onClose: () => void;
}

const PORTIONS: PortionSize[] = ['Small', 'Medium', 'Large'];

const QUICK_TIMES = [
  { label: '07:00 AM', time24: '07:00' },
  { label: '12:00 PM', time24: '12:00' },
  { label: '05:00 PM', time24: '17:00' },
  { label: '08:00 PM', time24: '20:00' },
];

function parseTime24(time24: string): {
  hour12: number;
  minute: number;
  period: 'AM' | 'PM';
} {
  const [hStr, mStr] = time24.split(':');
  const h24 = Math.min(23, Math.max(0, parseInt(hStr ?? '7', 10) || 0));
  const minute = Math.min(59, Math.max(0, parseInt(mStr ?? '0', 10) || 0));
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const hour12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return { hour12, minute, period };
}

function toTime24(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  return `${String(h24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function ScheduleFormModal({
  visible,
  editingSchedule,
  onSave,
  onClose,
}: ScheduleFormModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      {visible ? (
        <ScheduleFormContent
          editingSchedule={editingSchedule}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

function ScheduleFormContent({
  editingSchedule,
  onSave,
  onClose,
}: Omit<ScheduleFormModalProps, 'visible'>) {
  const initialParsed = editingSchedule
    ? parseTime24(editingSchedule.time24)
    : { hour12: 8, minute: 0, period: 'AM' as const };

  const [hour12, setHour12] = useState(initialParsed.hour12);
  const [minute, setMinute] = useState(initialParsed.minute);
  const [period, setPeriod] = useState<'AM' | 'PM'>(initialParsed.period);
  const [portion, setPortion] = useState<PortionSize>(
    editingSchedule?.portion ?? 'Medium'
  );
  const [active, setActive] = useState(editingSchedule?.active ?? true);
  const [label, setLabel] = useState(editingSchedule?.label ?? '');

  const stepHour = (delta: number) => {
    setHour12((prev) => {
      const next = prev + delta;
      if (next > 12) return 1;
      if (next < 1) return 12;
      return next;
    });
  };

  const stepMinute = (delta: number) => {
    setMinute((prev) => {
      const next = prev + delta;
      if (next >= 60) return 0;
      if (next < 0) return 45;
      return next;
    });
  };

  const current24 = toTime24(hour12, minute, period);

  const handleSave = () => {
    onSave({
      time24: current24,
      portion,
      active,
      label: label.trim() || undefined,
    });
    onClose();
  };

  return (
    <KeyboardAvoidingView
      style={styles.backdrop}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      <View style={styles.sheet}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <View style={styles.iconCircle}>
              <Clock size={18} color={Palette.primaryNavy} strokeWidth={2.2} />
            </View>
            <View>
              <Text style={styles.title}>
                {editingSchedule ? 'Edit Schedule' : 'Add Feeding Schedule'}
              </Text>
              <Text style={styles.subtitle}>
                Configure daily automated ration
              </Text>
            </View>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn} hitSlop={10}>
            <X size={20} color={Palette.secondaryText} />
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.formBody}>
          <Text style={styles.fieldLabel}>Feeding Time</Text>
          <View style={styles.timePickerCard}>
            <View style={styles.stepperCol}>
              <Pressable
                onPress={() => stepHour(1)}
                style={styles.stepBtn}
                hitSlop={6}>
                <Plus size={16} color={Palette.primaryNavy} />
              </Pressable>
              <Text style={styles.timeDigit}>
                {String(hour12).padStart(2, '0')}
              </Text>
              <Pressable
                onPress={() => stepHour(-1)}
                style={styles.stepBtn}
                hitSlop={6}>
                <Minus size={16} color={Palette.primaryNavy} />
              </Pressable>
            </View>

            <Text style={styles.timeColon}>:</Text>

            <View style={styles.stepperCol}>
              <Pressable
                onPress={() => stepMinute(15)}
                style={styles.stepBtn}
                hitSlop={6}>
                <Plus size={16} color={Palette.primaryNavy} />
              </Pressable>
              <Text style={styles.timeDigit}>
                {String(minute).padStart(2, '0')}
              </Text>
              <Pressable
                onPress={() => stepMinute(-15)}
                style={styles.stepBtn}
                hitSlop={6}>
                <Minus size={16} color={Palette.primaryNavy} />
              </Pressable>
            </View>

            <View style={styles.periodCol}>
              {(['AM', 'PM'] as const).map((p) => {
                const selected = period === p;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setPeriod(p)}
                    style={[
                      styles.periodBtn,
                      selected && styles.periodBtnActive,
                    ]}>
                    <Text
                      style={[
                        styles.periodText,
                        selected && styles.periodTextActive,
                      ]}>
                      {p}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.presetsRow}>
            {QUICK_TIMES.map((preset) => {
              const isSelected = current24 === preset.time24;
              return (
                <Pressable
                  key={preset.time24}
                  onPress={() => {
                    const p = parseTime24(preset.time24);
                    setHour12(p.hour12);
                    setMinute(p.minute);
                    setPeriod(p.period);
                  }}
                  style={[
                    styles.presetChip,
                    isSelected && styles.presetChipActive,
                  ]}>
                  <Text
                    style={[
                      styles.presetText,
                      isSelected && styles.presetTextActive,
                    ]}>
                    {preset.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Portion Size</Text>
          <View style={styles.portionRow}>
            {PORTIONS.map((item) => {
              const selected = portion === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setPortion(item)}
                  style={[
                    styles.portionBtn,
                    selected && styles.portionBtnActive,
                  ]}>
                  <Text
                    style={[
                      styles.portionText,
                      selected && styles.portionTextActive,
                    ]}>
                    {item}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>Schedule Label (Optional)</Text>
          <TextInput
            value={label}
            onChangeText={setLabel}
            placeholder="e.g., Morning Ration"
            placeholderTextColor={Palette.mutedText}
            style={styles.input}
            maxLength={32}
          />

          <View style={styles.switchCard}>
            <View style={styles.switchTextCol}>
              <Text style={styles.switchTitle}>Schedule Active</Text>
              <Text style={styles.switchSub}>
                Include in simulated automated feeding queue
              </Text>
            </View>
            <Switch
              value={active}
              onValueChange={setActive}
              trackColor={{ false: '#CBD5E1', true: Palette.electricCyan }}
              thumbColor={Palette.surface}
            />
          </View>

          <View style={styles.footerBtns}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveText}>
                {editingSchedule ? 'Update Schedule' : 'Save Schedule'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 28, 46, 0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Palette.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: Spacing.lg,
    paddingTop: 10,
    paddingBottom: 24,
    maxHeight: '88%',
  },
  handle: {
    alignSelf: 'center',
    width: 42,
    height: 4,
    borderRadius: 2,
    backgroundColor: Palette.border,
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Palette.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBody: {
    gap: 12,
    paddingBottom: 8,
  },
  fieldLabel: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 4,
  },
  timePickerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.background,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 14,
  },
  stepperCol: {
    alignItems: 'center',
    gap: 6,
  },
  stepBtn: {
    width: 40,
    height: 30,
    borderRadius: 9,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeDigit: {
    fontSize: 28,
    lineHeight: 34,
    fontFamily: FontFamily.bold,
    color: Palette.primaryNavy,
    minWidth: 44,
    textAlign: 'center',
  },
  timeColon: {
    fontSize: 26,
    fontFamily: FontFamily.bold,
    color: Palette.secondaryText,
  },
  periodCol: {
    gap: 8,
    marginLeft: 6,
  },
  periodBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: Palette.surface,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  periodBtnActive: {
    backgroundColor: Palette.primaryNavy,
    borderColor: Palette.primaryNavy,
  },
  periodText: {
    fontSize: 12,
    fontFamily: FontFamily.bold,
    color: Palette.secondaryText,
  },
  periodTextActive: {
    color: Palette.textOnDark,
  },
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  presetChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    backgroundColor: Palette.background,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  presetChipActive: {
    backgroundColor: Palette.lightCyan,
    borderColor: Palette.electricCyan,
  },
  presetText: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  presetTextActive: {
    color: Palette.primaryNavy,
    fontFamily: FontFamily.semiBold,
  },
  portionRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  portionBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.background,
    alignItems: 'center',
  },
  portionBtnActive: {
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
  input: {
    backgroundColor: Palette.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    fontFamily: FontFamily.regular,
    color: Palette.primaryText,
  },
  switchCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Palette.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  switchSub: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  footerBtns: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 8,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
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
  saveBtn: {
    flex: 1.5,
    paddingVertical: 14,
    borderRadius: Radii.md,
    alignItems: 'center',
    backgroundColor: Palette.electricCyan,
  },
  saveText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
  },
});
