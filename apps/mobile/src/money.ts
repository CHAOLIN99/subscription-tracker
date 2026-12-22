const formatter = (currency: string) =>
  new Intl.NumberFormat(undefined, { style: 'currency', currency });

export function minorDigits(currency: string): number {
  return formatter(currency).resolvedOptions().maximumFractionDigits ?? 2;
}

// String handling, not float multiplication: 1.15 * 100 is 114.99999999999999.
export function parseMoney(
  input: string,
  currency: string,
): number | undefined {
  const text = input.trim();
  if (!/^\d+(\.\d+)?$/.test(text)) return undefined;
  const [whole = '', fraction = ''] = text.split('.');
  const digits = minorDigits(currency);
  if (fraction.length > digits) return undefined;
  const minor = Number(whole + fraction.padEnd(digits, '0'));
  return Number.isSafeInteger(minor) ? minor : undefined;
}

// Inverse of parseMoney, for pre-filling the edit form.
export function minorToInput(minor: number, currency: string): string {
  const digits = minorDigits(currency);
  if (digits === 0) return String(minor);
  const padded = String(minor).padStart(digits + 1, '0');
  return `${padded.slice(0, -digits)}.${padded.slice(-digits)}`;
}

export function formatMoney(minor: number, currency: string): string {
  return formatter(currency).format(minor / 10 ** minorDigits(currency));
}

// Display currencies, one line each: totals are never summed across currencies.
export function formatTotals(totals: Record<string, number>): string[] {
  return Object.entries(totals).map(([currency, minor]) =>
    formatMoney(minor, currency),
  );
}
