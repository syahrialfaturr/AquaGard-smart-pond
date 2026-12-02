import { RotateCcw, X } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AquaGuardLogo } from '@/components/common/AquaGuardLogo';
import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { DEFAULT_THRESHOLDS } from '@/data/mockSensorData';
import { PondProfile, UserProfile } from '@/types/device';
import { SensorThresholds } from '@/types/sensor';

interface PondProfileModalProps {
  visible: boolean;
  pondProfile: PondProfile;
  userProfile: UserProfile;
  onSave: (pond: PondProfile, user: UserProfile) => void;
  onClose: () => void;
}

export function ProfileEditModal({
  visible,
  pondProfile,
  userProfile,
  onSave,
  onClose,
}: PondProfileModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      {visible ? (
        <ProfileEditContent
          pondProfile={pondProfile}
          userProfile={userProfile}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

function ProfileEditContent({
  pondProfile,
  userProfile,
  onSave,
  onClose,
}: Omit<PondProfileModalProps, 'visible'>) {
  const [pondName, setPondName] = useState(pondProfile.pondName);
  const [fishType, setFishType] = useState(pondProfile.fishType);
  const [pondDescription, setPondDescription] = useState(
    pondProfile.pondDescription
  );
  const [userName, setUserName] = useState(userProfile.name);

  const handleSave = () => {
    onSave(
      {
        pondName: pondName.trim() || 'My Smart Pond',
        fishType: fishType.trim() || 'Koi & Tilapia',
        pondDescription:
          pondDescription.trim() || 'Outdoor Koi Pond · 3,500 L',
      },
      {
        ...userProfile,
        name: userName.trim() || 'Pond Owner',
      }
    );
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
          <Text style={styles.title}>Edit Pond & Owner Profile</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <X size={20} color={Palette.secondaryText} />
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.formBody}>
          <Text style={styles.label}>Owner Name</Text>
          <TextInput
            value={userName}
            onChangeText={setUserName}
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor={Palette.mutedText}
          />

          <Text style={styles.label}>Pond Name</Text>
          <TextInput
            value={pondName}
            onChangeText={setPondName}
            style={styles.input}
            placeholder="My Smart Pond"
            placeholderTextColor={Palette.mutedText}
          />

          <Text style={styles.label}>Fish Type</Text>
          <TextInput
            value={fishType}
            onChangeText={setFishType}
            style={styles.input}
            placeholder="e.g., Koi, Tilapia, Catfish"
            placeholderTextColor={Palette.mutedText}
          />

          <Text style={styles.label}>Pond Profile</Text>
          <TextInput
            value={pondDescription}
            onChangeText={setPondDescription}
            style={styles.input}
            placeholder="Volume & pond setup"
            placeholderTextColor={Palette.mutedText}
          />

          <View style={styles.btnRow}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveText}>Save Changes</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

interface ThresholdsModalProps {
  visible: boolean;
  thresholds: SensorThresholds;
  onSave: (next: SensorThresholds) => void;
  onClose: () => void;
}

export function ThresholdsEditModal({
  visible,
  thresholds,
  onSave,
  onClose,
}: ThresholdsModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      {visible ? (
        <ThresholdsEditContent
          thresholds={thresholds}
          onSave={onSave}
          onClose={onClose}
        />
      ) : null}
    </Modal>
  );
}

function ThresholdsEditContent({
  thresholds,
  onSave,
  onClose,
}: Omit<ThresholdsModalProps, 'visible'>) {
  const [minTemp, setMinTemp] = useState(String(thresholds.minTemperature));
  const [maxTemp, setMaxTemp] = useState(String(thresholds.maxTemperature));
  const [maxTds, setMaxTds] = useState(String(thresholds.maxTds));
  const [maxTurbidity, setMaxTurbidity] = useState(
    String(thresholds.maxTurbidity)
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleReset = () => {
    setMinTemp(String(DEFAULT_THRESHOLDS.minTemperature));
    setMaxTemp(String(DEFAULT_THRESHOLDS.maxTemperature));
    setMaxTds(String(DEFAULT_THRESHOLDS.maxTds));
    setMaxTurbidity(String(DEFAULT_THRESHOLDS.maxTurbidity));
    setErrorMsg(null);
  };

  const handleSave = () => {
    const parsedMin = parseFloat(minTemp);
    const parsedMax = parseFloat(maxTemp);
    const parsedTds = parseInt(maxTds, 10);
    const parsedTurb = parseInt(maxTurbidity, 10);

    if (
      Number.isNaN(parsedMin) ||
      Number.isNaN(parsedMax) ||
      Number.isNaN(parsedTds) ||
      Number.isNaN(parsedTurb)
    ) {
      setErrorMsg('Please enter valid numeric values for all thresholds.');
      return;
    }
    if (parsedMin >= parsedMax) {
      setErrorMsg('Minimum temperature must be lower than maximum temperature.');
      return;
    }
    if (parsedTds < 50 || parsedTurb < 1) {
      setErrorMsg('TDS must be ≥ 50 ppm and Turbidity ≥ 1 NTU.');
      return;
    }

    onSave({
      minTemperature: Math.round(parsedMin * 10) / 10,
      maxTemperature: Math.round(parsedMax * 10) / 10,
      maxTds: parsedTds,
      maxTurbidity: parsedTurb,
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
          <Text style={styles.title}>Water Quality Thresholds</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <X size={20} color={Palette.secondaryText} />
          </Pressable>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.formBody}>
          <View style={styles.gridRow}>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Min Temp (°C)</Text>
              <TextInput
                value={minTemp}
                onChangeText={setMinTemp}
                keyboardType="decimal-pad"
                style={styles.input}
              />
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Max Temp (°C)</Text>
              <TextInput
                value={maxTemp}
                onChangeText={setMaxTemp}
                keyboardType="decimal-pad"
                style={styles.input}
              />
            </View>
          </View>

          <View style={styles.gridRow}>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Max TDS (ppm)</Text>
              <TextInput
                value={maxTds}
                onChangeText={setMaxTds}
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
            <View style={styles.gridCell}>
              <Text style={styles.label}>Max Turbidity (NTU)</Text>
              <TextInput
                value={maxTurbidity}
                onChangeText={setMaxTurbidity}
                keyboardType="number-pad"
                style={styles.input}
              />
            </View>
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

          <Pressable onPress={handleReset} style={styles.resetBtn}>
            <RotateCcw size={14} color={Palette.secondaryBlue} />
            <Text style={styles.resetText}>Reset to Recommended Defaults</Text>
          </Pressable>

          <View style={styles.btnRow}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={styles.saveBtn}>
              <Text style={styles.saveText}>Apply Thresholds</Text>
            </Pressable>
          </View>
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

interface AboutModalProps {
  visible: boolean;
  onClose: () => void;
}

export function AboutAquaGuardModal({ visible, onClose }: AboutModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.centerBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.aboutCard}>
          <AquaGuardLogo size={68} />
          <Text style={styles.aboutTitle}>AquaGuard Smart Pond</Text>
          <Text style={styles.aboutTagline}>Smart Pond Monitoring System</Text>
          <Text style={styles.aboutVersion}>Version 1.0.0 · Phase 1 UI/UX</Text>

          <Text style={styles.aboutBody}>
            AquaGuard helps aquaculture and koi pond owners monitor temperature, TDS, and water turbidity while managing automated feeding protected by a Safety Interlock.
          </Text>

          <View style={styles.scopeBox}>
            <Text style={styles.scopeTitle}>Hardware Target Scope</Text>
            <Text style={styles.scopeText}>
              • Input: ESP32 DevKit V1, DS18B20, TDS Sensor V1.0, Turbidity Sensor
            </Text>
            <Text style={styles.scopeText}>
              • Output: MG996R Servo Motor, OLED 0.96&quot; I2C
            </Text>
          </View>

          <Pressable onPress={onClose} style={styles.aboutCloseBtn}>
            <Text style={styles.aboutCloseText}>Close</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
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
    maxHeight: '85%',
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
    marginBottom: 14,
  },
  title: {
    fontSize: 17,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  formBody: {
    gap: 10,
    paddingBottom: 8,
  },
  label: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
    marginTop: 4,
  },
  input: {
    backgroundColor: Palette.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    fontFamily: FontFamily.medium,
    color: Palette.primaryText,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  gridCell: {
    flex: 1,
    gap: 4,
  },
  errorText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.dangerRed,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radii.md,
    backgroundColor: Palette.softCyanTint,
    borderWidth: 1,
    borderColor: '#C4EEF5',
    marginTop: 4,
  },
  resetText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
  btnRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: 10,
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
  saveBtn: {
    flex: 1.4,
    paddingVertical: 13,
    borderRadius: Radii.md,
    alignItems: 'center',
    backgroundColor: Palette.electricCyan,
  },
  saveText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 28, 46, 0.58)',
    justifyContent: 'center',
    padding: Spacing.lg,
  },
  aboutCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  aboutTitle: {
    fontSize: 20,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    marginTop: 6,
  },
  aboutTagline: {
    fontSize: 13,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryBlue,
  },
  aboutVersion: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.mutedText,
    marginBottom: 6,
  },
  aboutBody: {
    fontSize: 13,
    lineHeight: 19,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
    textAlign: 'center',
  },
  scopeBox: {
    width: '100%',
    backgroundColor: Palette.background,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 4,
    marginTop: 6,
  },
  scopeTitle: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
    marginBottom: 2,
  },
  scopeText: {
    fontSize: 11,
    lineHeight: 16,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  aboutCloseBtn: {
    width: '100%',
    marginTop: 10,
    paddingVertical: 13,
    borderRadius: Radii.md,
    backgroundColor: Palette.primaryNavy,
    alignItems: 'center',
  },
  aboutCloseText: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
  },
});
