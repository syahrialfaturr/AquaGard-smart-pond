import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_DEVICE_CONFIG,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_POND_PROFILE,
  DEFAULT_THRESHOLDS,
  DEFAULT_USER_PROFILE,
} from '@/data/mockSensorData';
import { useAquaGuardMqtt } from '@/hooks/useAquaGuardMqtt';
import { isSupabaseConfigured } from '@/lib/supabase';
import {
  buildLiveWaterQualitySnapshot,
  evaluateSafetyInterlock,
  formatTime24To12,
  getNextActiveSchedule,
} from '@/services/mockService';
import { MqttEventPayload, MqttTelemetryPayload } from '@/services/mqttService';
import {
  requestNotificationPermissions,
  scheduleMaintenanceReminderNotification,
  sendLocalAlertNotification,
} from '@/services/notificationService';
import {
  createFeedingSchedule,
  createPondActivity,
  createPondFinance,
  deleteFeedingScheduleRow,
  deletePondActivityRow,
  deletePondFinanceRow,
  fetchFeedingLogs,
  fetchFeedingSchedules,
  fetchLatestTelemetry,
  fetchOrCreateDevice,
  fetchPondActivities,
  fetchPondFinances,
  fetchTotalGramsDispensed,
  insertFeedingLog,
  insertTelemetryLog,
  togglePondActivityRow,
  updateDeviceSettings,
  updateFeedingScheduleRow,
} from '@/services/supabaseService';
import {
  DeviceConfig,
  NotificationSettings,
  PondProfile,
  UserProfile,
} from '@/types/device';
import {
  FeedingHistoryItem,
  FeedingSchedule,
  InterlockEvaluation,
  PortionSize,
} from '@/types/feeding';
import {
  ActivityCategory,
  FinanceCategory,
  FinanceTransactionType,
  FishPresetConfig,
  FishPresetMode,
  PondActivityItem,
  PondFinanceItem,
} from '@/types/manager';
import {
  PondAlert,
  SensorReading,
  SensorThresholds,
  SimulationScenario,
  WaterQualitySnapshot,
} from '@/types/sensor';

export const FISH_PRESETS: FishPresetConfig[] = [
  {
    mode: 'KOI_HIAS',
    label: 'Ikan Koi / Hias',
    subtitle: '22.0 - 28.0 °C · TDS ≤ 350 ppm · ≤ 15 NTU',
    thresholds: {
      minTemperature: 22.0,
      maxTemperature: 28.0,
      maxTds: 350,
      maxTurbidity: 15,
    },
  },
  {
    mode: 'LELE_BIOFLOK',
    label: 'Lele Bioflok',
    subtitle: '25.0 - 31.0 °C · TDS ≤ 800 ppm · ≤ 45 NTU',
    thresholds: {
      minTemperature: 25.0,
      maxTemperature: 31.0,
      maxTds: 800,
      maxTurbidity: 45,
    },
  },
  {
    mode: 'NILA_GURAME',
    label: 'Nila / Gurame',
    subtitle: '24.0 - 30.0 °C · TDS ≤ 500 ppm · ≤ 25 NTU',
    thresholds: {
      minTemperature: 24.0,
      maxTemperature: 30.0,
      maxTds: 500,
      maxTurbidity: 25,
    },
  },
];

interface LiveTelemetryState {
  temperature: number;
  tds: number;
  turbidity: number;
  feedStockPct: number;
}

interface AquaGuardContextValue {
  // User & Pond & Device
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  pondProfile: PondProfile;
  setPondProfile: React.Dispatch<React.SetStateAction<PondProfile>>;
  deviceConfig: DeviceConfig;
  notificationSettings: NotificationSettings;
  setNotificationSettings: React.Dispatch<React.SetStateAction<NotificationSettings>>;
  presetMode: FishPresetMode;
  applyFishPreset: (mode: FishPresetMode) => void;

  // Live Telemetry & Thresholds
  scenario: SimulationScenario;
  setScenario: (scenario: SimulationScenario) => void;
  refreshTelemetry: () => void;
  isRefreshing: boolean;
  snapshot: WaterQualitySnapshot;
  readings: SensorReading[];
  thresholds: SensorThresholds;
  updateThresholds: (next: SensorThresholds) => void;
  reconnectMqtt: () => void;

