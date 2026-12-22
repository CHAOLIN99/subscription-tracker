import { describe, expect, it } from 'vitest';
import { PRESETS, presetToForm } from './presets';

describe('PRESETS', () => {
  it('has unique names and https cancel URLs', () => {
    expect(new Set(PRESETS.map((p) => p.name)).size).toBe(PRESETS.length);
    for (const p of PRESETS) expect(p.cancelUrl).toMatch(/^https:\/\/\S+$/);
  });
});

describe('presetToForm', () => {
  it('fills name, cycle, cancel URL and category', () => {
    expect(
      presetToForm({
        name: 'X',
        cycle: { unit: 'year', every: 1 },
        cancelUrl: 'https://x.test/cancel',
      }),
    ).toEqual({
      name: 'X',
      unit: 'year',
      every: '1',
      cancelUrl: 'https://x.test/cancel',
      category: '',
    });
  });
});
