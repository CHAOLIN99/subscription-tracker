import { describe, expect, it } from 'vitest';
import {
  formatMoney,
  formatTotals,
  minorDigits,
  minorToInput,
  parseMoney,
} from './money';

describe('minorDigits', () => {
  it('comes from the currency', () => {
    expect(minorDigits('USD')).toBe(2);
    expect(minorDigits('JPY')).toBe(0);
  });
});

describe('parseMoney', () => {
  it.each([
    ['15.99', 'USD', 1599],
    ['1.15', 'USD', 115],
    ['5', 'USD', 500],
    ['5.5', 'USD', 550],
    ['0', 'USD', 0],
    [' 12.00 ', 'USD', 1200],
    ['500', 'JPY', 500],
  ])('%s %s -> %d', (input, currency, minor) => {
    expect(parseMoney(input, currency)).toBe(minor);
  });

  it.each([
    ['1.999', 'USD'],
    ['5.5', 'JPY'],
    ['', 'USD'],
    ['abc', 'USD'],
    ['-1', 'USD'],
    ['1,5', 'USD'],
    ['.5', 'USD'],
    ['1e3', 'USD'],
    ['99999999999999999', 'USD'],
  ])('rejects %j %s', (input, currency) => {
    expect(parseMoney(input, currency)).toBeUndefined();
  });
});

describe('formatMoney', () => {
  it('formats minor units in the currency', () => {
    expect(formatMoney(1599, 'USD')).toContain('15.99');
    expect(formatMoney(500, 'JPY')).toContain('500');
    expect(formatMoney(500, 'JPY')).not.toContain('.');
  });
});

describe('formatTotals', () => {
  it('gives one line per currency', () => {
    expect(formatTotals({ USD: 1000, JPY: 300 })).toHaveLength(2);
    expect(formatTotals({})).toEqual([]);
  });
});

describe('minorToInput', () => {
  it('round-trips with parseMoney', () => {
    expect(minorToInput(1599, 'USD')).toBe('15.99');
    expect(minorToInput(5, 'USD')).toBe('0.05');
    expect(minorToInput(500, 'JPY')).toBe('500');
    expect(parseMoney(minorToInput(105, 'USD'), 'USD')).toBe(105);
  });
});
