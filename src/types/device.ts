export interface PondProfile {
  pondName: string;
  fishType: string;
  pondDescription: string;
}

export type Esp32ConnectionStatus = 'Online' | 'Offline' | 'Connecting';

export type MqttConnectionState =
  | 'Connected'
  | 'Reconnecting'
  | 'Disconnected'
  | 'Unconfigured';

export interface DeviceConfig {
  deviceId: string;
  deviceUuid?: string;
  firmwareLabel: string;
  connectionMode: 'MQTT Live' | 'Supabase Sync' | 'Offline';
  esp32Status: Esp32ConnectionStatus;
  mqttState: MqttConnectionState;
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
