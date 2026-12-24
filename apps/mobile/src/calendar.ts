import { upcomingReminders } from 'reminder-engine';
import type { Reminder, Settings, Subscription } from 'reminder-engine';
import { todayLocal } from './dates';
import { formatMoney } from './money';

// Today plus 364 days: twelve months without repeating a yearly charge due today.
const HORIZON_DAYS = 364;
const MAX_LINE_BYTES = 75;

const escapeText = (text: string) =>
  text.replace(/[\\;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n');

// RFC 5545: lines over 75 bytes continue on the next line after a space. Splits between characters, not bytes.
function fold(line: string): string {
  const encoder = new TextEncoder();
  let folded = '';
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > MAX_LINE_BYTES) {
      folded += '\r\n ';
      bytes = 1;
    }
    folded += char;
    bytes += size;
  }
  return folded;
}

// Offset from the event's midnight start. Whole days stay days, so a DST change does not move the alert.
function trigger(daysBefore: number, reminderTime: string): string {
  const [h = 0, m = 0] = reminderTime.split(':').map(Number);
  const minutes = h * 60 + m - daysBefore * 1440;
  const abs = Math.abs(minutes);
  const days = Math.floor(abs / 1440);
  const time = `T${String(Math.floor((abs % 1440) / 60))}H${String(abs % 60)}M`;
  return `${minutes < 0 ? '-' : ''}P${days > 0 ? `${String(days)}D` : ''}${time}`;
}

function toEvent(
  sub: Subscription,
  date: string,
  kind: Reminder['kind'],
  reminderTime: string,
  stamp: string,
): string[] {
  const price = formatMoney(sub.priceMinor, sub.currency);
  const summary =
    kind === 'trial-end'
      ? `${sub.name} trial ends`
      : `${sub.name} renews · ${price}`;
  return [
    'BEGIN:VEVENT',
    // Stable, so importing a newer export can update events instead of duplicating them.
    `UID:${sub.id}-${kind}-${date}@subscription-tracker`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${date.replaceAll('-', '')}`,
    `SUMMARY:${escapeText(summary)}`,
    ...(sub.cancelUrl === undefined
      ? []
      : [`DESCRIPTION:${escapeText(`Cancel: ${sub.cancelUrl}`)}`]),
    'TRANSP:TRANSPARENT',
    ...[...new Set(sub.remindDaysBefore)].flatMap((daysBefore) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(summary)}`,
      `TRIGGER:${trigger(daysBefore, reminderTime)}`,
      'END:VALARM',
    ]),
    'END:VEVENT',
  ];
}

// One event per charge, not an RRULE: RRULE skips short months instead of clamping to their last day.
export function toIcs(
  subs: Subscription[],
  settings: Settings,
  now: Date,
): string {
  const stamp = now.toISOString().replace(/[-:]|\.\d+/g, '');
  const events = subs.flatMap((sub) =>
    // A zero-day reminder lands on the charge or trial end itself, so the engine decides the dates.
    upcomingReminders(
      [{ ...sub, remindDaysBefore: [0] }],
      settings,
      todayLocal(now),
      HORIZON_DAYS,
    ).flatMap(({ fireAt, kind }) =>
      toEvent(sub, fireAt.slice(0, 10), kind, settings.reminderTime, stamp),
    ),
  );
  if (events.length === 0) {
    throw new Error('No upcoming charges to export.');
  }
  return (
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Subscription Tracker//EN',
      ...events,
      'END:VCALENDAR',
    ]
      .map(fold)
      .join('\r\n') + '\r\n'
  );
}
