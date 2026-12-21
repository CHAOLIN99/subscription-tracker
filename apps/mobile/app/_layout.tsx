import { Stack } from 'expo-router';
import { SQLiteProvider } from 'expo-sqlite';
import { migrate } from '@/db';

export default function RootLayout() {
  return (
    <SQLiteProvider databaseName="subscriptions.db" onInit={migrate}>
      <Stack />
    </SQLiteProvider>
  );
}
