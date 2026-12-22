import { eq } from 'drizzle-orm';
import type { Settings } from 'reminder-engine';
import { rowToSettings } from './mappers';
import { settings } from './schema';
import type { Db } from './subscriptions';

export async function getSettings(db: Db): Promise<Settings> {
  const row = (await db.select().from(settings).where(eq(settings.id, 1))).at(
    0,
  );
  if (!row) throw new Error('settings row missing: migrations did not run');
  return rowToSettings(row);
}
