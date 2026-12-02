import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('aquaguard-alerts', {
        name: 'AquaGuard Peringatan Kolam',
        importance: 4, // AndroidImportance.HIGH
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#00B8D9',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    if (existingStatus === 'granted') {
      return true;
    }

    const { status } = await Notifications.requestPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

export async function sendLocalAlertNotification(input: {
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  if (Platform.OS === 'web') return;

  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: input.title,
        body: input.body,
        data: input.data,
        sound: true,
      },
      trigger: null,
    });
  } catch (err) {
    console.warn('[Notifications] Failed to present local alert:', err);
  }
}

export async function scheduleMaintenanceReminderNotification(input: {
  title: string;
  dueDateIso: string;
}): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  try {
    const granted = await requestNotificationPermissions();
    if (!granted) return null;

    const target = new Date(`${input.dueDateIso}T08:00:00`);
    const now = new Date();
    const triggerSeconds = Math.max(
      10,
      Math.floor((target.getTime() - now.getTime()) / 1000)
    );

    // If dueDate is today or past, schedule a gentle reminder 10s from now or at 08:00 if future
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Pengingat Perawatan Kolam',
        body: `Waktunya: ${input.title}`,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: triggerSeconds,
      },
    });
    return id;
  } catch (err) {
    console.warn('[Notifications] Failed to schedule reminder:', err);
    return null;
  }
}
