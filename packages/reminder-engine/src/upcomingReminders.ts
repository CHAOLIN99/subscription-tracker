import { addDays } from './date';
import { nextChargeDate } from './nextChargeDate';
import type { Settings, Subscription } from './types';

export type Reminder = {
  subId: string;
  // Local wall-clock time without a zone; the app builds a local Date from it, so DST is handled by the OS.
  fireAt: string;
  kind: 'renewal' | 'trial-end';
  daysBefore: number;
};

export const upcomingReminders = (
  subs: Subscription[],
  settings: Settings,
  today: string,
  horizonDays: number,
): Reminder[] => {
  const end = addDays(today, horizonDays);
  const byKey = new Map<string, Reminder>();

  const add = (sub: Subscription, target: string, kind: Reminder['kind']) => {
    for (const daysBefore of sub.remindDaysBefore) {
      const date = addDays(target, -daysBefore);
      if (date < today || date > end) continue;
      const fireAt = `${date}T${settings.reminderTime}`;
      byKey.set(`${sub.id}|${fireAt}|${kind}`, {
        subId: sub.id,
        fireAt,
        kind,
        daysBefore,
      });
    }
  };

  for (const sub of subs) {
    if (sub.status === 'cancelled') continue;
    const trialEnd = sub.trialEndDate;
    if (trialEnd !== undefined && trialEnd >= today)
      add(sub, trialEnd, 'trial-end');

    // A charge past the horizon can still have a reminder inside it.
    const lastCharge = addDays(end, Math.max(0, ...sub.remindDaysBefore));
    let charge = nextChargeDate(sub, today);
    while (charge <= lastCharge) {
      if (charge !== trialEnd) add(sub, charge, 'renewal');
      charge = nextChargeDate(sub, addDays(charge, 1));
    }
  }

  return [...byKey.values()].sort(
    (a, b) =>
      a.fireAt.localeCompare(b.fireAt) ||
      a.subId.localeCompare(b.subId) ||
      a.kind.localeCompare(b.kind),
  );
};
