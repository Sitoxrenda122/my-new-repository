import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { t } from './i18n';

/** True inside the Android app (APK); false in the browser / installed PWA. */
export const isNative = Capacitor.isNativePlatform();

const REMINDER_ID = 1;

/** Ask permission and schedule a daily 18:00 study reminder. Returns false if the user refuses. */
export async function enableNativeReminder(): Promise<boolean> {
  const perm = await LocalNotifications.requestPermissions();
  if (perm.display !== 'granted') return false;
  await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  await LocalNotifications.schedule({
    notifications: [
      {
        id: REMINDER_ID,
        title: t('reminderTitle'),
        body: t('reminderDaily'),
        schedule: { on: { hour: 18, minute: 0 }, allowWhileIdle: true },
        smallIcon: 'ic_stat_notify',
      },
    ],
  });
  return true;
}

export async function disableNativeReminder() {
  await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
}
