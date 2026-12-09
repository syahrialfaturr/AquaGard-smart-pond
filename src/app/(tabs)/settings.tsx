import {
  Bell,
  ChevronRight,
  Cpu,
  Info,
  Pencil,
  Settings,
  ShieldCheck,
  Sliders,
  User,
  Waves,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { StatusBadge } from '@/components/common/StatusBadge';
import {
  AboutAquaGuardModal,
  ProfileEditModal,
  ThresholdsEditModal,
} from '@/components/settings/SettingsModals';
import { Palette } from '@/constants/colors';
import { FontFamily, Radii, Spacing } from '@/constants/theme';
import { FISH_PRESETS, useAquaGuardContext } from '@/context/AquaGuardContext';

export default function SettingsScreen() {
  const {
    userProfile,
    setUserProfile,
    pondProfile,
    setPondProfile,
    deviceConfig,
    notificationSettings,
    setNotificationSettings,
    thresholds,
    updateThresholds,
    interlockEnabled,
    setInterlockEnabled,
    presetMode,
    applyFishPreset,
    reconnectMqtt,
  } = useAquaGuardContext();

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [thresholdsModalOpen, setThresholdsModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <Settings size={20} color={Palette.primaryNavy} strokeWidth={2.2} />
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.title}>Pengaturan</Text>
            <Text style={styles.subtitle}>
              Profil kolam, koneksi ESP32 & batas aman air
            </Text>
          </View>
        </View>
      </View>

      {/* 1. Profil Kolam */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Profil Kolam</Text>
          <Pressable
            onPress={() => setProfileModalOpen(true)}
            style={styles.editChip}>
            <Pencil size={12} color={Palette.secondaryBlue} />
            <Text style={styles.editChipText}>Ubah</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <SettingRow
            icon={<Waves size={17} color={Palette.secondaryBlue} />}
            label="Nama Kolam"
            value={pondProfile.pondName}
          />
          <View style={styles.divider} />
          <SettingRow label="Jenis Ikan" value={pondProfile.fishType} />
          <View style={styles.divider} />
          <SettingRow label="Deskripsi Kolam" value={pondProfile.pondDescription} />
        </View>
      </View>

      {/* 2. Konfigurasi Perangkat */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Konfigurasi Perangkat</Text>
        <View style={styles.card}>
          <SettingRow
            icon={<Cpu size={17} color={Palette.secondaryBlue} />}
            label="ID Perangkat ESP32"
            value={deviceConfig.deviceId}
          />
          <View style={styles.divider} />
          <View style={styles.row}>
            <Text style={styles.rowLabel}>Status ESP32 & MQTT</Text>
            <StatusBadge
              label={`${deviceConfig.esp32Status} · ${deviceConfig.mqttState}`}
              variant={deviceConfig.esp32Status === 'Online' ? 'OPTIMAL' : 'NEUTRAL'}
              compact
              showDot
            />
          </View>
          <View style={styles.divider} />
          <SettingRow label="Last Synchronization" value={deviceConfig.lastSync} />
          <View style={styles.divider} />

          <View style={styles.subBlock}>
            <Text style={styles.subBlockTitle}>1-Klik Preset Ikan (Sync MQTT)</Text>
            <View style={{ gap: 8 }}>
              {FISH_PRESETS.map((preset) => {
                const active = presetMode === preset.mode;
                return (
                  <Pressable
                    key={preset.mode}
                    onPress={() => applyFishPreset(preset.mode)}
                    style={{
                      padding: 12,
                      borderRadius: Radii.md,
                      borderWidth: 1,
                      borderColor: active ? Palette.electricCyan : Palette.border,
                      backgroundColor: active ? Palette.lightCyan : Palette.surfaceElevated,
                      minHeight: 44,
                    }}>
                    <Text
                      style={{
                        fontSize: 13,
                        fontFamily: FontFamily.semiBold,
                        color: Palette.primaryNavy,
                      }}>
                      {preset.label}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11,
                        fontFamily: FontFamily.regular,
                        color: Palette.secondaryText,
                        marginTop: 2,
                      }}>
                      {preset.subtitle}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Pressable
              onPress={reconnectMqtt}
              style={{
                marginTop: 8,
                minHeight: 40,
                borderRadius: Radii.md,
                borderWidth: 1,
                borderColor: Palette.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}>
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: FontFamily.semiBold,
                  color: Palette.secondaryBlue,
                }}>
                Reconnect MQTT Broker
              </Text>
            </Pressable>
          </View>

          <View style={styles.divider} />
          <View style={styles.subBlock}>
            <Text style={styles.subBlockTitle}>Perangkat Keras Terhubung</Text>
            <Text style={styles.hardwareText}>
              Input: {deviceConfig.inputHardware.join(', ')}
            </Text>
            <Text style={styles.hardwareText}>
              Output: {deviceConfig.outputHardware.join(', ')}
            </Text>
          </View>
        </View>
      </View>

      {/* 3. Batas Aman Kualitas Air */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Batas Aman Kualitas Air</Text>
          <Pressable
            onPress={() => setThresholdsModalOpen(true)}
            style={styles.editChip}>
            <Sliders size={12} color={Palette.secondaryBlue} />
            <Text style={styles.editChipText}>Atur</Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <SettingRow
            label="Suhu Minimum"
            value={`${thresholds.minTemperature.toFixed(1)} °C`}
          />
          <View style={styles.divider} />
          <SettingRow
            label="Suhu Maksimum"
            value={`${thresholds.maxTemperature.toFixed(1)} °C`}
          />
          <View style={styles.divider} />
          <SettingRow label="TDS Maksimum" value={`${thresholds.maxTds} ppm`} />
          <View style={styles.divider} />
          <SettingRow
            label="Kekeruhan Maksimum"
            value={`${thresholds.maxTurbidity} NTU`}
          />
        </View>
      </View>

      {/* 4. Auto-Hold Feeding */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Auto-Hold Feeding</Text>
        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <View style={styles.switchIcon}>
                <ShieldCheck size={18} color={Palette.primaryNavy} />
              </View>
              <View style={styles.switchTextCol}>
                <Text style={styles.switchTitle}>Aktifkan Auto-Hold Feeding</Text>
                <Text style={styles.switchSub}>
                  Tunda pakan otomatis jika parameter air melewati batas aman
                </Text>
              </View>
            </View>
            <Switch
              value={interlockEnabled}
              onValueChange={setInterlockEnabled}
              trackColor={{ false: '#CBD5E1', true: Palette.electricCyan }}
              thumbColor={Palette.surface}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.subBlock}>
            <Text style={styles.subBlockTitle}>Ringkasan Aturan Interlock</Text>
            <Text style={styles.hardwareText}>
              Pakan diizinkan hanya saat Suhu {thresholds.minTemperature.toFixed(1)} sampai {thresholds.maxTemperature.toFixed(1)} °C, TDS ≤ {thresholds.maxTds} ppm, dan Kekeruhan ≤ {thresholds.maxTurbidity} NTU.
            </Text>
          </View>
        </View>
      </View>

      {/* 5. Akun & Aplikasi */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Akun & Aplikasi</Text>
        <View style={styles.card}>
          <Pressable
            onPress={() => setProfileModalOpen(true)}
            style={styles.row}>
            <View style={styles.rowLeft}>
              <User size={17} color={Palette.secondaryBlue} />
              <View>
                <Text style={styles.rowLabel}>{userProfile.name}</Text>
                <Text style={styles.rowSub}>{userProfile.role}</Text>
              </View>
            </View>
            <ChevronRight size={17} color={Palette.mutedText} />
          </Pressable>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <Bell size={17} color={Palette.secondaryBlue} />
              <View style={styles.switchTextCol}>
                <Text style={styles.rowLabel}>Critical Water Alerts</Text>
                <Text style={styles.rowSub}>Notify on threshold breaches</Text>
              </View>
            </View>
            <Switch
              value={notificationSettings.criticalWaterAlerts}
              onValueChange={(val) =>
                setNotificationSettings((p) => ({
                  ...p,
                  criticalWaterAlerts: val,
                }))
              }
              trackColor={{ false: '#CBD5E1', true: Palette.electricCyan }}
              thumbColor={Palette.surface}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.switchRow}>
            <View style={styles.switchLeft}>
              <Bell size={17} color={Palette.secondaryBlue} />
              <View style={styles.switchTextCol}>
                <Text style={styles.rowLabel}>Feeding & Interlock Alerts</Text>
                <Text style={styles.rowSub}>Notify on feeding & delays</Text>
              </View>
            </View>
            <Switch
              value={notificationSettings.feedingReminders}
              onValueChange={(val) =>
                setNotificationSettings((p) => ({
                  ...p,
                  feedingReminders: val,
                  interlockNotifications: val,
                }))
              }
              trackColor={{ false: '#CBD5E1', true: Palette.electricCyan }}
              thumbColor={Palette.surface}
            />
          </View>

          <View style={styles.divider} />

          <Pressable
            onPress={() => setAboutModalOpen(true)}
            style={styles.row}>
            <View style={styles.rowLeft}>
              <Info size={17} color={Palette.secondaryBlue} />
              <Text style={styles.rowLabel}>About AquaGuard</Text>
            </View>
            <ChevronRight size={17} color={Palette.mutedText} />
          </Pressable>

          <View style={styles.divider} />

          <SettingRow label="Application Version" value="v1.0.0 (Phase 1)" />
        </View>
      </View>

      <ProfileEditModal
        visible={profileModalOpen}
        pondProfile={pondProfile}
        userProfile={userProfile}
        onSave={(pond, user) => {
          setPondProfile(pond);
          setUserProfile(user);
        }}
        onClose={() => setProfileModalOpen(false)}
      />

      <ThresholdsEditModal
        visible={thresholdsModalOpen}
        thresholds={thresholds}
        onSave={updateThresholds}
        onClose={() => setThresholdsModalOpen(false)}
      />

      <AboutAquaGuardModal
        visible={aboutModalOpen}
        onClose={() => setAboutModalOpen(false)}
      />
    </ScreenContainer>
  );
}

function SettingRow({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.row}>
      <View style={styles.rowLeft}>
        {icon}
        <Text style={styles.rowLabel}>{label}</Text>
      </View>
      <Text style={styles.rowValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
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
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  section: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
    marginLeft: 4,
  },
  editChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    backgroundColor: Palette.softCyanTint,
    borderWidth: 1,
    borderColor: '#C4EEF5',
  },
  editChipText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flexShrink: 0,
  },
  rowLabel: {
    fontSize: 14,
    fontFamily: FontFamily.medium,
    color: Palette.primaryText,
  },
  rowSub: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  rowValue: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: Palette.borderSubtle,
  },
  subBlock: {
    paddingVertical: 12,
    gap: 8,
  },
  subBlockTitle: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryNavy,
  },
  hardwareText: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    gap: 12,
  },
  switchLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  switchIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: Palette.lightCyan,
    alignItems: 'center',
    justifyContent: 'center',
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
    lineHeight: 16,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
});
