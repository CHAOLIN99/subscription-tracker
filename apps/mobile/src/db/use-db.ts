import { drizzle } from 'drizzle-orm/expo-sqlite';
import { useSQLiteContext } from 'expo-sqlite';
import { useMemo } from 'react';
import type { Db } from './subscriptions';

export function useDb(): Db {
  const sqlite = useSQLiteContext();
  return useMemo(() => drizzle(sqlite), [sqlite]);
}
