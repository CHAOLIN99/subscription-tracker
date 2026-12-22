import { describe, expect, it } from 'vitest';
import type { Settings, Subscription } from 'reminder-engine';
import {
  emptyForm,
  parseOffsets,
  toFormValues,
  toSettingsForm,
  validateForm,
  validateSettingsForm,
  type FormValues,
} from './form';

const settings: Settings = {
  reminderTime: '09:00',
  defaultRemindDaysBefore: [3, 1],
  displayCurrency: 'EUR',
};

const valid: FormValues = {
  ...emptyForm(settings),
  name: ' Netflix ',
  price: '15.99',
  currency: 'usd',
  firstChargeDate: '2026-01-31',
};

describe('emptyForm', () => {
  it('takes defaults from settings', () => {
    const f = emptyForm(settings);
    expect(f.currency).toBe('EUR');
    expect(f.offsets).toBe('3, 1');
  });
});

describe('parseOffsets', () => {
  it('parses comma separated days', () => {
    expect(parseOffsets('3, 1,0')).toEqual([3, 1, 0]);
    expect(parseOffsets('')).toEqual([]);
  });
  it.each(['a', '1,,x', '-1', '1.5', '1000'])('rejects %j', (s) => {
    expect(parseOffsets(s)).toBeUndefined();
  });
});

describe('validateForm', () => {
  it('builds a subscription from valid input', () => {
    expect(validateForm(valid)).toEqual({
      ok: true,
      value: {
        name: 'Netflix',
        priceMinor: 1599,
        currency: 'USD',
        cycle: { unit: 'month', every: 1 },
        firstChargeDate: '2026-01-31',
        trialEndDate: undefined,
        cancelUrl: undefined,
        category: undefined,
        remindDaysBefore: [3, 1],
        notes: undefined,
      },
    });
  });

  it('rejects a cycle longer than 999 units', () => {
    expect(validateForm({ ...valid, every: '1000' }).ok).toBe(false);
  });

  it('reports every bad field', () => {
    const result = validateForm({
      ...valid,
      name: ' ',
      price: '1.999',
      every: '0',
      firstChargeDate: '2026-02-30',
      trialEndDate: 'soon',
      cancelUrl: 'ftp://x',
      offsets: 'x',
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        'cancelUrl',
        'every',
        'firstChargeDate',
        'name',
        'offsets',
        'price',
        'trialEndDate',
      ]);
    }
  });

  it('flags a bad currency instead of the price', () => {
    const result = validateForm({ ...valid, currency: 'US' });
    expect(result).toEqual({
      ok: false,
      errors: { currency: expect.any(String) as string },
    });
  });

  it('uses the currency decimals for the price', () => {
    const jpy = validateForm({ ...valid, currency: 'JPY', price: '500' });
    expect(jpy.ok && jpy.value.priceMinor).toBe(500);
    expect(validateForm({ ...valid, currency: 'JPY', price: '5.5' }).ok).toBe(
      false,
    );
  });

  it('keeps optional fields when given', () => {
    const result = validateForm({
      ...valid,
      trialEndDate: '2026-02-07',
      cancelUrl: 'https://example.com/cancel',
      category: ' Streaming ',
      notes: 'n',
    });
    expect(result.ok && result.value).toMatchObject({
      trialEndDate: '2026-02-07',
      cancelUrl: 'https://example.com/cancel',
      category: 'Streaming',
      notes: 'n',
    });
  });
});

describe('toFormValues', () => {
  it('round-trips through validateForm', () => {
    const sub: Subscription = {
      id: 'a',
      name: 'Gym',
      priceMinor: 2005,
      currency: 'USD',
      cycle: { unit: 'week', every: 2 },
      firstChargeDate: '2026-03-01',
      trialEndDate: '2026-03-08',
      cancelUrl: 'https://example.com',
      category: 'Fitness',
      status: 'active',
      remindDaysBefore: [7],
      notes: 'n',
      createdAt: '2026-01-01T00:00:00.000Z',
    };
    const result = validateForm(toFormValues(sub));
    expect(result.ok && result.value).toEqual({
      name: 'Gym',
      priceMinor: 2005,
      currency: 'USD',
      cycle: { unit: 'week', every: 2 },
      firstChargeDate: '2026-03-01',
      trialEndDate: '2026-03-08',
      cancelUrl: 'https://example.com',
      category: 'Fitness',
      remindDaysBefore: [7],
      notes: 'n',
    });
  });
});

describe('validateSettingsForm', () => {
  it('accepts the stored settings unchanged', () => {
    const r = validateSettingsForm(toSettingsForm(settings));
    expect(r).toEqual({ ok: true, value: settings });
  });

  it('normalizes currency and parses offsets', () => {
    const r = validateSettingsForm({
      reminderTime: ' 07:30 ',
      offsets: '7, 1',
      currency: 'usd',
    });
    expect(r).toEqual({
      ok: true,
      value: {
        reminderTime: '07:30',
        defaultRemindDaysBefore: [7, 1],
        displayCurrency: 'USD',
      },
    });
  });

  it('reports every bad field', () => {
    const r = validateSettingsForm({
      reminderTime: '24:00',
      offsets: '3; 1',
      currency: 'US',
    });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(Object.keys(r.errors).sort()).toEqual([
        'currency',
        'offsets',
        'reminderTime',
      ]);
    }
  });
});
