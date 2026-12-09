import { WaterStatusLevel } from '@/constants/colors';
import { PortionSize } from '@/types/feeding';
import { SensorThresholds } from '@/types/sensor';

export interface MqttTelemetryPayload {
  temp_c: number;
  tds_ppm: number;
  turbidity_ntu: number;
  feed_stock_pct: number;
  water_status: WaterStatusLevel;
  timestamp: number;
}

export type MqttEventType =
  | 'FEEDING_SUCCESS'
  | 'FEEDING_DELAYED_BAD_WATER'
  | 'LOW_FEED_ALERT'
  | 'WATER_DANGER_ALERT';

export interface MqttEventPayload {
  event: MqttEventType;
  portion?: 'SMALL' | 'MEDIUM' | 'LARGE';
  grams?: number;
  message?: string;
  timestamp?: number;
}

export interface MqttConfigPayload {
  min_temp: number;
  max_temp: number;
  max_tds: number;
  max_turbidity: number;
  auto_hold_feeding: boolean;
  feeding_schedules: string[];
}

export interface MqttCommandPayload {
  action: 'FEED_NOW' | 'TEST_SERVO';
  portion: 'SMALL' | 'MEDIUM' | 'LARGE';
}

export function getMqttTopics(deviceId: string) {
  const prefix = `aquaguard/${deviceId}`;
  return {
    telemetry: `${prefix}/telemetry`,
    command: `${prefix}/command`,
    config: `${prefix}/config`,
    events: `${prefix}/events`,
  };
}

export function toMqttPortion(portion: PortionSize): 'SMALL' | 'MEDIUM' | 'LARGE' {
  if (portion === 'Small') return 'SMALL';
  if (portion === 'Large') return 'LARGE';
  return 'MEDIUM';
}

export function buildMqttConfigPayload(
  thresholds: SensorThresholds,
  autoHoldFeeding: boolean,
  feedingSchedules: string[]
): MqttConfigPayload {
  return {
    min_temp: thresholds.minTemperature,
    max_temp: thresholds.maxTemperature,
    max_tds: thresholds.maxTds,
    max_turbidity: thresholds.maxTurbidity,
    auto_hold_feeding: autoHoldFeeding,
    feeding_schedules: feedingSchedules,
  };
}

export function parseTelemetryMessage(raw: string): MqttTelemetryPayload | null {
  try {
    const parsed = JSON.parse(raw);
    const temp = Number(parsed.temp_c);
    const tds = Number(parsed.tds_ppm);
    const turbidity = Number(parsed.turbidity_ntu);
    const feedStock = Number(parsed.feed_stock_pct ?? 0);

    if (Number.isNaN(temp) || Number.isNaN(tds) || Number.isNaN(turbidity)) {
      return null;
    }

    const rawStatus = String(parsed.water_status ?? 'OPTIMAL').toUpperCase();
    const waterStatus: WaterStatusLevel =
      rawStatus === 'DANGER' || rawStatus === 'WARNING' ? rawStatus : 'OPTIMAL';

    return {
      temp_c: temp,
      tds_ppm: tds,
      turbidity_ntu: turbidity,
      feed_stock_pct: Math.max(0, Math.min(100, Math.round(feedStock))),
      water_status: waterStatus,
      timestamp: Number(parsed.timestamp) || Math.floor(Date.now() / 1000),
    };
  } catch {
    return null;
  }
}

export function parseEventMessage(raw: string): MqttEventPayload | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  try {
    const parsed = JSON.parse(trimmed);
    if (parsed && typeof parsed.event === 'string') {
      return {
        event: parsed.event as MqttEventType,
        portion: parsed.portion,
        grams: typeof parsed.grams === 'number' ? parsed.grams : undefined,
        message: typeof parsed.message === 'string' ? parsed.message : undefined,
        timestamp: typeof parsed.timestamp === 'number' ? parsed.timestamp : undefined,
      };
    }
  } catch {
    // Plain-text event name fallback (e.g. "FEEDING_DELAYED_BAD_WATER")
  }

  return {
    event: trimmed as MqttEventType,
  };
}
