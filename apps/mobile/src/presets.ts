import type { Subscription } from 'reminder-engine';
import type { FormValues } from './form';

export type Preset = {
  name: string;
  cycle: Subscription['cycle'];
  cancelUrl: string;
  category?: string;
};

// No prices: they differ by region and plan.
export const PRESETS: Preset[] = [
  {
    name: 'Netflix',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://www.netflix.com/cancelplan',
    category: 'Streaming',
  },
  {
    name: 'Spotify',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://www.spotify.com/account/subscription/',
    category: 'Music',
  },
  {
    name: 'YouTube Premium',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://www.youtube.com/paid_memberships',
    category: 'Streaming',
  },
  {
    name: 'Disney+',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://www.disneyplus.com/account/subscription',
    category: 'Streaming',
  },
  {
    name: 'Amazon Prime',
    cycle: { unit: 'year', every: 1 },
    cancelUrl: 'https://www.amazon.com/gp/primecentral',
    category: 'Shopping',
  },
  {
    name: 'Microsoft 365',
    cycle: { unit: 'year', every: 1 },
    cancelUrl: 'https://account.microsoft.com/services',
    category: 'Software',
  },
  {
    name: 'Adobe Creative Cloud',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://account.adobe.com/plans',
    category: 'Software',
  },
  {
    name: 'Dropbox',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://www.dropbox.com/account/plan',
    category: 'Storage',
  },
  {
    name: 'Google One',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://one.google.com/settings',
    category: 'Storage',
  },
  {
    name: 'iCloud+',
    cycle: { unit: 'month', every: 1 },
    cancelUrl: 'https://support.apple.com/en-us/118428',
    category: 'Storage',
  },
];

export function presetToForm(p: Preset): Partial<FormValues> {
  return {
    name: p.name,
    unit: p.cycle.unit,
    every: String(p.cycle.every),
    cancelUrl: p.cancelUrl,
    category: p.category ?? '',
  };
}
