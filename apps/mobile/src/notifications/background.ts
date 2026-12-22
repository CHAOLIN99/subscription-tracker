import * as BackgroundTask from 'expo-background-task';
import { openDatabaseAsync } from 'expo-sqlite';
import * as TaskManager from 'expo-task-manager';
import { drizzle } from 'drizzle-orm/expo-sqlite';
import { DB_NAME, migrate } from '@/db';
import { syncNotifications } from './index';

const TASK_NAME = 'reschedule-reminders';

// Headless launches run no React tree, so the task opens its own connection.
TaskManager.defineTask(TASK_NAME, async () => {
  try {
    const sqlite = await openDatabaseAsync(DB_NAME);
    try {
      await migrate(sqlite);
      await syncNotifications(drizzle(sqlite));
    } finally {
      await sqlite.closeAsync();
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch (e) {
    console.warn('background sync failed', e);
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerBackgroundSync(): Promise<void> {
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Restricted) return;
    await BackgroundTask.registerTaskAsync(TASK_NAME, {
      minimumInterval: 12 * 60,
    });
  } catch (e) {
    console.warn('background task registration failed', e);
  }
}
