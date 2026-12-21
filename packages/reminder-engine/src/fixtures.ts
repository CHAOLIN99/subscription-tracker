import type { Settings, Subscription } from './types';

export const makeSub = (
  overrides: Partial<Subscription> = {},
): Subscription => ({
  id: 'a',
  name: 'Test',
  priceMinor: 1000,
  currency: 'USD',
  cycle: { unit: 'month', every: 1 },
  firstChargeDate: '2026-01-31',
  status: 'active',
  remindDaysBefore: [1],
  createdAt: '2026-01-01',
  ...overrides,
});

export const settings: Settings = {
  reminderTime: '09:00',
  defaultRemindDaysBefore: [1],
  displayCurrency: 'USD',
};
