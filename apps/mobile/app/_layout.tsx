import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { useEffect } from 'react';
import { AppState } from 'react-native';
import { DB_NAME, migrate, useDb } from '@/db';
import { setupNotifications, syncAfterChange } from '@/notifications';
import { registerBackgroundSync } from '@/notifications/background';

setupNotifications();
void registerBackgroundSync();

// App open is the real rescheduling mechanism; background tasks are best-effort.
function SyncOnOpen() {
  const db = useDb();
  useEffect(() => {
    const run = () => {
      void syncAfterChange(db);
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => {
      sub.remove();
    };
  }, [db]);
  return null;
}

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName={DB_NAME} onInit={migrate}>
      <SyncOnOpen />
      <Stack>
        <Stack.Screen name="index" options={{ title: 'Subscriptions' }} />
        <Stack.Screen
          name="subscription/[id]"
          options={{ title: 'Subscription' }}
        />
        <Stack.Screen
          name="subscription/edit"
          options={{ title: 'Subscription' }}
        />
      </Stack>
    </SQLiteProvider>
  );
}
