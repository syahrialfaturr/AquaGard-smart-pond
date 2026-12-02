export interface PondProfile {
  pondName: string;
  fishType: string;
  pondDescription: string;
}

export interface DeviceConfig {
  deviceId: string;
  firmwareLabel: string;
  connectionMode: 'Simulated Local Mode';
  esp32Status: 'Simulated Online' | 'Standby';
  lastSync: string;
  inputHardware: string[];
  outputHardware: string[];
}

export interface NotificationSettings {
  criticalWaterAlerts: boolean;
  feedingReminders: boolean;
  interlockNotifications: boolean;
}

export interface UserProfile {
  name: string;
  role: string;
}
