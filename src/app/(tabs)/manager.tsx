import { LinearGradient } from 'expo-linear-gradient';
import {
  Calculator,
  CheckSquare,
  ClipboardList,
  Plus,
  Square,
  Trash2,
  Wallet,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { ScreenContainer } from '@/components/common/ScreenContainer';
import { SectionHeader } from '@/components/common/SectionHeader';
import { SegmentedControl } from '@/components/common/SegmentedControl';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Palette } from '@/constants/colors';
import { CardShadow, ElevatedShadow, FontFamily, Radii, Spacing } from '@/constants/theme';
import { useAquaGuardContext } from '@/context/AquaGuardContext';
import {
  ActivityCategory,
  FinanceCategory,
  FinanceTransactionType,
} from '@/types/manager';

type ManagerSectionTab = 'fcr' | 'finance' | 'reminders';

const SECTION_OPTIONS: { value: ManagerSectionTab; label: string }[] = [
  { value: 'fcr', label: 'Kalkulator FCR' },
  { value: 'finance', label: 'Keuangan' },
  { value: 'reminders', label: 'Perawatan' },
];

const EXPENSE_CATEGORIES: { value: FinanceCategory; label: string }[] = [
  { value: 'FEED_PURCHASE', label: 'Beli Pakan' },
  { value: 'VITAMIN_MEDICINE', label: 'Vitamin / Obat' },
  { value: 'ELECTRICITY', label: 'Listrik' },
  { value: 'FISH_SEED', label: 'Bibit Ikan' },
];

const INCOME_CATEGORIES: { value: FinanceCategory; label: string }[] = [
  { value: 'HARVEST_SALE', label: 'Hasil Panen' },
];

const CATEGORY_LABELS: Record<FinanceCategory, string> = {
  FEED_PURCHASE: 'Pembelian Pakan',
  VITAMIN_MEDICINE: 'Vitamin / Obat',
  ELECTRICITY: 'Listrik Kolam',
  FISH_SEED: 'Bibit Ikan',
  HARVEST_SALE: 'Penjualan Panen',
};

const ACTIVITY_CATEGORY_LABELS: Record<ActivityCategory, string> = {
  MAINTENANCE: 'Perawatan',
  HEALTH_CHECK: 'Cek Kesehatan',
  HARVEST: 'Panen',
};

