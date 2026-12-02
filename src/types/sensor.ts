import { WaterStatusLevel } from '@/constants/colors';

export type SensorKey = 'temperature' | 'tds' | 'turbidity';

export type TimeRangeFilter = '24h' | '7d' | '30d';

export type SimulationScenario = 'optimal' | 'warning' | 'danger';

export interface SensorReading {
  key: SensorKey;
  label: string;
  shortLabel: string;
  sensorModel: string;
  value: number;
  unit: string;
  decimals: number;
  status: WaterStatusLevel;
  trendText: string;
  trendDirection: 'up' | 'down' | 'stable';
  safeRangeLabel: string;
  description: string;
}

export interface SensorThresholds {
  minTemperature: number; // °C
  maxTemperature: number; // °C
  maxTds: number; // ppm
  maxTurbidity: number; // NTU
}

export interface HistoryPoint {
  label: string;
  timestamp: string;
  value: number;
}

export interface SensorHistorySeries {
  key: SensorKey;
  range: TimeRangeFilter;
  points: HistoryPoint[];
  min: number;
  avg: number;
  max: number;
}

export interface WaterQualitySnapshot {
  temperature: number;
  tds: number;
  turbidity: number;
  feedStockPct: number;
  lastUpdated: string;
  overallStatus: WaterStatusLevel;
  statusHeadline: string;
  statusDescription: string;
  isSimulated: boolean;
}

export interface PondAlert {
  id: string;
  title: string;
  message: string;
  severity: WaterStatusLevel | 'INFO';
  timestamp: string;
  read: boolean;
}
