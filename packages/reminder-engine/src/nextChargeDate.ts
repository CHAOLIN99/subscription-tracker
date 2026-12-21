import { addDays, addMonths, monthIndex, toDayNumber } from './date';
import type { Subscription } from './types';

export const nextChargeDate = (sub: Subscription, today: string): string => {
  const first = sub.firstChargeDate;
  if (first >= today) return first;

  const { unit, every } = sub.cycle;
  if (unit === 'day' || unit === 'week') {
    const step = every * (unit === 'week' ? 7 : 1);
    const n = Math.ceil((toDayNumber(today) - toDayNumber(first)) / step);
    return addDays(first, n * step);
  }

  const step = every * (unit === 'year' ? 12 : 1);
  let n = Math.floor((monthIndex(today) - monthIndex(first)) / step);
  let charge = addMonths(first, n * step);
  // The estimate lands in today's month or earlier, so this runs at most a couple of times.
  while (charge < today) {
    n += 1;
    charge = addMonths(first, n * step);
  }
  return charge;
};
