import { describe, expect, it } from 'vitest';
import {
  daysUntil,
  dueLabel,
  isValidDate,
  todayLocal,
  trialLabel,
} from './dates';

describe('todayLocal', () => {
  it('uses the local calendar date, zero padded', () => {
    expect(todayLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('isValidDate', () => {
  it.each(['2026-01-31', '2024-02-29'])('accepts %s', (d) => {
    expect(isValidDate(d)).toBe(true);
  });
  it.each([
    '2026-02-29',
    '2026-13-01',
    '2026-1-1',
    '',
    'tomorrow',
    '0050-01-01',
  ])('rejects %j', (d) => {
    expect(isValidDate(d)).toBe(false);
  });
});

describe('daysUntil', () => {
  it('counts calendar days across month ends and leap days', () => {
    expect(daysUntil('2026-01-31', '2026-02-02')).toBe(2);
    expect(daysUntil('2024-02-28', '2024-03-01')).toBe(2);
    expect(daysUntil('2026-03-05', '2026-03-05')).toBe(0);
  });
});

describe('labels', () => {
  it('words today, singular and plural', () => {
    expect(dueLabel(0)).toBe('Due today');
    expect(dueLabel(1)).toBe('Due in 1 day');
    expect(dueLabel(2)).toBe('Due in 2 days');
    expect(trialLabel(0)).toBe('Trial ends today');
    expect(trialLabel(5)).toBe('Trial ends in 5 days');
  });
});
