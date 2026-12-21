import { describe, expect, it } from 'vitest';
import { makeSub } from './fixtures';
import { monthlyTotal } from './monthlyTotal';

describe('monthlyTotal', () => {
  it('normalises every cycle unit to a month', () => {
    expect(
      monthlyTotal([
        makeSub({ priceMinor: 1200, cycle: { unit: 'month', every: 1 } }),
      ]),
    ).toEqual({ USD: 1200 });
    expect(
      monthlyTotal([
        makeSub({ priceMinor: 6000, cycle: { unit: 'month', every: 3 } }),
      ]),
    ).toEqual({ USD: 2000 });
    expect(
      monthlyTotal([
        makeSub({ priceMinor: 12000, cycle: { unit: 'year', every: 1 } }),
      ]),
    ).toEqual({ USD: 1000 });
    expect(
      monthlyTotal([
        makeSub({ priceMinor: 1200, cycle: { unit: 'week', every: 1 } }),
      ]),
    ).toEqual({ USD: 5200 });
    expect(
      monthlyTotal([
        makeSub({ priceMinor: 120, cycle: { unit: 'day', every: 1 } }),
      ]),
    ).toEqual({ USD: 3650 });
  });

  it('groups by currency and never mixes them', () => {
    const result = monthlyTotal([
      makeSub({ id: 'a', priceMinor: 1000, currency: 'USD' }),
      makeSub({ id: 'b', priceMinor: 500, currency: 'EUR' }),
      makeSub({ id: 'c', priceMinor: 250, currency: 'USD' }),
    ]);
    expect(result).toEqual({ USD: 1250, EUR: 500 });
  });

  it('rounds once at the end, not per subscription', () => {
    // Each is 100/3 = 33.33 per month; per-item rounding would give 99, exact sum gives 100.
    const subs = ['a', 'b', 'c'].map((id) =>
      makeSub({ id, priceMinor: 100, cycle: { unit: 'month', every: 3 } }),
    );
    expect(monthlyTotal(subs)).toEqual({ USD: 100 });
  });

  it('excludes cancelled subscriptions and returns an empty object for none', () => {
    expect(monthlyTotal([makeSub({ status: 'cancelled' })])).toEqual({});
    expect(monthlyTotal([])).toEqual({});
  });
});
