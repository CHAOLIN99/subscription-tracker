import { describe, expect, it } from 'vitest';
import { makeSub } from './fixtures';
import { nextChargeDate } from './nextChargeDate';

const monthly = (firstChargeDate: string, every = 1) =>
  makeSub({ firstChargeDate, cycle: { unit: 'month', every } });

describe('nextChargeDate', () => {
  it('returns the first charge when it is today or later', () => {
    expect(nextChargeDate(monthly('2026-05-10'), '2026-05-10')).toBe(
      '2026-05-10',
    );
    expect(nextChargeDate(monthly('2026-06-10'), '2026-05-10')).toBe(
      '2026-06-10',
    );
  });

  it('clamps Jan 31 monthly to Feb 28 in a non-leap year, then back to Mar 31', () => {
    const sub = monthly('2027-01-31');
    expect(nextChargeDate(sub, '2027-02-01')).toBe('2027-02-28');
    expect(nextChargeDate(sub, '2027-03-01')).toBe('2027-03-31');
  });

  it('clamps Jan 31 monthly to Feb 29 in a leap year', () => {
    const sub = monthly('2028-01-31');
    expect(nextChargeDate(sub, '2028-02-01')).toBe('2028-02-29');
    expect(nextChargeDate(sub, '2028-03-01')).toBe('2028-03-31');
    expect(nextChargeDate(sub, '2028-04-01')).toBe('2028-04-30');
  });

  it('keeps the anchor for every-3-months plans', () => {
    const sub = monthly('2026-11-30', 3);
    expect(nextChargeDate(sub, '2026-12-01')).toBe('2027-02-28');
    expect(nextChargeDate(sub, '2027-03-01')).toBe('2027-05-30');
    expect(nextChargeDate(monthly('2026-01-31', 3), '2026-04-30')).toBe(
      '2026-04-30',
    );
    expect(nextChargeDate(monthly('2026-01-31', 3), '2026-05-01')).toBe(
      '2026-07-31',
    );
  });

  it('moves Feb 29 yearly to Feb 28 in non-leap years and back to Feb 29', () => {
    const sub = makeSub({
      firstChargeDate: '2024-02-29',
      cycle: { unit: 'year', every: 1 },
    });
    expect(nextChargeDate(sub, '2024-03-01')).toBe('2025-02-28');
    expect(nextChargeDate(sub, '2026-03-01')).toBe('2027-02-28');
    expect(nextChargeDate(sub, '2027-03-01')).toBe('2028-02-29');
  });

  it('handles multi-year plans', () => {
    const sub = makeSub({
      firstChargeDate: '2024-02-29',
      cycle: { unit: 'year', every: 2 },
    });
    expect(nextChargeDate(sub, '2024-03-01')).toBe('2026-02-28');
    expect(nextChargeDate(sub, '2026-03-01')).toBe('2028-02-29');
  });

  it('jumps weekly plans in whole weeks', () => {
    const sub = makeSub({
      firstChargeDate: '2020-01-01',
      cycle: { unit: 'week', every: 2 },
    });
    expect(nextChargeDate(sub, '2026-03-08')).toBe('2026-03-18');
    expect(nextChargeDate(sub, '2026-03-18')).toBe('2026-03-18');
  });

  it('jumps daily plans from years ago', () => {
    const sub = makeSub({
      firstChargeDate: '2000-01-01',
      cycle: { unit: 'day', every: 3 },
    });
    expect(nextChargeDate(sub, '2026-03-08')).toBe('2026-03-09');
    expect(nextChargeDate(sub, '2026-03-09')).toBe('2026-03-09');
  });

  it('crosses year boundaries', () => {
    expect(nextChargeDate(monthly('2025-12-15'), '2026-12-16')).toBe(
      '2027-01-15',
    );
  });
});