  // Alerts
  alerts: PondAlert[];
  unreadAlertCount: number;
  markAllAlertsRead: () => void;

  // Safety Interlock & Feeding
  interlockEnabled: boolean;
  setInterlockEnabled: (enabled: boolean) => void;
  interlockStatus: InterlockEvaluation;
  schedules: FeedingSchedule[];
  nextSchedule: FeedingSchedule | null;
  history: FeedingHistoryItem[];
  totalGramsDispensed: number;
  servoCycleCount: number;
  addSchedule: (input: { time24: string; portion: PortionSize; active: boolean; label?: string }) => void;
  updateSchedule: (
    id: string,
    input: { time24: string; portion: PortionSize; active: boolean; label?: string }
  ) => void;
  toggleScheduleActive: (id: string) => void;
  deleteSchedule: (id: string) => void;
  executeSimulatedManualFeed: (portion: PortionSize) => {
    executed: boolean;
    message: string;
  };
  testServoMotor: () => {
    sent: boolean;
    message: string;
  };
  runDueScheduleInterlockSimulation: (schedule: FeedingSchedule) => {
    permitted: boolean;
    evaluation: InterlockEvaluation;
  };

  // Pond Manager (Maintenance & Finance)
  pondActivities: PondActivityItem[];
  addPondActivity: (input: {
    title: string;
    category: ActivityCategory;
    dueDate: string;
  }) => void;
  togglePondActivity: (id: string) => void;
  deletePondActivity: (id: string) => void;
  pondFinances: PondFinanceItem[];
  addPondFinance: (input: {
    transactionType: FinanceTransactionType;
    category: FinanceCategory;
    amountIdr: number;
    weightKg?: number | null;
    notes: string;
    transactionDate: string;
  }) => void;
  deletePondFinance: (id: string) => void;
}

const PORTION_GRAMS: Record<PortionSize, number> = {
  Small: 35,
  Medium: 60,
  Large: 95,
};

const EMPTY_TELEMETRY: LiveTelemetryState = {
  temperature: 0,
  tds: 0,
  turbidity: 0,
  feedStockPct: 0,
};

const AquaGuardContext = createContext<AquaGuardContextValue | null>(null);

