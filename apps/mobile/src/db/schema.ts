import { check, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const subscriptions = sqliteTable(
  'subscriptions',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    priceMinor: integer('price_minor').notNull(),
    currency: text('currency').notNull(),
    cycleUnit: text('cycle_unit', {
      enum: ['day', 'week', 'month', 'year'],
    }).notNull(),
    cycleEvery: integer('cycle_every').notNull(),
    firstChargeDate: text('first_charge_date').notNull(),
    trialEndDate: text('trial_end_date'),
    cancelUrl: text('cancel_url'),
    category: text('category'),
    status: text('status', { enum: ['active', 'cancelled'] }).notNull(),
    remindDaysBefore: text('remind_days_before').notNull(),
    notes: text('notes'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    check('price_minor_non_negative', sql`${t.priceMinor} >= 0`),
    check('cycle_every_positive', sql`${t.cycleEvery} >= 1`),
  ],
);

export const settings = sqliteTable(
  'settings',
  {
    id: integer('id').primaryKey(),
    reminderTime: text('reminder_time').notNull(),
    defaultRemindDaysBefore: text('default_remind_days_before').notNull(),
    displayCurrency: text('display_currency').notNull(),
  },
  (t) => [check('single_row', sql`${t.id} = 1`)],
);

export type SubscriptionRow = typeof subscriptions.$inferSelect;
export type SettingsRow = typeof settings.$inferSelect;
