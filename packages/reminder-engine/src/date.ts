const DAY_MS = 86_400_000;

const parse = (date: string): [number, number, number] => {
  const [y = 0, m = 1, d = 1] = date.split('-').map(Number);
  return [y, m, d];
};

const format = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export const toDayNumber = (date: string): number => {
  const [y, m, d] = parse(date);
  return Date.UTC(y, m - 1, d) / DAY_MS;
};

export const addDays = (date: string, days: number): string =>
  format((toDayNumber(date) + days) * DAY_MS);

// Always counts from the original anchor so a clamped Feb 28 does not drag later months down.
export const addMonths = (anchor: string, months: number): string => {
  const [y, m, d] = parse(anchor);
  const index = y * 12 + (m - 1) + months;
  const year = Math.floor(index / 12);
  const month = index - year * 12;
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return format(Date.UTC(year, month, Math.min(d, lastDay)));
};

export const monthIndex = (date: string): number => {
  const [y, m] = parse(date);
  return y * 12 + (m - 1);
};
