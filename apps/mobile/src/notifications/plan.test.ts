import { describe, expect, it } from 'vitest';
import type { Settings, Subscription } from 'reminder-engine';
import { localDate, MAX_SCHEDULED, planNotifications } from './plan';

const settings: Settings = {
  reminderTime: '09:00',
  defaultRemindDaysBefore: [3],
  displayCurrency: 'USD',
};

const sub = (over: Partial<Subscription>): Subscription => ({
  id: 'a',
  name: 'Netflix',
  priceMinor: 1599,
  currency: 'USD',
  cycle: { unit: 'month', every: 1 },
  firstChargeDate: '2026-03-10',
  status: 'active',
  remindDaysBefore: [3],
  createdAt: '2026-01-01T00:00:00.000Z',
  ...over,
});

// Local-time constructor: the plan compares local wall-clock strings.
const at = (y: number, mo: number, d: number, h = 8, mi = 0) =>
  new Date(y, mo - 1, d, h, mi);

describe('planNotifications', () => {
  it('words a renewal with days and price', () => {
    const [n] = planNotifications([sub({})], settings, at(2026, 3, 1));
    expect(n.fireAt).toBe('2026-03-07T09:00');
    expect(n.body).toBe('Netflix renews in 3 days · $15.99');
  });

  it('words today and tomorrow', () => {
    const plan = planNotifications(
      [sub({ remindDaysBefore: [0, 1] })],
      settings,
      at(2026, 3, 1),
    );
    expect(plan.slice(0, 2).map((n) => n.body)).toEqual([
      'Netflix renews tomorrow · $15.99',
      'Netflix renews today · $15.99',
    ]);
  });

  it('words a trial ending without a price', () => {
    const plan = planNotifications(
      [sub({ trialEndDate: '2026-03-10', remindDaysBefore: [1] })],
      settings,
      at(2026, 3, 1),
    );
    expect(plan[0]?.body).toBe('Netflix trial ends tomorrow');
    expect(plan[0]?.title).toBe('Trial ending');
  });

  it('drops a same-day reminder whose time has passed', () => {
    const subs = [
      sub({ remindDaysBefore: [0], firstChargeDate: '2026-03-01' }),
    ];
    const early = planNotifications(subs, settings, at(2026, 3, 1, 8, 59));
    const late = planNotifications(subs, settings, at(2026, 3, 1, 9, 0));
    expect(early[0]?.fireAt).toBe('2026-03-01T09:00');
    expect(late[0]?.fireAt).toBe('2026-04-01T09:00');
  });

  it('keeps the nearest 60 in time order', () => {
    const subs = [
      sub({
        id: 'a',
        firstChargeDate: '2026-03-01',
        cycle: { unit: 'day', every: 1 },
      }),
      sub({
        id: 'b',
        name: 'Spotify',
        firstChargeDate: '2026-03-01',
        cycle: { unit: 'day', every: 1 },
      }),
    ];
    const plan = planNotifications(subs, settings, at(2026, 3, 1));
    expect(plan).toHaveLength(MAX_SCHEDULED);
    const times = plan.map((n) => n.fireAt);
    expect(times).toEqual([...times].sort());
    expect(plan[0]?.fireAt).toBe('2026-03-01T09:00');
    expect(plan[59]?.fireAt).toBe('2026-03-30T09:00');
  });

  it('skips cancelled subscriptions', () => {
    expect(
      planNotifications(
        [sub({ status: 'cancelled' })],
        settings,
        at(2026, 3, 1),
      ),
    ).toEqual([]);
  });
});

describe('localDate', () => {
  it('builds a local date from the wall-clock string', () => {
    const d = localDate('2026-03-07T09:05');
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 2, 7]);
    expect([d.getHours(), d.getMinutes()]).toEqual([9, 5]);
  });

  it('stays valid for a time that may not exist locally (spring forward)', () => {
    const d = localDate('2026-03-08T02:30');
    expect(Number.isNaN(d.getTime())).toBe(false);
    expect(d.getFullYear()).toBe(2026);
    expect(d.getMonth()).toBe(2);
    expect([8, 9]).toContain(d.getDate());
    expect(d.getHours()).toBeGreaterThanOrEqual(1);
    expect(d.getHours()).toBeLessThanOrEqual(3);
  });
});
