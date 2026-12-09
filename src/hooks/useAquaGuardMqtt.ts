import { connect as mqttConnect, MqttClient } from 'mqtt';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  buildMqttConfigPayload,
  getMqttTopics,
  MqttCommandPayload,
  MqttConfigPayload,
  MqttEventPayload,
  MqttTelemetryPayload,
  parseEventMessage,
  parseTelemetryMessage,
  toMqttPortion,
} from '@/services/mqttService';
import { MqttConnectionState } from '@/types/device';
import { PortionSize } from '@/types/feeding';
import { SensorThresholds } from '@/types/sensor';

interface UseAquaGuardMqttOptions {
  deviceId: string;
  onTelemetry?: (payload: MqttTelemetryPayload) => void;
  onEvent?: (payload: MqttEventPayload) => void;
}

const DEVICE_HEARTBEAT_TIMEOUT_MS = 45_000;

export function useAquaGuardMqtt({
  deviceId,
  onTelemetry,
  onEvent,
}: UseAquaGuardMqttOptions) {
  const brokerUrl = process.env.EXPO_PUBLIC_MQTT_BROKER_URL?.trim() ?? '';
  const username = process.env.EXPO_PUBLIC_MQTT_USERNAME?.trim() || undefined;
  const password = process.env.EXPO_PUBLIC_MQTT_PASSWORD?.trim() || undefined;

  const clientRef = useRef<MqttClient | null>(null);
  const onTelemetryRef = useRef(onTelemetry);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onTelemetryRef.current = onTelemetry;
  }, [onTelemetry]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const [connectionState, setConnectionState] = useState<MqttConnectionState>(
    brokerUrl ? 'Reconnecting' : 'Unconfigured'
  );
  const [lastTelemetry, setLastTelemetry] = useState<MqttTelemetryPayload | null>(null);
  const [lastMessageAt, setLastMessageAt] = useState<number | null>(null);
  const [heartbeatExpired, setHeartbeatExpired] = useState<boolean>(false);
  const [reconnectNonce, setReconnectNonce] = useState(0);

  const topics = useMemo(() => getMqttTopics(deviceId), [deviceId]);

  const isDeviceOnline =
    connectionState === 'Connected' && lastMessageAt !== null && !heartbeatExpired;

  // Mark device offline if no telemetry arrives within heartbeat timeout
  useEffect(() => {
    if (!lastMessageAt || connectionState !== 'Connected') {
      return;
    }

    const elapsed = Date.now() - lastMessageAt;
    const remaining = Math.max(0, DEVICE_HEARTBEAT_TIMEOUT_MS - elapsed);

    const timer = setTimeout(() => {
      setHeartbeatExpired(true);
    }, remaining);

    return () => clearTimeout(timer);
  }, [lastMessageAt, connectionState]);

  useEffect(() => {
    if (!brokerUrl) {
      return;
    }

    const clientId = `aquaguard-app-${Math.random().toString(16).slice(2, 10)}`;

    const client = mqttConnect(brokerUrl, {
      clientId,
      username,
      password,
      clean: true,
      reconnectPeriod: 5000,
      connectTimeout: 15000,
      keepalive: 30,
    });

    clientRef.current = client;

    client.on('connect', () => {
      setConnectionState('Connected');
      client.subscribe([topics.telemetry, topics.events], { qos: 1 }, (err) => {
        if (err) {
          console.warn('[MQTT] Subscribe error:', err.message);
        }
      });
    });

    client.on('reconnect', () => {
      setConnectionState('Reconnecting');
    });

    client.on('offline', () => {
      setConnectionState('Disconnected');
    });

    client.on('close', () => {
      setConnectionState('Disconnected');
    });

    client.on('error', (err) => {
      console.warn('[MQTT] Client error:', err?.message ?? err);
    });

    client.on('message', (topic, messageBuffer) => {
      const raw = messageBuffer.toString('utf8');
      if (topic === topics.telemetry) {
        const parsed = parseTelemetryMessage(raw);
        if (parsed) {
          setLastTelemetry(parsed);
          setLastMessageAt(Date.now());
          setHeartbeatExpired(false);
          onTelemetryRef.current?.(parsed);
        }
      } else if (topic === topics.events) {
        const parsedEvent = parseEventMessage(raw);
        if (parsedEvent) {
          setLastMessageAt(Date.now());
          setHeartbeatExpired(false);
          onEventRef.current?.(parsedEvent);
        }
      }
    });

    return () => {
      clientRef.current = null;
      client.end(true);
    };
  }, [brokerUrl, username, password, topics, reconnectNonce]);

  const publishFeedNow = useCallback(
    (portion: PortionSize): boolean => {
      const client = clientRef.current;
      if (!client || !client.connected) return false;

      const payload: MqttCommandPayload = {
        action: 'FEED_NOW',
        portion: toMqttPortion(portion),
      };

      client.publish(topics.command, JSON.stringify(payload), { qos: 1 });
      return true;
    },
    [topics.command]
  );

  const publishTestServo = useCallback((): boolean => {
    const client = clientRef.current;
    if (!client || !client.connected) return false;

    const payload: MqttCommandPayload = {
      action: 'TEST_SERVO',
      portion: 'SMALL',
    };

    client.publish(topics.command, JSON.stringify(payload), { qos: 1 });
    return true;
  }, [topics.command]);

  const publishConfig = useCallback(
    (config: MqttConfigPayload): boolean => {
      const client = clientRef.current;
      if (!client || !client.connected) return false;

      client.publish(topics.config, JSON.stringify(config), {
        qos: 1,
        retain: true,
      });
      return true;
    },
    [topics.config]
  );

  const publishUpdateThreshold = useCallback(
    (
      thresholds: SensorThresholds,
      autoHoldFeeding: boolean,
      feedingSchedules: string[]
    ): boolean => {
      return publishConfig(
        buildMqttConfigPayload(thresholds, autoHoldFeeding, feedingSchedules)
      );
    },
    [publishConfig]
  );

  const publishUpdateSchedule = useCallback(
    (
      feedingSchedules: string[],
      thresholds: SensorThresholds,
      autoHoldFeeding: boolean
    ): boolean => {
      return publishConfig(
        buildMqttConfigPayload(thresholds, autoHoldFeeding, feedingSchedules)
      );
    },
    [publishConfig]
  );

  const reconnect = useCallback(() => {
    setReconnectNonce((n) => n + 1);
  }, []);

  return {
    connectionState,
    isConnected: connectionState === 'Connected',
    isDeviceOnline,
    lastTelemetry,
    lastMessageAt,
    topics,
    publishFeedNow,
    publishTestServo,
    publishConfig,
    publishUpdateThreshold,
    publishUpdateSchedule,
    reconnect,
  };
}
