import type { Subscription } from './types';

const MONTHLY_FACTOR = {
  day: 365 / 12,
  week: 52 / 12,
  month: 1,
  year: 1 / 12,
} as const;

export const monthlyTotal = (subs: Subscription[]): Record<string, number> => {
  const exact: Record<string, number> = {};
  for (const sub of subs) {
    if (sub.status === 'cancelled') continue;
    const monthly =
      (sub.priceMinor * MONTHLY_FACTOR[sub.cycle.unit]) / sub.cycle.every;
    exact[sub.currency] = (exact[sub.currency] ?? 0) + monthly;
  }
  return Object.fromEntries(
    Object.entries(exact).map(([currency, value]) => [
      currency,
      Math.round(value),
    ]),
  );
};
