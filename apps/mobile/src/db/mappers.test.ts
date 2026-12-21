import { describe, expect, it } from 'vitest';
import type { Settings, Subscription } from 'reminder-engine';
import {
  assertValidSettings,
  assertValidSubscription,
  rowToSettings,
  rowToSubscription,
  settingsToRow,
  subscriptionToRow,
} from './mappers';

const full: Subscription = {
  id: 'a1',
  name: 'Netflix',
  priceMinor: 1599,
  currency: 'USD',
  cycle: { unit: 'month', every: 1 },
  firstChargeDate: '2026-01-31',
  trialEndDate: '2026-02-07',
  cancelUrl: 'https://example.com/cancel',
  category: 'Streaming',
  status: 'active',
  remindDaysBefore: [3, 1],
  notes: 'family plan',
  createdAt: '2026-01-01T00:00:00.000Z',
};
const minimal: Subscription = {
  id: 'b2',
  name: 'Gym',
  priceMinor: 0,
  currency: 'EUR',
  cycle: { unit: 'year', every: 2 },
  firstChargeDate: '2024-02-29',
  status: 'cancelled',
  remindDaysBefore: [],
  createdAt: '2026-01-02T00:00:00.000Z',
};

describe('subscription mapping', () => {
  it('round-trips a subscription with every field set', () => {
    expect(rowToSubscription(subscriptionToRow(full))).toEqual(full);
  });

  it('stores missing optional fields as null and reads them back as undefined', () => {
    const row = subscriptionToRow(minimal);
    expect(row.trialEndDate).toBeNull();
    expect(row.notes).toBeNull();
    const back = rowToSubscription(row);
    expect(back).toEqual(minimal);
    expect(back.trialEndDate).toBeUndefined();
  });

  it('stores remindDaysBefore as a JSON array', () => {
    expect(subscriptionToRow(full).remindDaysBefore).toBe('[3,1]');
  });
});

describe('settings mapping', () => {
  const settings: Settings = {
    reminderTime: '09:00',
    defaultRemindDaysBefore: [3, 1],
    displayCurrency: 'USD',
  };

  it('round-trips settings and pins the row id to 1', () => {
    const row = settingsToRow(settings);
    expect(row.id).toBe(1);
    expect(rowToSettings(row)).toEqual(settings);
  });
});

describe('validation', () => {
  it('accepts valid values', () => {
    expect(() => {
      assertValidSubscription(full);
    }).not.toThrow();
    expect(() => {
      assertValidSettings(emptySettings());
    }).not.toThrow();
  });

  it.each([0, -1, 1.5, NaN])('rejects cycle.every %s', (every) => {
    expect(() => {
      assertValidSubscription({ ...full, cycle: { unit: 'month', every } });
    }).toThrow();
  });

  it.each([-1, 1.5, NaN])('rejects priceMinor %s', (priceMinor) => {
    expect(() => {
      assertValidSubscription({ ...full, priceMinor });
    }).toThrow();
  });

  it.each(['9:00', '09:00:00', '', 'ab:cd', '24:00', '12:60', '99:99'])(
    'rejects reminderTime %j',
    (reminderTime) => {
      expect(() => {
        assertValidSettings({ ...emptySettings(), reminderTime });
      }).toThrow();
    },
  );
});

function emptySettings(): Settings {
  return {
    reminderTime: '09:00',
    defaultRemindDaysBefore: [3, 1],
    displayCurrency: 'USD',
  };
}
