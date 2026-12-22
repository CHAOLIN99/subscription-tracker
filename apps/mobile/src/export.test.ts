import { describe, expect, it } from 'vitest';
import type { Subscription } from 'reminder-engine';
import { toCsv, toJson } from './export';

const base: Subscription = {
  id: 'a',
  name: 'Netflix',
  priceMinor: 1599,
  currency: 'USD',
  cycle: { unit: 'month', every: 1 },
  firstChargeDate: '2026-01-31',
  status: 'active',
  remindDaysBefore: [3, 1],
  createdAt: '2026-01-01T00:00:00.000Z',
};

const HEADER =
  'id,name,priceMinor,currency,cycleUnit,cycleEvery,firstChargeDate,trialEndDate,cancelUrl,category,status,remindDaysBefore,notes,createdAt';

describe('toCsv', () => {
  it('writes only the header for an empty list', () => {
    expect(toCsv([])).toBe(`${HEADER}\r\n`);
  });

  it('writes one CRLF-terminated row per subscription, blanks for unset fields', () => {
    expect(toCsv([base])).toBe(
      `${HEADER}\r\na,Netflix,1599,USD,month,1,2026-01-31,,,,active,3 1,,2026-01-01T00:00:00.000Z\r\n`,
    );
  });

  it('includes the trial end date', () => {
    const row = toCsv([{ ...base, trialEndDate: '2026-02-07' }]).split(
      '\r\n',
    )[1];
    expect(row).toContain(',2026-01-31,2026-02-07,');
  });

  it('quotes commas, quotes and newlines and doubles inner quotes', () => {
    const csv = toCsv([
      { ...base, name: 'Foo, Inc', notes: 'say "hi"\nthen go', category: 'a' },
    ]);
    expect(csv).toContain('"Foo, Inc"');
    expect(csv).toContain('"say ""hi""\nthen go"');
    expect(csv).toContain(',a,');
  });
});

describe('toJson', () => {
  it('round-trips subscriptions', () => {
    const subs = [base, { ...base, id: 'b', trialEndDate: '2026-02-07' }];
    expect(JSON.parse(toJson(subs))).toEqual(subs);
  });

  it('is an empty array for an empty list', () => {
    expect(JSON.parse(toJson([]))).toEqual([]);
  });
});
