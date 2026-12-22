import { upcomingReminders } from 'reminder-engine';
import type { Reminder, Settings, Subscription } from 'reminder-engine';
import { pad, todayLocal } from '../dates';
import { formatMoney } from '../money';

// iOS keeps 64 pending notifications; stay under it.
export const MAX_SCHEDULED = 60;
const HORIZON_DAYS = 365;

export type PlannedNotification = {
  subId: string;
  kind: Reminder['kind'];
  // Local wall-clock "YYYY-MM-DDTHH:mm".
  fireAt: string;
  title: string;
  body: string;
};

// "YYYY-MM-DDTHH:mm" as a local Date: the OS handles DST.
export function localDate(fireAt: string): Date {
  const [date = '', time = ''] = fireAt.split('T');
  const [y = 0, mo = 1, d = 1] = date.split('-').map(Number);
  const [h = 0, mi = 0] = time.split(':').map(Number);
  return new Date(y, mo - 1, d, h, mi);
}

const when = (days: number) =>
  days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${String(days)} days`;

function reminderBody(sub: Subscription, reminder: Reminder): string {
  const timing = when(reminder.daysBefore);
  return reminder.kind === 'trial-end'
    ? `${sub.name} trial ends ${timing}`
    : `${sub.name} renews ${timing} · ${formatMoney(sub.priceMinor, sub.currency)}`;
}

// Nearest reminders still in the future, capped for the OS limit.
export function planNotifications(
  subs: Subscription[],
  settings: Settings,
  now: Date,
): PlannedNotification[] {
  const byId = new Map(subs.map((s) => [s.id, s]));
  const nowLocal = `${todayLocal(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const planned: PlannedNotification[] = [];
  for (const r of upcomingReminders(
    subs,
    settings,
    todayLocal(now),
    HORIZON_DAYS,
  )) {
    const sub = byId.get(r.subId);
    if (!sub || r.fireAt <= nowLocal) continue;
    planned.push({
      subId: r.subId,
      kind: r.kind,
      fireAt: r.fireAt,
      title: r.kind === 'trial-end' ? 'Trial ending' : 'Upcoming charge',
      body: reminderBody(sub, r),
    });
    if (planned.length === MAX_SCHEDULED) break;
  }
  return planned;
}
