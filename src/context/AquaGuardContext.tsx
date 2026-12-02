import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  DEFAULT_DEVICE_CONFIG,
  DEFAULT_NOTIFICATION_SETTINGS,
  DEFAULT_POND_PROFILE,
  DEFAULT_THRESHOLDS,
  DEFAULT_USER_PROFILE,
  INITIAL_ALERTS,
} from '@/data/mockSensorData';
import {
  INITIAL_FEEDING_HISTORY,
  INITIAL_FEEDING_SCHEDULES,
} from '@/data/mockFeedingData';
import {
  buildWaterQualitySnapshot,
  evaluateSafetyInterlock,
  formatTime24To12,
  getNextActiveSchedule,
} from '@/services/mockService';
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
  PondAlert,
  SensorReading,
  SensorThresholds,
  SimulationScenario,
  WaterQualitySnapshot,
} from '@/types/sensor';

interface AquaGuardContextValue {
  // User & Pond & Device
  userProfile: UserProfile;
  setUserProfile: React.Dispatch<React.SetStateAction<UserProfile>>;
  pondProfile: PondProfile;
  setPondProfile: React.Dispatch<React.SetStateAction<PondProfile>>;
  deviceConfig: DeviceConfig;
  notificationSettings: NotificationSettings;
  setNotificationSettings: React.Dispatch<React.SetStateAction<NotificationSettings>>;

  // Simulation & Telemetry
  scenario: SimulationScenario;
  setScenario: (scenario: SimulationScenario) => void;
  refreshTelemetry: () => void;
  isRefreshing: boolean;
  snapshot: WaterQualitySnapshot;
  readings: SensorReading[];
  thresholds: SensorThresholds;
  updateThresholds: (next: SensorThresholds) => void;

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
  runDueScheduleInterlockSimulation: (schedule: FeedingSchedule) => {
    permitted: boolean;
    evaluation: InterlockEvaluation;
  };
}

const AquaGuardContext = createContext<AquaGuardContextValue | null>(null);

