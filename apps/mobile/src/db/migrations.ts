import type { SQLiteDatabase } from 'expo-sqlite';

// Shipped migrations are never edited; schema changes append a new entry.
const migrations: string[] = [
  `CREATE TABLE subscriptions (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    price_minor INTEGER NOT NULL CHECK (price_minor >= 0),
    currency TEXT NOT NULL,
    cycle_unit TEXT NOT NULL CHECK (cycle_unit IN ('day', 'week', 'month', 'year')),
    cycle_every INTEGER NOT NULL CHECK (cycle_every >= 1),
    first_charge_date TEXT NOT NULL,
    trial_end_date TEXT,
    cancel_url TEXT,
    category TEXT,
    status TEXT NOT NULL CHECK (status IN ('active', 'cancelled')),
    remind_days_before TEXT NOT NULL,
    notes TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE settings (
    id INTEGER PRIMARY KEY NOT NULL CHECK (id = 1),
    reminder_time TEXT NOT NULL,
    default_remind_days_before TEXT NOT NULL,
    display_currency TEXT NOT NULL
  );
  INSERT INTO settings (id, reminder_time, default_remind_days_before, display_currency)
  VALUES (1, '09:00', '[3,1]', 'USD');`,
];

export const DB_NAME = 'subscriptions.db';

export async function migrate(db: SQLiteDatabase): Promise<void> {
  for (let version = 1; version <= migrations.length; version++) {
    await db.withExclusiveTransactionAsync(async (tx) => {
      // Re-read in the transaction: if the background task migrates on its own connection at the
      // same time, the loser fails to commit (SQLITE_BUSY) rather than applying a migration twice.
      const row = await tx.getFirstAsync<{ user_version: number }>(
        'PRAGMA user_version',
      );
      if ((row?.user_version ?? 0) >= version) return;
      await tx.execAsync(migrations[version - 1]);
      // user_version takes no bind parameters; version is a loop integer.
      await tx.execAsync(`PRAGMA user_version = ${String(version)}`);
    });
  }
}
