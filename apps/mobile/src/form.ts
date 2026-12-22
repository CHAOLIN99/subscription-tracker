import type { Settings, Subscription } from 'reminder-engine';
import { isValidDate } from './dates';
import type { NewSubscription } from './db';
import { minorToInput, parseMoney } from './money';

export type CycleUnit = Subscription['cycle']['unit'];

export type FormValues = {
  name: string;
  price: string;
  currency: string;
  unit: CycleUnit;
  every: string;
  firstChargeDate: string;
  trialEndDate: string;
  cancelUrl: string;
  offsets: string;
  category: string;
  notes: string;
};

type FormErrors = Partial<Record<keyof FormValues, string>>;

export type FormResult =
  | { ok: true; value: Omit<NewSubscription, 'status'> }
  | { ok: false; errors: FormErrors };

export function emptyForm(settings: Settings): FormValues {
  return {
    name: '',
    price: '',
    currency: settings.displayCurrency,
    unit: 'month',
    every: '1',
    firstChargeDate: '',
    trialEndDate: '',
    cancelUrl: '',
    offsets: settings.defaultRemindDaysBefore.join(', '),
    category: '',
    notes: '',
  };
}

export function toFormValues(sub: Subscription): FormValues {
  return {
    name: sub.name,
    price: minorToInput(sub.priceMinor, sub.currency),
    currency: sub.currency,
    unit: sub.cycle.unit,
    every: String(sub.cycle.every),
    firstChargeDate: sub.firstChargeDate,
    trialEndDate: sub.trialEndDate ?? '',
    cancelUrl: sub.cancelUrl ?? '',
    offsets: sub.remindDaysBefore.join(', '),
    category: sub.category ?? '',
    notes: sub.notes ?? '',
  };
}

export function parseOffsets(input: string): number[] | undefined {
  const parts = input
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p !== '');
  if (!parts.every((p) => /^\d{1,3}$/.test(p))) return undefined;
  return parts.map(Number);
}

const blankToUndefined = (s: string) => s.trim() || undefined;

export function validateForm(v: FormValues): FormResult {
  const errors: FormErrors = {};
  const currency = v.currency.trim().toUpperCase();

  if (v.name.trim() === '') errors.name = 'Enter a name.';
  if (!/^[A-Z]{3}$/.test(currency)) {
    errors.currency = 'Use a 3-letter code, e.g. USD.';
  }
  const priceMinor = errors.currency
    ? undefined
    : parseMoney(v.price, currency);
  if (!errors.currency && priceMinor === undefined) {
    errors.price =
      'Enter a price like 15.99, with no more decimals than the currency has.';
  }
  const every = /^\d{1,3}$/.test(v.every.trim()) ? Number(v.every) : 0;
  if (every < 1) errors.every = 'Enter a whole number from 1 to 999.';
  if (!isValidDate(v.firstChargeDate.trim())) {
    errors.firstChargeDate = 'Use a real date as YYYY-MM-DD.';
  }
  const trialEndDate = blankToUndefined(v.trialEndDate);
  if (trialEndDate !== undefined && !isValidDate(trialEndDate)) {
    errors.trialEndDate = 'Use a real date as YYYY-MM-DD, or leave empty.';
  }
  const cancelUrl = blankToUndefined(v.cancelUrl);
  if (cancelUrl !== undefined && !/^https?:\/\/\S+$/i.test(cancelUrl)) {
    errors.cancelUrl = 'Start with http:// or https://, or leave empty.';
  }
  const remindDaysBefore = parseOffsets(v.offsets);
  if (remindDaysBefore === undefined) {
    errors.offsets = 'Use whole days separated by commas, e.g. 3, 1.';
  }

  if (
    Object.keys(errors).length > 0 ||
    priceMinor === undefined ||
    remindDaysBefore === undefined
  ) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    value: {
      name: v.name.trim(),
      priceMinor,
      currency,
      cycle: { unit: v.unit, every },
      firstChargeDate: v.firstChargeDate.trim(),
      trialEndDate,
      cancelUrl,
      category: blankToUndefined(v.category),
      remindDaysBefore,
      notes: blankToUndefined(v.notes),
    },
  };
}
