import { DeviceConfig, NotificationSettings, PondProfile, UserProfile } from '@/types/device';
import {
  PondAlert,
  SensorKey,
  SensorThresholds,
  SimulationScenario,
  TimeRangeFilter,
} from '@/types/sensor';

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: 'Rafi Pratama',
  role: 'Pond Owner',
};

export const DEFAULT_POND_PROFILE: PondProfile = {
  pondName: 'My Smart Pond',
  fishType: 'Koi & Tilapia',
  pondDescription: 'Outdoor Koi Pond · 3,500 L Concrete Basin',
};

export const DEFAULT_DEVICE_CONFIG: DeviceConfig = {
  deviceId: process.env.EXPO_PUBLIC_DEVICE_ID?.trim() || 'AG-ESP32-V1-0042',
  firmwareLabel: 'ESP32 MQTT + Supabase Live',
  connectionMode: 'Offline',
  esp32Status: 'Connecting',
  mqttState: 'Disconnected',
  lastSync: 'Waiting for telemetry...',
  inputHardware: [
    'ESP32 DevKit V1',
    'DS18B20 Waterproof Temperature Sensor',
    'TDS Sensor V1.0',
    'Turbidity Sensor',
    'Ultrasonic HC-SR04 (Feed Stock)',
  ],
  outputHardware: ['MG996R Servo Motor', 'OLED 0.96 Inch I2C', 'Active Buzzer 5V'],
};

export const DEFAULT_THRESHOLDS: SensorThresholds = {
  minTemperature: 24.0,
  maxTemperature: 30.0,
  maxTds: 500,
  maxTurbidity: 25,
};

export const DEFAULT_NOTIFICATION_SETTINGS: NotificationSettings = {
  criticalWaterAlerts: true,
  feedingReminders: true,
  interlockNotifications: true,
};

export const SCENARIO_TELEMETRY: Record<
  SimulationScenario,
  {
    temperature: number;
    tds: number;
    turbidity: number;
    trendTemp: string;
    trendTds: string;
    trendTurbidity: string;
  }
> = {
  optimal: {
    temperature: 28.5,
    tds: 250,
    turbidity: 15,
    trendTemp: '+0.2 °C vs 1h',
    trendTds: 'Stable (-2 ppm)',
    trendTurbidity: 'Clear (-1 NTU)',
  },
  warning: {
    temperature: 29.7,
    tds: 465,
    turbidity: 23,
    trendTemp: '+1.1 °C rising',
    trendTds: '+38 ppm vs 1h',
    trendTurbidity: '+4 NTU rising',
  },
  danger: {
    temperature: 32.4,
    tds: 620,
    turbidity: 34,
    trendTemp: '+2.4 °C spike',
    trendTds: '+110 ppm critical',
    trendTurbidity: '+14 NTU cloudy',
  },
};

export const SENSOR_METADATA: Record<
  SensorKey,
  {
    label: string;
    shortLabel: string;
    sensorModel: string;
    unit: string;
    decimals: number;
    description: string;
  }
> = {
  temperature: {
    label: 'Water Temperature',
    shortLabel: 'Temperature',
    sensorModel: 'DS18B20 Waterproof Probe',
    unit: '°C',
    decimals: 1,
    description:
      'Monitors thermal stability for optimal fish metabolism and dissolved oxygen retention.',
  },
  tds: {
    label: 'Total Dissolved Solids',
    shortLabel: 'TDS',
    sensorModel: 'TDS Sensor V1.0',
    unit: 'ppm',
    decimals: 0,
    description:
      'Measures dissolved minerals, salts, and organic waste accumulation in pond water.',
  },
  turbidity: {
    label: 'Water Turbidity',
    shortLabel: 'Turbidity',
    sensorModel: 'Optical Turbidity Sensor',
    unit: 'NTU',
    decimals: 0,
    description:
      'Tracks suspended particulates and water clarity to detect algae blooms or sediment.',
  },
};

export const INITIAL_ALERTS: PondAlert[] = [
  {
    id: 'alert-1',
    title: 'All Pond Parameters Optimal',
    message:
      'Simulated DS18B20 (28.5 °C), TDS (250 ppm), and Turbidity (15 NTU) are inside configured thresholds.',
    severity: 'OPTIMAL',
    timestamp: '2 mins ago',
    read: false,
  },
  {
    id: 'alert-2',
    title: 'Safety Interlock Armed',
    message:
      'Automatic feeding protection is active. Scheduled feedings will be verified against water quality first.',
    severity: 'INFO',
    timestamp: 'Today, 07:00 AM',
    read: false,
  },
  {
    id: 'alert-3',
    title: 'Morning Feeding Simulated',
    message:
      '07:00 AM Medium schedule passed Safety Interlock check and was logged as simulated.',
    severity: 'OPTIMAL',
    timestamp: 'Today, 07:00 AM',
    read: true,
  },
];

export const TIME_RANGE_LABELS: Record<TimeRangeFilter, string> = {
  '24h': '24 Hours',
  '7d': '7 Days',
  '30d': '30 Days',
};
