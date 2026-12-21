import { describe, expect, it } from 'vitest';
import { makeSub, settings } from './fixtures';
import { upcomingReminders } from './upcomingReminders';

const fireAts = (r: { fireAt: string }[]) => r.map((x) => x.fireAt);

describe('upcomingReminders', () => {
  it('keeps a reminder inside the horizon whose charge falls after it', () => {
    const sub = makeSub({
      firstChargeDate: '2026-02-02',
      remindDaysBefore: [3],
    });
    const result = upcomingReminders([sub], settings, '2026-01-01', 30);
    expect(fireAts(result)).toEqual(['2026-01-30T09:00']);
  });

  it('emits renewal reminders for each offset within the horizon', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-10',
      remindDaysBefore: [3, 1],
    });
    const result = upcomingReminders([sub], settings, '2026-03-01', 45);
    expect(result).toEqual([
      {
        subId: 'a',
        fireAt: '2026-03-07T09:00',
        kind: 'renewal',
        daysBefore: 3,
      },
      {
        subId: 'a',
        fireAt: '2026-03-09T09:00',
        kind: 'renewal',
        daysBefore: 1,
      },
      {
        subId: 'a',
        fireAt: '2026-04-07T09:00',
        kind: 'renewal',
        daysBefore: 3,
      },
      {
        subId: 'a',
        fireAt: '2026-04-09T09:00',
        kind: 'renewal',
        daysBefore: 1,
      },
    ]);
  });

  it('skips a reminder date that has already passed instead of firing late', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-10',
      remindDaysBefore: [3, 1],
    });
    expect(
      fireAts(upcomingReminders([sub], settings, '2026-03-09', 1)),
    ).toEqual(['2026-03-09T09:00']);
    expect(upcomingReminders([sub], settings, '2026-03-10', 0)).toEqual([]);
  });

  it('keeps a reminder whose date is today', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-10',
      remindDaysBefore: [1],
    });
    expect(
      fireAts(upcomingReminders([sub], settings, '2026-03-09', 5)),
    ).toEqual(['2026-03-09T09:00']);
  });

  it('includes a charge exactly on the horizon boundary and excludes one day past it', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-10',
      remindDaysBefore: [0],
    });
    expect(
      fireAts(upcomingReminders([sub], settings, '2026-03-01', 9)),
    ).toEqual(['2026-03-10T09:00']);
    expect(upcomingReminders([sub], settings, '2026-03-01', 8)).toEqual([]);
  });

  it('returns plain wall-clock fireAt on a DST-transition date', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-09',
      remindDaysBefore: [1],
    });
    expect(
      fireAts(
        upcomingReminders(
          [sub],
          { ...settings, reminderTime: '09:00' },
          '2026-03-01',
          10,
        ),
      ),
    ).toEqual(['2026-03-08T09:00']);
  });

  it('emits no reminders for cancelled subscriptions', () => {
    const sub = makeSub({
      status: 'cancelled',
      firstChargeDate: '2026-03-10',
      trialEndDate: '2026-03-05',
    });
    expect(upcomingReminders([sub], settings, '2026-03-01', 60)).toEqual([]);
  });

  it('emits a trial-end reminder and suppresses the renewal on the trial end date', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-10',
      trialEndDate: '2026-03-10',
      remindDaysBefore: [1],
    });
    expect(upcomingReminders([sub], settings, '2026-03-01', 50)).toEqual([
      {
        subId: 'a',
        fireAt: '2026-03-09T09:00',
        kind: 'trial-end',
        daysBefore: 1,
      },
      {
        subId: 'a',
        fireAt: '2026-04-09T09:00',
        kind: 'renewal',
        daysBefore: 1,
      },
    ]);
  });

  it('handles a trial ending today (offset 0 fires, offset 1 is skipped)', () => {
    const sub = makeSub({
      firstChargeDate: '2026-03-01',
      trialEndDate: '2026-03-01',
      remindDaysBefore: [1, 0],
    });
    expect(upcomingReminders([sub], settings, '2026-03-01', 0)).toEqual([
      {
        subId: 'a',
        fireAt: '2026-03-01T09:00',
        kind: 'trial-end',
        daysBefore: 0,
      },
    ]);
  });

  it('skips a trial that ends before its first reminder offset, and a past trial', () => {
    const soon = makeSub({
      id: 's',
      firstChargeDate: '2026-03-02',
      trialEndDate: '2026-03-02',
      remindDaysBefore: [3],
    });
    expect(upcomingReminders([soon], settings, '2026-03-01', 0)).toEqual([]);
    const past = makeSub({
      id: 'p',
      firstChargeDate: '2026-02-20',
      trialEndDate: '2026-02-20',
      remindDaysBefore: [0],
    });
    expect(upcomingReminders([past], settings, '2026-03-01', 0)).toEqual([]);
  });

  it('keeps month-end clamping across multiple charges in the horizon', () => {
    const sub = makeSub({
      firstChargeDate: '2027-01-31',
      remindDaysBefore: [0],
    });
    expect(
      fireAts(upcomingReminders([sub], settings, '2027-02-01', 60)),
    ).toEqual(['2027-02-28T09:00', '2027-03-31T09:00']);
  });

  it('emits weekly and daily recurrences', () => {
    const weekly = makeSub({
      id: 'w',
      firstChargeDate: '2026-03-02',
      cycle: { unit: 'week', every: 1 },
      remindDaysBefore: [0],
    });
    const daily = makeSub({
      id: 'd',
      firstChargeDate: '2026-01-01',
      cycle: { unit: 'day', every: 1 },
      remindDaysBefore: [0],
    });
    const result = upcomingReminders(
      [weekly, daily],
      settings,
      '2026-03-03',
      7,
    );
    expect(result.filter((r) => r.subId === 'w').map((r) => r.fireAt)).toEqual([
      '2026-03-09T09:00',
    ]);
    expect(result.filter((r) => r.subId === 'd')).toHaveLength(8);
  });

  it('deduplicates repeated offsets and sorts by fireAt, subId, kind', () => {
    const b = makeSub({
      id: 'b',
      firstChargeDate: '2026-03-10',
      remindDaysBefore: [1, 1],
    });
    const a = makeSub({
      id: 'a',
      firstChargeDate: '2026-03-10',
      trialEndDate: '2026-03-10',
      remindDaysBefore: [1],
    });
    const c = makeSub({
      id: 'c',
      firstChargeDate: '2026-03-05',
      remindDaysBefore: [1],
    });
    const result = upcomingReminders([b, a, c], settings, '2026-03-01', 10);
    expect(result.map((r) => `${r.fireAt} ${r.subId} ${r.kind}`)).toEqual([
      '2026-03-04T09:00 c renewal',
      '2026-03-09T09:00 a trial-end',
      '2026-03-09T09:00 b renewal',
    ]);
  });
});
