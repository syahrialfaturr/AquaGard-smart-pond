import { useMemo } from 'react';
import { useAquaGuardContext } from '@/context/AquaGuardContext';
import { getSensorHistory } from '@/services/mockService';
import { SensorKey, TimeRangeFilter } from '@/types/sensor';

export function useWaterQuality(range: TimeRangeFilter = '24h') {
  const {
    snapshot,
    readings,
    thresholds,
    updateThresholds,
    scenario,
    setScenario,
    refreshTelemetry,
    isRefreshing,
    alerts,
    unreadAlertCount,
    markAllAlertsRead,
  } = useAquaGuardContext();

  const historyBySensor = useMemo(() => {
    const map = {} as Record<SensorKey, ReturnType<typeof getSensorHistory>>;
    readings.forEach((r) => {
      map[r.key] = getSensorHistory(r.key, range, r.value);
    });
    return map;
  }, [readings, range]);

  return {
    snapshot,
    readings,
    thresholds,
    updateThresholds,
    scenario,
    setScenario,
    refreshTelemetry,
    isRefreshing,
    historyBySensor,
    alerts,
    unreadAlertCount,
    markAllAlertsRead,
  };
}
