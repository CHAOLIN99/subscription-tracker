import { eq } from 'drizzle-orm';
import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import type { Subscription } from 'reminder-engine';
import {
  assertValidSubscription,
  rowToSubscription,
  subscriptionToRow,
} from './mappers';
import { subscriptions } from './schema';

export type Db = ExpoSQLiteDatabase;

export type NewSubscription = Omit<Subscription, 'id' | 'createdAt'>;

export async function listSubscriptions(db: Db): Promise<Subscription[]> {
  return (await db.select().from(subscriptions)).map(rowToSubscription);
}

export async function getSubscription(
  db: Db,
  id: string,
): Promise<Subscription | undefined> {
  const rows = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.id, id));
  const row = rows.at(0);
  return row && rowToSubscription(row);
}

export async function addSubscription(
  db: Db,
  input: NewSubscription,
): Promise<Subscription> {
  assertValidSubscription(input);
  // Data is local-only, so a collision-resistant id is enough.
  const sub: Subscription = {
    ...input,
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    createdAt: new Date().toISOString(),
  };
  await db.insert(subscriptions).values(subscriptionToRow(sub));
  return sub;
}

export async function updateSubscription(
  db: Db,
  sub: Subscription,
): Promise<void> {
  assertValidSubscription(sub);
  await db
    .update(subscriptions)
    .set(subscriptionToRow(sub))
    .where(eq(subscriptions.id, sub.id));
}

export async function deleteSubscription(db: Db, id: string): Promise<void> {
  await db.delete(subscriptions).where(eq(subscriptions.id, id));
}
