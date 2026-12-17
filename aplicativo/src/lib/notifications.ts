import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';
import type { State } from './logic';
import { upcomingReminders } from './logic';

const CHANNEL = 'lembretes';
/** No navegador não há agendamento de notificações locais: só no celular. */
export const notificationsSupported = Platform.OS !== 'web';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Lembretes de cuidado',
    importance: AndroidImportance.HIGH,
    lightColor: '#176c58',
  });
}

export async function permissionStatus(): Promise<'granted' | 'denied' | 'undetermined'> {
  if (!notificationsSupported) return 'denied';
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

export async function requestPermission() {
  if (!notificationsSupported) return false;
  await ensureChannel();
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Apaga e recria os lembretes locais: doses pendentes dos próximos 7 dias
 * e avisos de compromissos (1 dia antes e 1 hora antes).
 * Funcionam com o app fechado.
 */
export async function rescheduleAll(state: State) {
  if (!notificationsSupported) return 0;
  try {
    if (!(await Notifications.getPermissionsAsync()).granted) return 0;
    await ensureChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();
    const reminders = upcomingReminders(state);
    for (const r of reminders) {
      await Notifications.scheduleNotificationAsync({
        identifier: r.id.replace(/\|/g, '_'),
        content: { title: r.title, body: r.body, sound: true },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.date, channelId: CHANNEL },
      });
    }
    return reminders.length;
  } catch {
    return 0;
  }
}

export async function scheduledCount() {
  if (!notificationsSupported) return 0;
  try { return (await Notifications.getAllScheduledNotificationsAsync()).length; } catch { return 0; }
}

export async function sendTest() {
  await ensureChannel();
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Teste do Cuidaí', body: 'Os lembretes chegam mesmo com o app fechado.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: CHANNEL },
  });
}
