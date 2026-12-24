import { describe, expect, it } from 'vitest';
import type { Settings, Subscription } from 'reminder-engine';
import { toIcs } from './calendar';

const sub: Subscription = {
  id: 'a',
  name: 'Netflix',
  priceMinor: 1599,
  currency: 'USD',
  cycle: { unit: 'month', every: 1 },
  firstChargeDate: '2026-01-31',
  status: 'active',
  remindDaysBefore: [1],
  createdAt: '2026-01-01T00:00:00.000Z',
};
const settings: Settings = {
  reminderTime: '09:00',
  defaultRemindDaysBefore: [1],
  displayCurrency: 'USD',
};
const now = new Date(2026, 0, 15, 12);

const unfold = (ics: string) => ics.replaceAll('\r\n ', '');
const values = (ics: string, property: string) =>
  unfold(ics)
    .split('\r\n')
    .filter((line) => line.startsWith(`${property}:`))
    .map((line) => line.slice(property.length + 1));
const dates = (ics: string) => values(ics, 'DTSTART;VALUE=DATE');

describe('toIcs', () => {
  it('writes a complete calendar for one charge', () => {
    const yearly = toIcs(
      [{ ...sub, cycle: { unit: 'year', every: 1 } }],
      settings,
      now,
    );
    expect(yearly.replace(/DTSTAMP:\d{8}T\d{6}Z/, 'DTSTAMP:X')).toBe(
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Subscription Tracker//EN',
        'BEGIN:VEVENT',
        'UID:a-renewal-2026-01-31@subscription-tracker',
        'DTSTAMP:X',
        'DTSTART;VALUE=DATE:20260131',
        'SUMMARY:Netflix renews · $15.99',
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        'DESCRIPTION:Netflix renews · $15.99',
        'TRIGGER:-PT15H0M',
        'END:VALARM',
        'END:VEVENT',
        'END:VCALENDAR',
        '',
      ].join('\r\n'),
    );
  });

  it('clamps short months and covers twelve months', () => {
    const result = dates(toIcs([sub], settings, now));
    expect(result).toHaveLength(12);
    expect(result.slice(0, 4)).toEqual([
      '20260131',
      '20260228',
      '20260331',
      '20260430',
    ]);
    expect(result.at(-1)).toBe('20261231');
  });

  it('does not repeat a yearly charge due today', () => {
    const yearly: Subscription = {
      ...sub,
      firstChargeDate: '2026-01-15',
      cycle: { unit: 'year', every: 1 },
    };
    expect(dates(toIcs([yearly], settings, now))).toEqual(['20260115']);
  });

  it('covers the last day of twelve months that include Feb 29', () => {
    const yearly: Subscription = {
      ...sub,
      firstChargeDate: '2026-05-31',
      cycle: { unit: 'year', every: 1 },
    };
    const ics = toIcs([yearly], settings, new Date(2027, 5, 1, 12));
    expect(dates(ics)).toEqual(['20280531']);
  });

  it('does not repeat a yearly charge due today on Feb 29', () => {
    const yearly: Subscription = {
      ...sub,
      firstChargeDate: '2028-02-29',
      cycle: { unit: 'year', every: 1 },
    };
    const ics = toIcs([yearly], settings, new Date(2028, 1, 29, 12));
    expect(dates(ics)).toEqual(['20280229']);
  });

  it('writes one trial-end event when the first charge is the same day', () => {
    const ics = toIcs([{ ...sub, trialEndDate: '2026-01-31' }], settings, now);
    expect(dates(ics).filter((d) => d === '20260131')).toHaveLength(1);
    expect(values(ics, 'SUMMARY')[0]).toBe('Netflix trial ends');
  });

  it.each([
    [0, '09:00', 'PT9H0M'],
    [0, '00:00', 'PT0H0M'],
    [1, '00:00', '-P1DT0H0M'],
    [1, '09:30', '-PT14H30M'],
    [3, '09:00', '-P2DT15H0M'],
  ])('alerts %i days before at %s', (daysBefore, reminderTime, expected) => {
    const ics = toIcs(
      [{ ...sub, remindDaysBefore: [daysBefore] }],
      { ...settings, reminderTime },
      now,
    );
    expect(values(ics, 'TRIGGER')[0]).toBe(expected);
  });

  it('writes one alert per distinct offset', () => {
    const ics = toIcs([{ ...sub, remindDaysBefore: [3, 1, 1] }], settings, now);
    expect(values(ics, 'TRIGGER')).toHaveLength(24);
  });

  it('escapes text so a name cannot add properties', () => {
    const ics = toIcs(
      [{ ...sub, name: 'A, B; C\\D\nEND:VEVENT' }],
      settings,
      now,
    );
    expect(values(ics, 'SUMMARY')[0]).toBe(
      'A\\, B\\; C\\\\D\\nEND:VEVENT renews · $15.99',
    );
  });

  it('folds long lines at 75 bytes without splitting a character', () => {
    const name = '訂閱🎬'.repeat(20);
    const ics = toIcs([{ ...sub, name }], settings, now);
    for (const line of ics.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
    expect(values(ics, 'SUMMARY')[0]).toBe(`${name} renews · $15.99`);
  });

  it('includes the cancel link', () => {
    const ics = toIcs(
      [{ ...sub, cancelUrl: 'https://example.com/cancel' }],
      settings,
      now,
    );
    expect(values(ics, 'DESCRIPTION')[0]).toBe(
      'Cancel: https://example.com/cancel',
    );
  });

  it('leaves out cancelled subscriptions and rejects an empty calendar', () => {
    expect(() =>
      toIcs([{ ...sub, status: 'cancelled' }], settings, now),
    ).toThrow('No upcoming charges');
  });
});
