import type { Settings, Subscription } from 'reminder-engine';
import type { SettingsRow, SubscriptionRow } from './schema';

export function rowToSubscription(row: SubscriptionRow): Subscription {
  return {
    id: row.id,
    name: row.name,
    priceMinor: row.priceMinor,
    currency: row.currency,
    cycle: { unit: row.cycleUnit, every: row.cycleEvery },
    firstChargeDate: row.firstChargeDate,
    trialEndDate: row.trialEndDate ?? undefined,
    cancelUrl: row.cancelUrl ?? undefined,
    category: row.category ?? undefined,
    status: row.status,
    remindDaysBefore: JSON.parse(row.remindDaysBefore) as number[],
    notes: row.notes ?? undefined,
    createdAt: row.createdAt,
  };
}

export function subscriptionToRow(sub: Subscription): SubscriptionRow {
  return {
    id: sub.id,
    name: sub.name,
    priceMinor: sub.priceMinor,
    currency: sub.currency,
    cycleUnit: sub.cycle.unit,
    cycleEvery: sub.cycle.every,
    firstChargeDate: sub.firstChargeDate,
    trialEndDate: sub.trialEndDate ?? null,
    cancelUrl: sub.cancelUrl ?? null,
    category: sub.category ?? null,
    status: sub.status,
    remindDaysBefore: JSON.stringify(sub.remindDaysBefore),
    notes: sub.notes ?? null,
    createdAt: sub.createdAt,
  };
}

export function rowToSettings(row: SettingsRow): Settings {
  return {
    reminderTime: row.reminderTime,
    defaultRemindDaysBefore: JSON.parse(
      row.defaultRemindDaysBefore,
    ) as number[],
    displayCurrency: row.displayCurrency,
  };
}

export function settingsToRow(settings: Settings): SettingsRow {
  return {
    id: 1,
    reminderTime: settings.reminderTime,
    defaultRemindDaysBefore: JSON.stringify(settings.defaultRemindDaysBefore),
    displayCurrency: settings.displayCurrency,
  };
}

// Only what the engine cannot survive: a non-positive cycle loops forever, a bad time never fires.
export function assertValidSubscription(
  sub: Pick<Subscription, 'priceMinor' | 'cycle'>,
): void {
  if (!Number.isInteger(sub.priceMinor) || sub.priceMinor < 0) {
    throw new Error('priceMinor must be a non-negative integer');
  }
  if (!Number.isInteger(sub.cycle.every) || sub.cycle.every < 1) {
    throw new Error('cycle.every must be an integer >= 1');
  }
}

export function isValidReminderTime(time: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

export function assertValidSettings(settings: Settings): void {
  if (!isValidReminderTime(settings.reminderTime)) {
    throw new Error('reminderTime must be HH:mm');
  }
}