export function AquaGuardProvider({ children }: { children: React.ReactNode }) {
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [pondProfile, setPondProfile] = useState<PondProfile>(DEFAULT_POND_PROFILE);
  const [deviceUuid, setDeviceUuid] = useState<string | undefined>(undefined);
  const [presetMode, setPresetMode] = useState<FishPresetMode>('KOI_HIAS');
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);

  const [scenario, setScenarioState] = useState<SimulationScenario>('optimal');
  const [liveTelemetry, setLiveTelemetry] = useState<LiveTelemetryState>(EMPTY_TELEMETRY);
  const [hasReceivedTelemetry, setHasReceivedTelemetry] = useState<boolean>(false);
  const [lastUpdated, setLastUpdated] = useState<string>('Waiting for device...');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [thresholds, setThresholds] = useState<SensorThresholds>(DEFAULT_THRESHOLDS);
  const [interlockEnabled, setInterlockEnabledState] = useState<boolean>(true);

  const [alerts, setAlerts] = useState<PondAlert[]>([]);
  const [schedules, setSchedules] = useState<FeedingSchedule[]>([]);
  const [history, setHistory] = useState<FeedingHistoryItem[]>([]);
  const [totalGramsDispensed, setTotalGramsDispensed] = useState<number>(0);
  const [servoCycleCount, setServoCycleCount] = useState<number>(0);
  const [pondActivities, setPondActivities] = useState<PondActivityItem[]>([]);
  const [pondFinances, setPondFinances] = useState<PondFinanceItem[]>([]);

  const deviceUuidRef = useRef<string | undefined>(undefined);
  const lastWaterStatusRef = useRef<string>('OPTIMAL');
  const lowFeedAlertedRef = useRef<boolean>(false);
  const notifSettingsRef = useRef<NotificationSettings>(notificationSettings);

  useEffect(() => {
    deviceUuidRef.current = deviceUuid;
  }, [deviceUuid]);

  useEffect(() => {
    notifSettingsRef.current = notificationSettings;
  }, [notificationSettings]);

  useEffect(() => {
    void requestNotificationPermissions();
  }, []);

  const pushAlert = useCallback(
    (alert: Omit<PondAlert, 'id' | 'timestamp' | 'read'>) => {
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setAlerts((prev) => [
        {
          ...alert,
          id: `alert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: `Today, ${nowLabel}`,
          read: false,
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  const handleMqttTelemetry = useCallback(
    (payload: MqttTelemetryPayload) => {
      setLiveTelemetry({
        temperature: payload.temp_c,
        tds: payload.tds_ppm,
        turbidity: payload.turbidity_ntu,
        feedStockPct: payload.feed_stock_pct,
      });
      setHasReceivedTelemetry(true);

      const timeLabel = new Date(
        payload.timestamp ? payload.timestamp * 1000 : Date.now()
      ).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLastUpdated(`Live · ${timeLabel}`);

      // Trigger local push notification on transition to DANGER
      if (
        payload.water_status === 'DANGER' &&
        lastWaterStatusRef.current !== 'DANGER' &&
        notifSettingsRef.current.criticalWaterAlerts
      ) {
        const msg = `Kualitas air bahaya/keruh (Suhu ${payload.temp_c.toFixed(1)}°C, TDS ${payload.tds_ppm} ppm, ${payload.turbidity_ntu} NTU).`;
        pushAlert({
          title: 'Peringatan Kualitas Air Bahaya',
          message: msg,
          severity: 'DANGER',
        });
        void sendLocalAlertNotification({
          title: 'AquaGuard: Kualitas Air Bahaya!',
          body: msg,
        });
      }
      lastWaterStatusRef.current = payload.water_status;

      // Trigger local push notification when feed stock drops below 15%
      if (payload.feed_stock_pct < 15 && !lowFeedAlertedRef.current) {
        lowFeedAlertedRef.current = true;
        const msg = `Sisa pakan di tabung tersisa ${payload.feed_stock_pct}%. Segera isi ulang dispenser.`;
        pushAlert({
          title: 'Stok Pakan Menipis (<15%)',
          message: msg,
          severity: 'WARNING',
        });
        void sendLocalAlertNotification({
          title: 'AquaGuard: Stok Pakan Menipis!',
          body: msg,
        });
      } else if (payload.feed_stock_pct >= 20) {
        lowFeedAlertedRef.current = false;
      }

      if (deviceUuidRef.current) {
        void insertTelemetryLog({
          deviceUuid: deviceUuidRef.current,
          temp_c: payload.temp_c,
          tds_ppm: payload.tds_ppm,
          turbidity_ntu: payload.turbidity_ntu,
          feed_stock_pct: payload.feed_stock_pct,
          water_status: payload.water_status,
        });
      }
    },
    [pushAlert]
  );

  const handleMqttEvent = useCallback(
    (payload: MqttEventPayload) => {
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const portionLabel: PortionSize =
        payload.portion === 'LARGE'
          ? 'Large'
          : payload.portion === 'SMALL'
            ? 'Small'
            : 'Medium';
      const grams = payload.grams ?? PORTION_GRAMS[portionLabel];

      if (payload.event === 'FEEDING_SUCCESS') {
        const entry: FeedingHistoryItem = {
          id: `hist-${Date.now()}`,
          executedAt: `Today, ${nowLabel}`,
          type: 'Scheduled',
          portion: portionLabel,
          status: 'Executed',
          note: payload.message ?? 'Pemberian pakan berhasil dieksekusi oleh ESP32.',
        };
        setHistory((prev) => [entry, ...prev]);
        setTotalGramsDispensed((prev) => prev + grams);
        setServoCycleCount((prev) => prev + 1);

        if (deviceUuidRef.current) {
          void insertFeedingLog({
            deviceUuid: deviceUuidRef.current,
            trigger_type: 'SCHEDULED',
            status: 'EXECUTED',
            grams_dispensed: grams,
            notes: entry.note,
          });
        }
      } else if (payload.event === 'FEEDING_DELAYED_BAD_WATER') {
        const note =
          payload.message ??
          'Pakan otomatis ditunda oleh ESP32 karena status air DANGER.';
        const entry: FeedingHistoryItem = {
          id: `hist-${Date.now()}`,
          executedAt: `Today, ${nowLabel}`,
          type: 'Scheduled',
          portion: portionLabel,
          status: 'Delayed (Interlock)',
          note,
        };
        setHistory((prev) => [entry, ...prev]);
        pushAlert({
          title: 'Pakan Ditunda (Air Bahaya)',
          message: note,
          severity: 'DANGER',
        });
        if (notifSettingsRef.current.interlockNotifications) {
          void sendLocalAlertNotification({
            title: 'AquaGuard: Pakan Ditunda Otomatis',
            body: note,
          });
        }

        if (deviceUuidRef.current) {
          void insertFeedingLog({
            deviceUuid: deviceUuidRef.current,
            trigger_type: 'SCHEDULED',
            status: 'DELAYED_WATER_DANGER',
            grams_dispensed: 0,
            notes: note,
          });
        }
      } else if (payload.event === 'LOW_FEED_ALERT') {
        const msg =
          payload.message ?? 'Stok pakan tabung di bawah 15%. Segera isi ulang.';
        pushAlert({
          title: 'Peringatan Stok Pakan Rendah',
          message: msg,
          severity: 'WARNING',
        });
        void sendLocalAlertNotification({
          title: 'AquaGuard: Stok Pakan < 15%',
          body: msg,
        });
      } else if (payload.event === 'WATER_DANGER_ALERT') {
        const msg =
          payload.message ??
          'ESP32 mendeteksi parameter air DANGER. Periksa kolam segera.';
        pushAlert({
          title: 'Peringatan Air Bahaya',
          message: msg,
          severity: 'DANGER',
        });
        if (notifSettingsRef.current.criticalWaterAlerts) {
          void sendLocalAlertNotification({
            title: 'AquaGuard: Air Kolam Bahaya!',
            body: msg,
          });
        }
      }
    },
    [pushAlert]
  );

  const {
    connectionState: mqttState,
    isDeviceOnline,
    publishFeedNow,
    publishTestServo,
    publishUpdateSchedule,
    publishUpdateThreshold,
    reconnect: reconnectMqtt,
  } = useAquaGuardMqtt({
    deviceId: DEFAULT_DEVICE_CONFIG.deviceId,
    onTelemetry: handleMqttTelemetry,
    onEvent: handleMqttEvent,
  });

  const loadFromSupabase = useCallback(async () => {
    if (!isSupabaseConfigured) return;

    const device = await fetchOrCreateDevice(DEFAULT_DEVICE_CONFIG.deviceId);
    if (!device) return;

    setDeviceUuid(device.id);
    setPresetMode(device.preset_mode);
    setPondProfile((prev) => ({
      ...prev,
      pondName: device.pond_name || prev.pondName,
    }));
    setInterlockEnabledState(device.auto_hold_feeding);
    if (device.thresholds) {
      setThresholds(device.thresholds);
    }

    const [
      latest,
      dbSchedules,
      dbLogs,
      gramsSummary,
      dbActivities,
      dbFinances,
    ] = await Promise.all([
      fetchLatestTelemetry(device.id),
      fetchFeedingSchedules(device.id),
      fetchFeedingLogs(device.id),
      fetchTotalGramsDispensed(device.id),
      fetchPondActivities(device.id),
      fetchPondFinances(device.id),
    ]);

    if (latest) {
      setLiveTelemetry({
        temperature: latest.temp_c,
        tds: latest.tds_ppm,
        turbidity: latest.turbidity_ntu,
        feedStockPct: latest.feed_stock_pct,
      });
      setHasReceivedTelemetry(true);
      const timeLabel = new Date(latest.recorded_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastUpdated(`Synced · ${timeLabel}`);
    }

    setSchedules(dbSchedules);
    setHistory(dbLogs);
    setTotalGramsDispensed(gramsSummary.totalGrams);
    setServoCycleCount(gramsSummary.executedCount);
    setPondActivities(dbActivities);
    setPondFinances(dbFinances);
  }, []);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (active) {
        void loadFromSupabase();
      }
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadFromSupabase]);

  const deviceConfig = useMemo<DeviceConfig>(
    () => ({
      ...DEFAULT_DEVICE_CONFIG,
      deviceUuid,
      mqttState,
      esp32Status: isDeviceOnline
        ? 'Online'
        : mqttState === 'Reconnecting'
          ? 'Connecting'
          : 'Offline',
      connectionMode: isDeviceOnline
        ? 'MQTT Live'
        : isSupabaseConfigured
          ? 'Supabase Sync'
          : 'Offline',
      lastSync: lastUpdated,
    }),
    [deviceUuid, mqttState, isDeviceOnline, lastUpdated]
  );

  const { snapshot, readings } = useMemo(
    () =>
      buildLiveWaterQualitySnapshot({
        temperature: liveTelemetry.temperature,
        tds: liveTelemetry.tds,
        turbidity: liveTelemetry.turbidity,
        feedStockPct: liveTelemetry.feedStockPct,
        thresholds,
        lastUpdated: hasReceivedTelemetry ? lastUpdated : 'No telemetry yet',
        isSimulated: false,
      }),
    [liveTelemetry, thresholds, hasReceivedTelemetry, lastUpdated]
  );

  const interlockStatus = useMemo(
    () => evaluateSafetyInterlock(interlockEnabled, snapshot, thresholds),
    [interlockEnabled, snapshot, thresholds]
  );

  const nextSchedule = useMemo(() => getNextActiveSchedule(schedules), [schedules]);

  const unreadAlertCount = useMemo(
    () => alerts.filter((a) => !a.read).length,
    [alerts]
  );

  const setScenario = useCallback((nextScenario: SimulationScenario) => {
    setScenarioState(nextScenario);
  }, []);

  const refreshTelemetry = useCallback(() => {
    setIsRefreshing(true);
    if (mqttState === 'Disconnected') {
      reconnectMqtt();
    }
    void loadFromSupabase().finally(() => {
      setIsRefreshing(false);
    });
  }, [mqttState, reconnectMqtt, loadFromSupabase]);

  const activeScheduleTimes = useCallback(
    (list: FeedingSchedule[]) =>
      list.filter((s) => s.active).map((s) => s.time24),
    []
  );

  const updateThresholds = useCallback(
    (next: SensorThresholds) => {
      setThresholds(next);
      setPresetMode('CUSTOM');
      publishUpdateThreshold(next, interlockEnabled, activeScheduleTimes(schedules));
      if (deviceUuidRef.current) {
        void updateDeviceSettings(deviceUuidRef.current, {
          thresholds: next,
          preset_mode: 'CUSTOM',
        });
      }
    },
    [interlockEnabled, schedules, activeScheduleTimes, publishUpdateThreshold]
  );

  const applyFishPreset = useCallback(
    (mode: FishPresetMode) => {
      setPresetMode(mode);
      const found = FISH_PRESETS.find((p) => p.mode === mode);
      if (!found) return;

      setThresholds(found.thresholds);
      publishUpdateThreshold(
        found.thresholds,
        interlockEnabled,
        activeScheduleTimes(schedules)
      );
      if (deviceUuidRef.current) {
        void updateDeviceSettings(deviceUuidRef.current, {
          preset_mode: mode,
          thresholds: found.thresholds,
        });
      }
    },
    [interlockEnabled, schedules, activeScheduleTimes, publishUpdateThreshold]
  );

  const setInterlockEnabled = useCallback(
    (enabled: boolean) => {
      setInterlockEnabledState(enabled);
      publishUpdateThreshold(thresholds, enabled, activeScheduleTimes(schedules));
      if (deviceUuidRef.current) {
        void updateDeviceSettings(deviceUuidRef.current, {
          auto_hold_feeding: enabled,
        });
      }
      pushAlert({
        title: enabled ? 'Auto-Hold Feeding Aktif' : 'Auto-Hold Feeding Nonaktif',
        message: enabled
          ? 'Pemberian pakan otomatis ditunda jika status air DANGER.'
          : 'Proteksi interlock dimatikan. Pakan berjalan tanpa memeriksa status air.',
        severity: enabled ? 'INFO' : 'WARNING',
      });
    },
    [thresholds, schedules, activeScheduleTimes, publishUpdateThreshold, pushAlert]
  );

  const markAllAlertsRead = useCallback(() => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  }, []);

  const addSchedule = useCallback(
    (input: {
      time24: string;
      portion: PortionSize;
      active: boolean;
      label?: string;
    }) => {
      const optimisticId = `sched-${Date.now()}`;
      const newItem: FeedingSchedule = {
        id: optimisticId,
        time24: input.time24,
        timeLabel: formatTime24To12(input.time24),
        portion: input.portion,
        active: input.active,
        label: input.label?.trim() || 'Jadwal Pakan',
      };

      setSchedules((prev) => {
        const nextList = [...prev, newItem].sort((a, b) =>
          a.time24.localeCompare(b.time24)
        );
        publishUpdateSchedule(
          activeScheduleTimes(nextList),
          thresholds,
          interlockEnabled
        );
        return nextList;
      });

      if (deviceUuidRef.current) {
        void createFeedingSchedule(deviceUuidRef.current, input).then((created) => {
          if (created) {
            setSchedules((prev) =>
              prev.map((item) =>
                item.id === optimisticId ? { ...created, label: newItem.label } : item
              )
            );
          }
        });
      }
    },
    [activeScheduleTimes, thresholds, interlockEnabled, publishUpdateSchedule]
  );

  const updateSchedule = useCallback(
    (
      id: string,
      input: {
        time24: string;
        portion: PortionSize;
        active: boolean;
        label?: string;
      }
    ) => {
      setSchedules((prev) => {
        const nextList = prev
          .map((item) =>
            item.id === id
              ? {
                  ...item,
                  time24: input.time24,
                  timeLabel: formatTime24To12(input.time24),
                  portion: input.portion,
                  active: input.active,
                  label: input.label?.trim() || item.label || 'Jadwal Pakan',
                }
              : item
          )
          .sort((a, b) => a.time24.localeCompare(b.time24));

        publishUpdateSchedule(
          activeScheduleTimes(nextList),
          thresholds,
          interlockEnabled
        );
        return nextList;
      });

      void updateFeedingScheduleRow(id, input);
    },
    [activeScheduleTimes, thresholds, interlockEnabled, publishUpdateSchedule]
  );

  const toggleScheduleActive = useCallback(
    (id: string) => {
      let updatedTarget: FeedingSchedule | undefined;
      setSchedules((prev) => {
        const nextList = prev.map((item) => {
          if (item.id !== id) return item;
          updatedTarget = { ...item, active: !item.active };
          return updatedTarget;
        });

        publishUpdateSchedule(
          activeScheduleTimes(nextList),
          thresholds,
          interlockEnabled
        );
        return nextList;
      });

      if (updatedTarget) {
        void updateFeedingScheduleRow(id, {
          time24: updatedTarget.time24,
          portion: updatedTarget.portion,
          active: updatedTarget.active,
        });
      }
    },
    [activeScheduleTimes, thresholds, interlockEnabled, publishUpdateSchedule]
  );

  const deleteSchedule = useCallback(
    (id: string) => {
      setSchedules((prev) => {
        const nextList = prev.filter((item) => item.id !== id);
        publishUpdateSchedule(
          activeScheduleTimes(nextList),
          thresholds,
          interlockEnabled
        );
        return nextList;
      });

      void deleteFeedingScheduleRow(id);
    },
    [activeScheduleTimes, thresholds, interlockEnabled, publishUpdateSchedule]
  );

  const executeSimulatedManualFeed = useCallback(
    (portion: PortionSize) => {
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const evaluation = evaluateSafetyInterlock(
        interlockEnabled,
        snapshot,
        thresholds
      );

      if (!evaluation.permitted) {
        const entry: FeedingHistoryItem = {
          id: `hist-${Date.now()}`,
          executedAt: `Today, ${nowLabel}`,
          type: 'Manual',
          portion,
          status: 'Delayed (Interlock)',
          note: evaluation.reason,
        };
        setHistory((prev) => [entry, ...prev]);
        pushAlert({
          title: 'Pakan Ditunda oleh Auto-Hold Feeding',
          message: evaluation.reason,
          severity: 'DANGER',
        });

        if (deviceUuidRef.current) {
          void insertFeedingLog({
            deviceUuid: deviceUuidRef.current,
            trigger_type: 'MANUAL_APP',
            status: 'DELAYED_WATER_DANGER',
            grams_dispensed: 0,
            notes: evaluation.reason,
          });
        }

        return {
          executed: false,
          message: evaluation.reason,
        };
      }

      const published = publishFeedNow(portion);
      const grams = PORTION_GRAMS[portion];
      const note = published
        ? `Perintah tebar pakan (${portion}, ~${grams}g) terkirim ke ESP32 via MQTT.`
        : `Tebar pakan (${portion}, ~${grams}g) dicatat lokal (MQTT sedang offline).`;

      const entry: FeedingHistoryItem = {
        id: `hist-${Date.now()}`,
        executedAt: `Today, ${nowLabel}`,
        type: 'Manual',
        portion,
        status: 'Executed',
        note,
      };
      setHistory((prev) => [entry, ...prev]);
      setTotalGramsDispensed((prev) => prev + grams);
      setServoCycleCount((prev) => prev + 1);

      if (deviceUuidRef.current) {
        void insertFeedingLog({
          deviceUuid: deviceUuidRef.current,
          trigger_type: 'MANUAL_APP',
          status: 'EXECUTED',
          grams_dispensed: grams,
          notes: note,
        });
      }

      return {
        executed: true,
        message: note,
      };
    },
    [interlockEnabled, snapshot, thresholds, pushAlert, publishFeedNow]
  );

  const testServoMotor = useCallback(() => {
    const sent = publishTestServo();
    return {
      sent,
      message: sent
        ? 'Perintah simulasi putar Servo (0° -> 90° -> 0°) terkirim ke ESP32 via MQTT.'
        : 'MQTT belum terhubung. Periksa koneksi broker terlebih dahulu.',
    };
  }, [publishTestServo]);

  const runDueScheduleInterlockSimulation = useCallback(
    (schedule: FeedingSchedule) => {
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      const evaluation = evaluateSafetyInterlock(
        interlockEnabled,
        snapshot,
        thresholds
      );

      const entry: FeedingHistoryItem = {
        id: `hist-${Date.now()}`,
        executedAt: `Today, ${nowLabel}`,
        type: 'Interlock Check',
        portion: schedule.portion,
        status: evaluation.permitted ? 'Executed' : 'Delayed (Interlock)',
        note: evaluation.permitted
          ? `Jadwal (${schedule.timeLabel}) lolos pengecekan Auto-Hold Feeding.`
          : `Jadwal (${schedule.timeLabel}) ditunda: ${evaluation.breachedParameters.join('; ')}`,
      };
      setHistory((prev) => [entry, ...prev]);

      pushAlert({
        title: evaluation.permitted
          ? 'Pengecekan Interlock Lolos'
          : 'Jadwal Pakan Ditunda',
        message: entry.note,
        severity: evaluation.permitted ? 'OPTIMAL' : 'DANGER',
      });

      return {
        permitted: evaluation.permitted,
        evaluation,
      };
    },
    [interlockEnabled, snapshot, thresholds, pushAlert]
  );

  const addPondActivity = useCallback(
    (input: { title: string; category: ActivityCategory; dueDate: string }) => {
      const optimisticId = `act-${Date.now()}`;
      const newItem: PondActivityItem = {
        id: optimisticId,
        title: input.title,
        category: input.category,
        dueDate: input.dueDate,
        isCompleted: false,
      };
      setPondActivities((prev) =>
        [...prev, newItem].sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      );

      void scheduleMaintenanceReminderNotification({
        title: input.title,
        dueDateIso: input.dueDate,
      });

      if (deviceUuidRef.current) {
        void createPondActivity(deviceUuidRef.current, input).then((created) => {
          if (created) {
            setPondActivities((prev) =>
              prev.map((a) => (a.id === optimisticId ? created : a))
            );
          }
        });
      }
    },
    []
  );

  const togglePondActivity = useCallback((id: string) => {
    let nextCompleted = false;
    setPondActivities((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        nextCompleted = !item.isCompleted;
        return { ...item, isCompleted: nextCompleted };
      })
    );
    void togglePondActivityRow(id, nextCompleted);
  }, []);

  const deletePondActivity = useCallback((id: string) => {
    setPondActivities((prev) => prev.filter((item) => item.id !== id));
    void deletePondActivityRow(id);
  }, []);

  const addPondFinance = useCallback(
    (input: {
      transactionType: FinanceTransactionType;
      category: FinanceCategory;
      amountIdr: number;
      weightKg?: number | null;
      notes: string;
      transactionDate: string;
    }) => {
      const optimisticId = `fin-${Date.now()}`;
      const newItem: PondFinanceItem = {
        id: optimisticId,
        transactionType: input.transactionType,
        category: input.category,
        amountIdr: input.amountIdr,
        weightKg: input.weightKg ?? null,
        notes: input.notes,
        transactionDate: input.transactionDate,
      };
      setPondFinances((prev) => [newItem, ...prev]);

      if (deviceUuidRef.current) {
        void createPondFinance(deviceUuidRef.current, input).then((created) => {
          if (created) {
            setPondFinances((prev) =>
              prev.map((f) => (f.id === optimisticId ? created : f))
            );
          }
        });
      }
    },
    []
  );

  const deletePondFinance = useCallback((id: string) => {
    setPondFinances((prev) => prev.filter((item) => item.id !== id));
    void deletePondFinanceRow(id);
  }, []);

  const value = useMemo<AquaGuardContextValue>(
    () => ({
      userProfile,
      setUserProfile,
      pondProfile,
      setPondProfile,
      deviceConfig,
      notificationSettings,
      setNotificationSettings,
      presetMode,
      applyFishPreset,
      scenario,
      setScenario,
      refreshTelemetry,
      isRefreshing,
      snapshot,
      readings,
      thresholds,
      updateThresholds,
      reconnectMqtt,
      alerts,
      unreadAlertCount,
      markAllAlertsRead,
      interlockEnabled,
      setInterlockEnabled,
      interlockStatus,
      schedules,
      nextSchedule,
      history,
      totalGramsDispensed,
      servoCycleCount,
      addSchedule,
      updateSchedule,
      toggleScheduleActive,
      deleteSchedule,
      executeSimulatedManualFeed,
      testServoMotor,
      runDueScheduleInterlockSimulation,
      pondActivities,
      addPondActivity,
      togglePondActivity,
      deletePondActivity,
      pondFinances,
      addPondFinance,
      deletePondFinance,
    }),
    [
      userProfile,
      pondProfile,
      deviceConfig,
      notificationSettings,
      presetMode,
      applyFishPreset,
      scenario,
      setScenario,
      refreshTelemetry,
      isRefreshing,
      snapshot,
      readings,
      thresholds,
      updateThresholds,
      reconnectMqtt,
      alerts,
      unreadAlertCount,
      markAllAlertsRead,
      interlockEnabled,
      setInterlockEnabled,
      interlockStatus,
      schedules,
      nextSchedule,
      history,
      totalGramsDispensed,
      servoCycleCount,
      addSchedule,
      updateSchedule,
      toggleScheduleActive,
      deleteSchedule,
      executeSimulatedManualFeed,
      testServoMotor,
      runDueScheduleInterlockSimulation,
      pondActivities,
      addPondActivity,
      togglePondActivity,
      deletePondActivity,
      pondFinances,
      addPondFinance,
      deletePondFinance,
    ]
  );

  return (
    <AquaGuardContext.Provider value={value}>
      {children}
    </AquaGuardContext.Provider>
  );
}

export function useAquaGuardContext() {
  const ctx = useContext(AquaGuardContext);
  if (!ctx) {
    throw new Error('useAquaGuardContext must be used inside AquaGuardProvider');
  }
  return ctx;
}
