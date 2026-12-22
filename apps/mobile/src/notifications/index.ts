import * as Notifications from 'expo-notifications';
import { Alert, Platform } from 'react-native';
import { getSettings, listSubscriptions, type Db } from '@/db';
import { localDate, planNotifications } from './plan';

const CHANNEL_ID = 'reminders';

// Android 13+ ties the permission prompt to a channel existing.
let channelReady: Promise<unknown> = Promise.resolve();

// Call once at startup, outside React.
export function setupNotifications(): void {
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
  });
  if (Platform.OS === 'android') {
    channelReady = Notifications.setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Renewal reminders',
      importance: Notifications.AndroidImportance.HIGH,
    }).catch((e: unknown) => {
      console.warn('channel setup failed', e);
    });
  }
}

async function sync(db: Db): Promise<void> {
  const [subs, settings] = await Promise.all([
    listSubscriptions(db),
    getSettings(db),
  ]);
  const planned = planNotifications(subs, settings, new Date());
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  await channelReady;
  for (const n of planned) {
    // One bad reminder must not drop the ones after it.
    try {
      await Notifications.scheduleNotificationAsync({
        identifier: `${n.subId}|${n.fireAt}|${n.kind}`,
        content: { title: n.title, body: n.body, data: { subId: n.subId } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: localDate(n.fireAt),
          channelId: CHANNEL_ID,
        },
      });
    } catch (e) {
      console.warn('schedule failed', n.fireAt, e);
    }
  }
}

// Overlapping syncs would interleave cancel and schedule.
let queue: Promise<unknown> = Promise.resolve();

export function syncNotifications(db: Db): Promise<void> {
  const run = queue.then(() => sync(db));
  queue = run.catch(() => undefined);
  return run;
}

// Explain, then ask, while the OS still allows asking. Android 13+ reports "denied" before the
// first request, so check canAskAgain rather than "undetermined".
export async function askForPermission(): Promise<void> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted || !canAskAgain) return;
  const agreed = await new Promise<boolean>((resolve) => {
    Alert.alert(
      'Turn on reminders?',
      "Allow notifications so we can remind you before you're charged.",
      [
        {
          text: 'Not now',
          style: 'cancel',
          onPress: () => {
            resolve(false);
          },
        },
        {
          text: 'Continue',
          onPress: () => {
            resolve(true);
          },
        },
      ],
      {
        cancelable: true,
        onDismiss: () => {
          resolve(false);
        },
      },
    );
  });
  if (!agreed) return;
  await channelReady;
  await Notifications.requestPermissionsAsync();
}

export type PermissionState = 'allowed' | 'not-allowed' | 'not-asked';

// "Not asked" means the OS will still show its prompt; "not allowed" means only system settings help.
export async function getPermissionState(): Promise<PermissionState> {
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted) return 'allowed';
  return canAskAgain ? 'not-asked' : 'not-allowed';
}

// The data change is already saved, so notification failures must not surface as a failed save.
export async function syncAfterChange(
  db: Db,
  askPermission = false,
): Promise<void> {
  try {
    if (askPermission) await askForPermission();
  } catch (e) {
    console.warn('permission request failed', e);
  }
  try {
    await syncNotifications(db);
  } catch (e) {
    console.warn('notification sync failed', e);
  }
}

// Earliest reminder the OS actually holds for this subscription, as "YYYY-MM-DDTHH:mm".
export async function nextScheduledFor(
  subId: string,
): Promise<string | undefined> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  return scheduled
    .map((n) => n.identifier.split('|'))
    .filter(([id]) => id === subId)
    .map(([, fireAt = '']) => fireAt)
    .sort()
    .at(0);
}