export function AquaGuardProvider({ children }: { children: React.ReactNode }) {
  const [userProfile, setUserProfile] = useState<UserProfile>(DEFAULT_USER_PROFILE);
  const [pondProfile, setPondProfile] = useState<PondProfile>(DEFAULT_POND_PROFILE);
  const [deviceConfig, setDeviceConfig] = useState<DeviceConfig>(DEFAULT_DEVICE_CONFIG);
  const [notificationSettings, setNotificationSettings] =
    useState<NotificationSettings>(DEFAULT_NOTIFICATION_SETTINGS);

  const [scenario, setScenarioState] = useState<SimulationScenario>('optimal');
  const [lastUpdated, setLastUpdated] = useState<string>('Updated just now');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [thresholds, setThresholds] = useState<SensorThresholds>(DEFAULT_THRESHOLDS);
  const [interlockEnabled, setInterlockEnabledState] = useState<boolean>(true);

  const [alerts, setAlerts] = useState<PondAlert[]>(INITIAL_ALERTS);
  const [schedules, setSchedules] = useState<FeedingSchedule[]>(
    INITIAL_FEEDING_SCHEDULES
  );
  const [history, setHistory] = useState<FeedingHistoryItem[]>(
    INITIAL_FEEDING_HISTORY
  );

  const { snapshot, readings } = useMemo(
    () => buildWaterQualitySnapshot(scenario, thresholds, lastUpdated),
    [scenario, thresholds, lastUpdated]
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

  const pushAlert = useCallback(
    (alert: Omit<PondAlert, 'id' | 'timestamp' | 'read'>) => {
      const nowLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setAlerts((prev) => [
        {
          ...alert,
          id: `alert-${Date.now()}`,
          timestamp: `Today, ${nowLabel}`,
          read: false,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const setScenario = useCallback(
    (nextScenario: SimulationScenario) => {
      setScenarioState(nextScenario);
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      });
      setLastUpdated(`Simulated at ${timeLabel}`);
      setDeviceConfig((prev) => ({ ...prev, lastSync: `Simulated at ${timeLabel}` }));

      if (nextScenario === 'danger') {
        pushAlert({
          title: 'Simulated Critical Water Alert',
          message:
            'Simulated readings exceeded safe thresholds. Safety Interlock armed to delay feeding.',
          severity: 'DANGER',
        });
      } else if (nextScenario === 'warning') {
        pushAlert({
          title: 'Simulated Elevated Parameter Notice',
          message:
            'Simulated temperature and turbidity are approaching configured thresholds.',
          severity: 'WARNING',
        });
      } else {
        pushAlert({
          title: 'Simulated Optimal Conditions Restored',
          message: 'All simulated sensor readings are within configured thresholds.',
          severity: 'OPTIMAL',
        });
      }
    },
    [pushAlert]
  );

  const refreshTelemetry = useCallback(() => {
    setIsRefreshing(true);
    setTimeout(() => {
      const timeLabel = new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      setLastUpdated(`Synced at ${timeLabel}`);
      setDeviceConfig((prev) => ({ ...prev, lastSync: `Simulated sync ${timeLabel}` }));
      setIsRefreshing(false);
    }, 550);
  }, []);

  const updateThresholds = useCallback((next: SensorThresholds) => {
    setThresholds(next);
  }, []);

  const setInterlockEnabled = useCallback(
    (enabled: boolean) => {
      setInterlockEnabledState(enabled);
      pushAlert({
        title: enabled ? 'Safety Interlock Enabled' : 'Safety Interlock Disabled',
        message: enabled
          ? 'Automated feeding will be verified against water quality thresholds.'
          : 'Protection bypassed. Feeding commands will proceed without water safety checks.',
        severity: enabled ? 'INFO' : 'WARNING',
      });
    },
    [pushAlert]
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
      const newItem: FeedingSchedule = {
        id: `sched-${Date.now()}`,
        time24: input.time24,
        timeLabel: formatTime24To12(input.time24),
        portion: input.portion,
        active: input.active,
        label: input.label?.trim() || 'Custom Ration',
      };
      setSchedules((prev) =>
        [...prev, newItem].sort((a, b) => a.time24.localeCompare(b.time24))
      );
    },
    []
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
      setSchedules((prev) =>
        prev
          .map((item) =>
            item.id === id
              ? {
                  ...item,
                  time24: input.time24,
                  timeLabel: formatTime24To12(input.time24),
                  portion: input.portion,
                  active: input.active,
                  label: input.label?.trim() || item.label || 'Feeding Ration',
                }
              : item
          )
          .sort((a, b) => a.time24.localeCompare(b.time24))
      );
    },
    []
  );

  const toggleScheduleActive = useCallback((id: string) => {
    setSchedules((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item
      )
    );
  }, []);

  const deleteSchedule = useCallback((id: string) => {
    setSchedules((prev) => prev.filter((item) => item.id !== id));
  }, []);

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
          title: 'Feeding Delayed by Safety Interlock',
          message: evaluation.reason,
          severity: 'DANGER',
        });
        return {
          executed: false,
          message: evaluation.reason,
        };
      }

      const entry: FeedingHistoryItem = {
        id: `hist-${Date.now()}`,
        executedAt: `Today, ${nowLabel}`,
        type: 'Manual',
        portion,
        status: 'Simulated',
        note: `Simulated ${portion} manual feeding logged in local state (physical MG996R servo not connected in Phase 1).`,
      };
      setHistory((prev) => [entry, ...prev]);
      return {
        executed: true,
        message: `Simulated ${portion} feeding request recorded. Physical servo hardware is not connected in Phase 1.`,
      };
    },
    [interlockEnabled, snapshot, thresholds, pushAlert]
  );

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
        status: evaluation.permitted ? 'Simulated' : 'Delayed (Interlock)',
        note: evaluation.permitted
          ? `Due schedule (${schedule.timeLabel}) passed simulated Safety Interlock. Feeding cycle logged.`
          : `Due schedule (${schedule.timeLabel}) delayed: ${evaluation.breachedParameters.join('; ')}`,
      };
      setHistory((prev) => [entry, ...prev]);

      pushAlert({
        title: evaluation.permitted
          ? 'Scheduled Interlock Check Passed'
          : 'Scheduled Feeding Delayed',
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

  const value = useMemo<AquaGuardContextValue>(
    () => ({
      userProfile,
      setUserProfile,
      pondProfile,
      setPondProfile,
      deviceConfig,
      notificationSettings,
      setNotificationSettings,
      scenario,
      setScenario,
      refreshTelemetry,
      isRefreshing,
      snapshot,
      readings,
      thresholds,
      updateThresholds,
      alerts,
      unreadAlertCount,
      markAllAlertsRead,
      interlockEnabled,
      setInterlockEnabled,
      interlockStatus,
      schedules,
      nextSchedule,
      history,
      addSchedule,
      updateSchedule,
      toggleScheduleActive,
      deleteSchedule,
      executeSimulatedManualFeed,
      runDueScheduleInterlockSimulation,
    }),
    [
      userProfile,
      pondProfile,
      deviceConfig,
      notificationSettings,
      scenario,
      setScenario,
      refreshTelemetry,
      isRefreshing,
      snapshot,
      readings,
      thresholds,
      updateThresholds,
      alerts,
      unreadAlertCount,
      markAllAlertsRead,
      interlockEnabled,
      setInterlockEnabled,
      interlockStatus,
      schedules,
      nextSchedule,
      history,
      addSchedule,
      updateSchedule,
      toggleScheduleActive,
      deleteSchedule,
      executeSimulatedManualFeed,
      runDueScheduleInterlockSimulation,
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
