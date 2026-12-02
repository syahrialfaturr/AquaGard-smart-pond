import { WaterStatusLevel } from '@/constants/colors';
import { MOCK_SENSOR_SERIES } from '@/data/mockAnalyticsData';
import {
  SCENARIO_TELEMETRY,
  SENSOR_METADATA,
} from '@/data/mockSensorData';
import { FeedingSchedule, InterlockEvaluation } from '@/types/feeding';
import {
  SensorHistorySeries,
  SensorKey,
  SensorReading,
  SensorThresholds,
  SimulationScenario,
  TimeRangeFilter,
  WaterQualitySnapshot,
} from '@/types/sensor';

export function formatTime24To12(time24: string): string {
  const [hourStr, minStr] = time24.split(':');
  const hourNum = parseInt(hourStr ?? '7', 10);
  const minute = (minStr ?? '00').padStart(2, '0');
  const period = hourNum >= 12 ? 'PM' : 'AM';
  const hour12 = hourNum % 12 === 0 ? 12 : hourNum % 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${period}`;
}

export function getTimeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function evaluateTemperatureStatus(
  temp: number,
  thresholds: SensorThresholds
): WaterStatusLevel {
  if (temp < thresholds.minTemperature || temp > thresholds.maxTemperature) {
    return 'DANGER';
  }
  const warningBuffer = 0.8;
  if (
    temp <= thresholds.minTemperature + warningBuffer ||
    temp >= thresholds.maxTemperature - warningBuffer
  ) {
    return 'WARNING';
  }
  return 'OPTIMAL';
}

export function evaluateUpperBoundStatus(
  value: number,
  maxAllowed: number
): WaterStatusLevel {
  if (value > maxAllowed) {
    return 'DANGER';
  }
  if (value >= maxAllowed * 0.85) {
    return 'WARNING';
  }
  return 'OPTIMAL';
}

export function getOverallWaterStatus(
  statuses: WaterStatusLevel[]
): WaterStatusLevel {
  if (statuses.includes('DANGER')) return 'DANGER';
  if (statuses.includes('WARNING')) return 'WARNING';
  return 'OPTIMAL';
}

export function buildLiveWaterQualitySnapshot(input: {
  temperature: number;
  tds: number;
  turbidity: number;
  feedStockPct: number;
  thresholds: SensorThresholds;
  lastUpdated: string;
  isSimulated?: boolean;
}): {
  snapshot: WaterQualitySnapshot;
  readings: SensorReading[];
} {
  const {
    temperature,
    tds,
    turbidity,
    feedStockPct,
    thresholds,
    lastUpdated,
    isSimulated = false,
  } = input;

  const tempStatus = evaluateTemperatureStatus(temperature, thresholds);
  const tdsStatus = evaluateUpperBoundStatus(tds, thresholds.maxTds);
  const turbidityStatus = evaluateUpperBoundStatus(turbidity, thresholds.maxTurbidity);

  const overallStatus = getOverallWaterStatus([
    tempStatus,
    tdsStatus,
    turbidityStatus,
  ]);

  let statusHeadline = 'Optimal Pond Conditions';
  let statusDescription =
    'All monitored water parameters are balanced and safe for scheduled feeding.';

  if (overallStatus === 'WARNING') {
    statusHeadline = 'Elevated Parameter Notice';
    statusDescription =
      'One or more readings are approaching safety limits. Monitor water clarity and thermal drift.';
  } else if (overallStatus === 'DANGER') {
    statusHeadline = 'Critical Water Threshold Exceeded';
    statusDescription =
      'Critical water condition detected. Safety Interlock delays automated feeding to prevent stress.';
  }

  const readings: SensorReading[] = [
    {
      key: 'temperature',
      ...SENSOR_METADATA.temperature,
      value: temperature,
      status: tempStatus,
      trendText: isSimulated ? 'Simulated' : 'Live DS18B20',
      trendDirection: 'stable',
      safeRangeLabel: `${thresholds.minTemperature.toFixed(1)} – ${thresholds.maxTemperature.toFixed(1)} °C`,
    },
    {
      key: 'tds',
      ...SENSOR_METADATA.tds,
      value: tds,
      status: tdsStatus,
      trendText: isSimulated ? 'Simulated' : 'Live TDS probe',
      trendDirection: 'stable',
      safeRangeLabel: `≤ ${thresholds.maxTds} ppm`,
    },
    {
      key: 'turbidity',
      ...SENSOR_METADATA.turbidity,
      value: turbidity,
      status: turbidityStatus,
      trendText: isSimulated ? 'Simulated' : 'Live NTU probe',
      trendDirection: 'stable',
      safeRangeLabel: `≤ ${thresholds.maxTurbidity} NTU`,
    },
  ];

  return {
    snapshot: {
      temperature,
      tds,
      turbidity,
      feedStockPct,
      lastUpdated,
      overallStatus,
      statusHeadline,
      statusDescription,
      isSimulated,
    },
    readings,
  };
}

export function buildWaterQualitySnapshot(
  scenario: SimulationScenario,
  thresholds: SensorThresholds,
  lastUpdated: string
): {
  snapshot: WaterQualitySnapshot;
  readings: SensorReading[];
} {
  const telemetry = SCENARIO_TELEMETRY[scenario];
  return buildLiveWaterQualitySnapshot({
    temperature: telemetry.temperature,
    tds: telemetry.tds,
    turbidity: telemetry.turbidity,
    feedStockPct: 78,
    thresholds,
    lastUpdated,
    isSimulated: true,
  });
}

export function evaluateSafetyInterlock(
  interlockEnabled: boolean,
  snapshot: WaterQualitySnapshot,
  thresholds: SensorThresholds
): InterlockEvaluation {
  const breached: string[] = [];

  if (snapshot.temperature < thresholds.minTemperature) {
    breached.push(
      `Temperature (${snapshot.temperature.toFixed(1)} °C) below ${thresholds.minTemperature.toFixed(1)} °C`
    );
  } else if (snapshot.temperature > thresholds.maxTemperature) {
    breached.push(
      `Temperature (${snapshot.temperature.toFixed(1)} °C) above ${thresholds.maxTemperature.toFixed(1)} °C`
    );
  }

  if (snapshot.tds > thresholds.maxTds) {
    breached.push(
      `TDS (${snapshot.tds} ppm) exceeds ${thresholds.maxTds} ppm`
    );
  }

  if (snapshot.turbidity > thresholds.maxTurbidity) {
    breached.push(
      `Turbidity (${snapshot.turbidity} NTU) exceeds ${thresholds.maxTurbidity} NTU`
    );
  }

  const nowTime = new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  if (!interlockEnabled) {
    return {
      enabled: false,
      permitted: true,
      stateLabel: 'Bypassed · Protection Disabled',
      reason:
        breached.length > 0
          ? `Interlock disabled by user. Warning: ${breached.join('; ')}.`
          : 'Safety Interlock is disabled. Scheduled and manual feedings execute without threshold gating.',
      breachedParameters: breached,
      evaluatedAt: nowTime,
    };
  }

  if (breached.length > 0) {
    return {
      enabled: true,
      permitted: false,
      stateLabel: 'Triggered · Feeding Delayed',
      reason: `Feeding blocked by simulated ESP32 interlock: ${breached.join(' · ')}.`,
      breachedParameters: breached,
      evaluatedAt: nowTime,
    };
  }

  return {
    enabled: true,
    permitted: true,
    stateLabel: 'Armed · Feeding Permitted',
    reason:
      'Simulated water quality check passed all configured thresholds. Safe for feeding cycle.',
    breachedParameters: [],
    evaluatedAt: nowTime,
  };
}

export function getSensorHistory(
  key: SensorKey,
  range: TimeRangeFilter,
  currentReadingValue: number
): SensorHistorySeries {
  const basePoints = MOCK_SENSOR_SERIES[key][range];
  const lastBaseValue = basePoints[basePoints.length - 1]?.value ?? currentReadingValue;
  const delta = currentReadingValue - lastBaseValue;

  const adjustedPoints = basePoints.map((pt, idx) => {
    const weight = (idx + 1) / basePoints.length;
    const raw = pt.value + delta * weight;
    const rounded =
      key === 'temperature' ? Math.round(raw * 10) / 10 : Math.round(raw);
    return {
      ...pt,
      value: rounded,
    };
  });

  const values = adjustedPoints.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const avgRaw = values.reduce((acc, v) => acc + v, 0) / values.length;
  const avg =
    key === 'temperature' ? Math.round(avgRaw * 10) / 10 : Math.round(avgRaw);

  return {
    key,
    range,
    points: adjustedPoints,
    min,
    avg,
    max,
  };
}

export function getNextActiveSchedule(
  schedules: FeedingSchedule[]
): FeedingSchedule | null {
  const active = schedules
    .filter((s) => s.active)
    .sort((a, b) => a.time24.localeCompare(b.time24));

  if (active.length === 0) return null;

  const now = new Date();
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  const upcomingToday = active.find((item) => {
    const [h, m] = item.time24.split(':').map((n) => parseInt(n, 10));
    return h * 60 + m > currentMinutes;
  });

  return upcomingToday ?? active[0];
}