function formatIdr(amount: number): string {
  return `Rp ${Math.round(amount).toLocaleString('id-ID')}`;
}

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function PondManagerScreen() {
  const {
    totalGramsDispensed,
    servoCycleCount,
    pondActivities,
    addPondActivity,
    togglePondActivity,
    deletePondActivity,
    pondFinances,
    addPondFinance,
    deletePondFinance,
  } = useAquaGuardContext();

  const [activeSection, setActiveSection] = useState<ManagerSectionTab>('fcr');

  // FCR Calculator State
  const [initialWeightKg, setInitialWeightKg] = useState('2.5');
  const [harvestWeightKg, setHarvestWeightKg] = useState('12.0');

  // Finance Modal State
  const [financeModalOpen, setFinanceModalOpen] = useState(false);
  const [txType, setTxType] = useState<FinanceTransactionType>('EXPENSE');
  const [txCategory, setTxCategory] = useState<FinanceCategory>('FEED_PURCHASE');
  const [txAmount, setTxAmount] = useState('');
  const [txNotes, setTxNotes] = useState('');
  const [txDate, setTxDate] = useState(getTodayIso());

  // Reminder Modal State
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [remTitle, setRemTitle] = useState('');
  const [remCategory, setRemCategory] = useState<ActivityCategory>('MAINTENANCE');
  const [remDueDate, setRemDueDate] = useState(getTodayIso());

  const fcrMetrics = useMemo(() => {
    const feedKg = totalGramsDispensed / 1000;
    const initial = parseFloat(initialWeightKg.replace(',', '.')) || 0;
    const harvest = parseFloat(harvestWeightKg.replace(',', '.')) || 0;
    const weightGain = harvest - initial;

    if (weightGain <= 0 || feedKg <= 0) {
      return {
        feedKg,
        weightGain: Math.max(0, weightGain),
        fcr: null as number | null,
        statusLabel: 'Belum cukup data',
        variant: 'NEUTRAL' as const,
      };
    }

    const fcr = feedKg / weightGain;
    if (fcr <= 1.2) {
      return {
        feedKg,
        weightGain,
        fcr,
        statusLabel: 'Sangat Efisien',
        variant: 'OPTIMAL' as const,
      };
    }
    if (fcr <= 1.6) {
      return {
        feedKg,
        weightGain,
        fcr,
        statusLabel: 'Normal',
        variant: 'WARNING' as const,
      };
    }
    return {
      feedKg,
      weightGain,
      fcr,
      statusLabel: 'Perlu Evaluasi Pakan',
      variant: 'DANGER' as const,
    };
  }, [totalGramsDispensed, initialWeightKg, harvestWeightKg]);

  const financeSummary = useMemo(() => {
    let totalExpense = 0;
    let totalIncome = 0;
    for (const item of pondFinances) {
      if (item.transactionType === 'EXPENSE') {
        totalExpense += item.amountIdr;
      } else {
        totalIncome += item.amountIdr;
      }
    }
    return {
      totalExpense,
      totalIncome,
      netBalance: totalIncome - totalExpense,
    };
  }, [pondFinances]);

  const handleSaveFinance = () => {
    const cleanAmount = Number(txAmount.replace(/[^0-9]/g, ''));
    if (!cleanAmount || cleanAmount <= 0) {
      Alert.alert('Nominal tidak valid', 'Masukkan jumlah transaksi dalam Rupiah.');
      return;
    }

    addPondFinance({
      transactionType: txType,
      category: txCategory,
      amountIdr: cleanAmount,
      notes: txNotes.trim() || CATEGORY_LABELS[txCategory],
      transactionDate: txDate.trim() || getTodayIso(),
    });

    setTxAmount('');
    setTxNotes('');
    setFinanceModalOpen(false);
  };

  const handleSaveReminder = () => {
    const title = remTitle.trim();
    if (!title) {
      Alert.alert('Judul kosong', 'Masukkan judul pengingat perawatan kolam.');
      return;
    }

    addPondActivity({
      title,
      category: remCategory,
      dueDate: remDueDate.trim() || getTodayIso(),
    });

    setRemTitle('');
    setReminderModalOpen(false);
  };

  const handleQuickReminder = (title: string) => {
    addPondActivity({
      title,
      category: 'MAINTENANCE',
      dueDate: getTodayIso(),
    });
  };

  const pendingRemindersCount = pondActivities.filter((a) => !a.isCompleted).length;

  return (
    <ScreenContainer>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <View style={styles.iconBox}>
            <ClipboardList size={20} color={Palette.primaryNavy} strokeWidth={2.2} />
          </View>
          <View style={styles.titleCol}>
            <Text style={styles.title}>Manajemen Kolam</Text>
            <Text style={styles.subtitle}>
              FCR otomatis, keuangan budidaya & pengingat perawatan
            </Text>
          </View>
        </View>
      </View>

      <SegmentedControl
        options={SECTION_OPTIONS}
        value={activeSection}
        onChange={setActiveSection}
      />

      {activeSection === 'fcr' ? (
        <View style={styles.sectionStack}>
          {/* FCR Hero Result Card */}
          <LinearGradient
            colors={[Palette.primaryNavyDark, Palette.primaryNavy, Palette.secondaryBlue]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fcrHeroCard}>
            <View style={styles.fcrHeaderRow}>
              <View>
                <Text style={styles.fcrEyebrow}>ESTIMASI FCR OTOMATIS</Text>
                <Text style={styles.fcrValue}>
                  {fcrMetrics.fcr !== null ? fcrMetrics.fcr.toFixed(2) : '--'}
                </Text>
              </View>
              <StatusBadge
                label={fcrMetrics.statusLabel}
                variant={fcrMetrics.variant}
              />
            </View>

            <View style={styles.fcrStatsRow}>
              <View style={styles.fcrStatBox}>
                <Text style={styles.fcrStatLabel}>Putaran Servo</Text>
                <Text style={styles.fcrStatValue}>{servoCycleCount}x</Text>
              </View>
              <View style={styles.fcrStatBox}>
                <Text style={styles.fcrStatLabel}>Akumulasi Pakan</Text>
                <Text style={styles.fcrStatValue}>
                  {totalGramsDispensed.toLocaleString('id-ID')} g
                </Text>
              </View>
              <View style={styles.fcrStatBox}>
                <Text style={styles.fcrStatLabel}>Pertambahan Bobot</Text>
                <Text style={styles.fcrStatValue}>
                  {fcrMetrics.weightGain.toFixed(1)} kg
                </Text>
              </View>
            </View>
          </LinearGradient>

          {/* Weight Inputs Card */}
          <View style={styles.card}>
            <View style={styles.cardTitleRow}>
              <Calculator size={18} color={Palette.secondaryBlue} />
              <Text style={styles.cardTitle}>Parameter Bobot Ikan</Text>
            </View>
            <Text style={styles.cardDesc}>
              Total gram pakan dihitung otomatis dari riwayat eksekusi servo MG996R. Masukkan bobot tebar awal dan target/realisasi panen.
            </Text>

            <View style={styles.inputRow}>
              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Bobot Tebar Awal (kg)</Text>
                <TextInput
                  value={initialWeightKg}
                  onChangeText={setInitialWeightKg}
                  keyboardType="decimal-pad"
                  style={styles.input}
                  placeholder="2.5"
                  placeholderTextColor={Palette.mutedText}
                />
              </View>
              <View style={styles.inputCol}>
                <Text style={styles.inputLabel}>Bobot Panen (kg)</Text>
                <TextInput
                  value={harvestWeightKg}
                  onChangeText={setHarvestWeightKg}
                  keyboardType="decimal-pad"
                  style={styles.input}
                  placeholder="12.0"
                  placeholderTextColor={Palette.mutedText}
                />
              </View>
            </View>
          </View>
        </View>
      ) : null}

      {activeSection === 'finance' ? (
        <View style={styles.sectionStack}>
          {/* Summary KPI Strip */}
          <View style={styles.financeSummaryRow}>
            <View style={styles.financeKpiCard}>
              <Text style={styles.financeKpiLabel}>Total Pengeluaran</Text>
              <Text style={[styles.financeKpiValue, { color: Palette.dangerRed }]}>
                {formatIdr(financeSummary.totalExpense)}
              </Text>
            </View>
            <View style={styles.financeKpiCard}>
              <Text style={styles.financeKpiLabel}>Total Pemasukan</Text>
              <Text style={[styles.financeKpiValue, { color: Palette.successGreen }]}>
                {formatIdr(financeSummary.totalIncome)}
              </Text>
            </View>
          </View>

          <View style={styles.netCard}>
            <View style={styles.netLeft}>
              <Wallet size={18} color={Palette.secondaryBlue} />
              <Text style={styles.netLabel}>Saldo Bersih Budidaya</Text>
            </View>
            <Text
              style={[
                styles.netValue,
                {
                  color:
                    financeSummary.netBalance >= 0
                      ? Palette.successGreen
                      : Palette.dangerRed,
                },
              ]}>
              {formatIdr(financeSummary.netBalance)}
            </Text>
          </View>

          <SectionHeader
            title="Catatan Transaksi"
            subtitle="Pakan, vitamin, listrik & hasil panen"
            rightElement={
              <Pressable
                onPress={() => setFinanceModalOpen(true)}
                style={({ pressed }) => [
                  styles.addBtn,
                  pressed && styles.pressed,
                ]}>
                <Plus size={15} color={Palette.textOnDark} strokeWidth={2.4} />
                <Text style={styles.addBtnText}>Catat</Text>
              </Pressable>
            }
          />

          {pondFinances.length === 0 ? (
            <View style={styles.emptyCard}>
              <Wallet size={28} color={Palette.mutedText} />
              <Text style={styles.emptyTitle}>Belum Ada Catatan Keuangan</Text>
              <Text style={styles.emptyDesc}>
                Tekan &quot;Catat&quot; untuk menambahkan pengeluaran pakan, vitamin, atau listrik kolam.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {pondFinances.map((item) => {
                const isExpense = item.transactionType === 'EXPENSE';
                return (
                  <View key={item.id} style={styles.txCard}>
                    <View style={styles.txLeft}>
                      <Text style={styles.txCategory}>
                        {CATEGORY_LABELS[item.category]}
                      </Text>
                      <Text style={styles.txNotes}>{item.notes}</Text>
                      <Text style={styles.txDate}>{item.transactionDate}</Text>
                    </View>
                    <View style={styles.txRight}>
                      <Text
                        style={[
                          styles.txAmount,
                          {
                            color: isExpense
                              ? Palette.dangerRed
                              : Palette.successGreen,
                          },
                        ]}>
                        {isExpense ? '-' : '+'} {formatIdr(item.amountIdr)}
                      </Text>
                      <Pressable
                        onPress={() => deletePondFinance(item.id)}
                        hitSlop={10}
                        accessibilityLabel="Hapus transaksi">
                        <Trash2 size={16} color={Palette.mutedText} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      ) : null}

      {activeSection === 'reminders' ? (
        <View style={styles.sectionStack}>
          <SectionHeader
            title="Smart Reminder Perawatan"
            subtitle={`${pendingRemindersCount} tugas belum selesai`}
            rightElement={
              <Pressable
                onPress={() => setReminderModalOpen(true)}
                style={({ pressed }) => [
                  styles.addBtn,
                  pressed && styles.pressed,
                ]}>
                <Plus size={15} color={Palette.textOnDark} strokeWidth={2.4} />
                <Text style={styles.addBtnText}>Tambah</Text>
              </Pressable>
            }
          />

          {/* Quick Preset Chips */}
          <View style={styles.quickChipsRow}>
            {[
              'Kuras Air Kolam 30%',
              'Bersihkan Filter Kolam',
              'Kalibrasi Probe TDS',
            ].map((presetTitle) => (
              <Pressable
                key={presetTitle}
                onPress={() => handleQuickReminder(presetTitle)}
                style={({ pressed }) => [
                  styles.quickChip,
                  pressed && styles.pressed,
                ]}>
                <Plus size={13} color={Palette.secondaryBlue} />
                <Text style={styles.quickChipText}>{presetTitle}</Text>
              </Pressable>
            ))}
          </View>

          {pondActivities.length === 0 ? (
            <View style={styles.emptyCard}>
              <ClipboardList size={28} color={Palette.mutedText} />
              <Text style={styles.emptyTitle}>Belum Ada Pengingat Perawatan</Text>
              <Text style={styles.emptyDesc}>
                Tambahkan jadwal kuras air atau pembersihan filter untuk menerima notifikasi pengingat lokal.
              </Text>
            </View>
          ) : (
            <View style={styles.listGap}>
              {pondActivities.map((act) => (
                <View key={act.id} style={styles.activityCard}>
                  <Pressable
                    onPress={() => togglePondActivity(act.id)}
                    style={styles.activityCheckArea}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: act.isCompleted }}>
                    {act.isCompleted ? (
                      <CheckSquare size={22} color={Palette.successGreen} />
                    ) : (
                      <Square size={22} color={Palette.secondaryBlue} />
                    )}
                    <View style={styles.activityMeta}>
                      <Text
                        style={[
                          styles.activityTitle,
                          act.isCompleted && styles.activityTitleDone,
                        ]}>
                        {act.title}
                      </Text>
                      <Text style={styles.activitySub}>
                        {ACTIVITY_CATEGORY_LABELS[act.category]} · Jatuh tempo: {act.dueDate}
                      </Text>
                    </View>
                  </Pressable>
                  <Pressable
                    onPress={() => deletePondActivity(act.id)}
                    hitSlop={10}
                    accessibilityLabel="Hapus pengingat">
                    <Trash2 size={16} color={Palette.mutedText} />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>
      ) : null}

      {/* Finance Modal */}
      <Modal
        visible={financeModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setFinanceModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setFinanceModalOpen(false)}
          />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Catat Transaksi Kolam</Text>

            <View style={styles.typeToggleRow}>
              {(['EXPENSE', 'INCOME'] as FinanceTransactionType[]).map((t) => (
                <Pressable
                  key={t}
                  onPress={() => {
                    setTxType(t);
                    setTxCategory(
                      t === 'EXPENSE' ? 'FEED_PURCHASE' : 'HARVEST_SALE'
                    );
                  }}
                  style={[
                    styles.typeChip,
                    txType === t && styles.typeChipActive,
                  ]}>
                  <Text
                    style={[
                      styles.typeChipText,
                      txType === t && styles.typeChipTextActive,
                    ]}>
                    {t === 'EXPENSE' ? 'Pengeluaran' : 'Pemasukan'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Kategori</Text>
            <View style={styles.catGrid}>
              {(txType === 'EXPENSE'
                ? EXPENSE_CATEGORIES
                : INCOME_CATEGORIES
              ).map((c) => (
                <Pressable
                  key={c.value}
                  onPress={() => setTxCategory(c.value)}
                  style={[
                    styles.catChip,
                    txCategory === c.value && styles.catChipActive,
                  ]}>
                  <Text
                    style={[
                      styles.catChipText,
                      txCategory === c.value && styles.catChipTextActive,
                    ]}>
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Nominal (Rp)</Text>
            <TextInput
              value={txAmount}
              onChangeText={setTxAmount}
              keyboardType="numeric"
              style={styles.input}
              placeholder="Contoh: 150000"
              placeholderTextColor={Palette.mutedText}
            />

            <Text style={styles.inputLabel}>Catatan</Text>
            <TextInput
              value={txNotes}
              onChangeText={setTxNotes}
              style={styles.input}
              placeholder="Contoh: Pelet Hi-Pro 10 kg"
              placeholderTextColor={Palette.mutedText}
            />

            <Text style={styles.inputLabel}>Tanggal (YYYY-MM-DD)</Text>
            <TextInput
              value={txDate}
              onChangeText={setTxDate}
              style={styles.input}
              placeholder="2026-12-03"
              placeholderTextColor={Palette.mutedText}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setFinanceModalOpen(false)}
                style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveFinance}
                style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>Simpan</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Reminder Modal */}
      <Modal
        visible={reminderModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setReminderModalOpen(false)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setReminderModalOpen(false)}
          />
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Tambah Pengingat Perawatan</Text>

            <Text style={styles.inputLabel}>Nama Tugas</Text>
            <TextInput
              value={remTitle}
              onChangeText={setRemTitle}
              style={styles.input}
              placeholder="Contoh: Kuras Air 30% & Cuci Filter"
              placeholderTextColor={Palette.mutedText}
            />

            <Text style={styles.inputLabel}>Kategori</Text>
            <View style={styles.catGrid}>
              {(
                ['MAINTENANCE', 'HEALTH_CHECK', 'HARVEST'] as ActivityCategory[]
              ).map((cat) => (
                <Pressable
                  key={cat}
                  onPress={() => setRemCategory(cat)}
                  style={[
                    styles.catChip,
                    remCategory === cat && styles.catChipActive,
                  ]}>
                  <Text
                    style={[
                      styles.catChipText,
                      remCategory === cat && styles.catChipTextActive,
                    ]}>
                    {ACTIVITY_CATEGORY_LABELS[cat]}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={styles.inputLabel}>Tanggal Jatuh Tempo (YYYY-MM-DD)</Text>
            <TextInput
              value={remDueDate}
              onChangeText={setRemDueDate}
              style={styles.input}
              placeholder="2026-12-05"
              placeholderTextColor={Palette.mutedText}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setReminderModalOpen(false)}
                style={styles.modalCancelBtn}>
                <Text style={styles.modalCancelText}>Batal</Text>
              </Pressable>
              <Pressable
                onPress={handleSaveReminder}
                style={styles.modalSaveBtn}>
                <Text style={styles.modalSaveText}>Simpan & Jadwalkan</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  sectionStack: {
    gap: Spacing.md,
  },
  fcrHeroCard: {
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: 16,
    borderWidth: 1,
    borderColor: 'rgba(0, 184, 217, 0.28)',
    ...ElevatedShadow,
  },
  fcrHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  fcrEyebrow: {
    fontSize: 11,
    fontFamily: FontFamily.semiBold,
    color: Palette.electricCyan,
    letterSpacing: 0.9,
  },
  fcrValue: {
    fontSize: 38,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
    marginTop: 4,
  },
  fcrStatsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fcrStatBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: Radii.md,
    padding: 10,
    gap: 2,
  },
  fcrStatLabel: {
    fontSize: 10,
    fontFamily: FontFamily.medium,
    color: Palette.textOnDarkMuted,
  },
  fcrStatValue: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
    color: Palette.textOnDark,
  },
  card: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    gap: 10,
    ...CardShadow,
  },
  cardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  cardDesc: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  inputCol: {
    flex: 1,
    gap: 6,
  },
  inputLabel: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  input: {
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    backgroundColor: Palette.surfaceElevated,
    paddingHorizontal: 12,
    fontSize: 14,
    fontFamily: FontFamily.medium,
    color: Palette.primaryText,
  },
  financeSummaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  financeKpiCard: {
    flex: 1,
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 4,
    ...CardShadow,
  },
  financeKpiLabel: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  financeKpiValue: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
  },
  netCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...CardShadow,
  },
  netLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  netLabel: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  netValue: {
    fontSize: 16,
    fontFamily: FontFamily.bold,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.primaryNavy,
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: Radii.pill,
  },
  addBtnText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDark,
  },
  pressed: {
    opacity: 0.85,
  },
  emptyCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.xl,
    alignItems: 'center',
    gap: 6,
  },
  emptyTitle: {
    fontSize: 15,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
  },
  emptyDesc: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  listGap: {
    gap: 10,
  },
  txCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  txLeft: {
    flex: 1,
    gap: 2,
  },
  txCategory: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  txNotes: {
    fontSize: 12,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  txDate: {
    fontSize: 11,
    fontFamily: FontFamily.medium,
    color: Palette.mutedText,
  },
  txRight: {
    alignItems: 'flex-end',
    gap: 6,
  },
  txAmount: {
    fontSize: 14,
    fontFamily: FontFamily.bold,
  },
  quickChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.lightCyan,
    borderWidth: 1,
    borderColor: '#B2EBF2',
    borderRadius: Radii.pill,
    paddingHorizontal: 12,
    minHeight: 36,
  },
  quickChipText: {
    fontSize: 12,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryBlue,
  },
  activityCard: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  activityCheckArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  activityMeta: {
    flex: 1,
    gap: 2,
  },
  activityTitle: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.primaryText,
  },
  activityTitleDone: {
    textDecorationLine: 'line-through',
    color: Palette.mutedText,
  },
  activitySub: {
    fontSize: 11,
    fontFamily: FontFamily.regular,
    color: Palette.secondaryText,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 28, 46, 0.55)',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  modalBox: {
    backgroundColor: Palette.surface,
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontFamily: FontFamily.bold,
    color: Palette.primaryText,
    marginBottom: 4,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeChipActive: {
    backgroundColor: Palette.primaryNavy,
    borderColor: Palette.primaryNavy,
  },
  typeChipText: {
    fontSize: 13,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  typeChipTextActive: {
    color: Palette.textOnDark,
  },
  catGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  catChip: {
    paddingHorizontal: 12,
    minHeight: 36,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catChipActive: {
    backgroundColor: Palette.lightCyan,
    borderColor: Palette.electricCyan,
  },
  catChipText: {
    fontSize: 12,
    fontFamily: FontFamily.medium,
    color: Palette.secondaryText,
  },
  catChipTextActive: {
    color: Palette.primaryNavy,
    fontFamily: FontFamily.semiBold,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  modalCancelBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.secondaryText,
  },
  modalSaveBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radii.md,
    backgroundColor: Palette.primaryNavy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveText: {
    fontSize: 14,
    fontFamily: FontFamily.semiBold,
    color: Palette.textOnDark,
  },
});
