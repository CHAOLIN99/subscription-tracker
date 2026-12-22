const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DAY_MS = 86_400_000;

export const pad = (n: number) => String(n).padStart(2, '0');

// Device-local calendar date: what the user means by "today".
export function todayLocal(now = new Date()): string {
  return `${String(now.getFullYear())}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isValidDate(value: string): boolean {
  const m = DATE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === mo - 1 &&
    date.getUTCDate() === d
  );
}

export function daysUntil(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
}

const inDays = (days: number) =>
  days === 0 ? 'today' : `in ${String(days)} ${days === 1 ? 'day' : 'days'}`;

export const dueLabel = (days: number) => `Due ${inDays(days)}`;
export const trialLabel = (days: number) => `Trial ends ${inDays(days)}`;
