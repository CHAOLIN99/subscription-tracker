export type Subscription = {
  id: string;
  name: string;
  priceMinor: number;
  currency: string;
  cycle: { unit: 'day' | 'week' | 'month' | 'year'; every: number };
  firstChargeDate: string;
  trialEndDate?: string;
  cancelUrl?: string;
  category?: string;
  status: 'active' | 'cancelled';
  remindDaysBefore: number[];
  notes?: string;
  createdAt: string;
};

export type Settings = {
  reminderTime: string;
  defaultRemindDaysBefore: number[];
  displayCurrency: string;
};
