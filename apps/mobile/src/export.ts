import type { Subscription } from 'reminder-engine';

const HEADER = [
  'id',
  'name',
  'priceMinor',
  'currency',
  'cycleUnit',
  'cycleEvery',
  'firstChargeDate',
  'trialEndDate',
  'cancelUrl',
  'category',
  'status',
  'remindDaysBefore',
  'notes',
  'createdAt',
];

// RFC 4180: quote fields containing a comma, quote or line break; double inner quotes.
function field(value: string | number | undefined): string {
  const text = String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(subs: Subscription[]): string {
  const rows = subs.map((s) =>
    [
      s.id,
      s.name,
      s.priceMinor,
      s.currency,
      s.cycle.unit,
      s.cycle.every,
      s.firstChargeDate,
      s.trialEndDate,
      s.cancelUrl,
      s.category,
      s.status,
      s.remindDaysBefore.join(' '),
      s.notes,
      s.createdAt,
    ]
      .map(field)
      .join(','),
  );
  return [HEADER.join(','), ...rows].join('\r\n') + '\r\n';
}

export function toJson(subs: Subscription[]): string {
  return JSON.stringify(subs, null, 2);
}
