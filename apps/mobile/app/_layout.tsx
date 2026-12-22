import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { migrate } from '@/db';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="subscriptions.db" onInit={migrate}>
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
