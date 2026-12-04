import type { PaymentMethod } from '@/types';

export const PAYMENT_METHODS: PaymentMethod[] = [
  'cash',
  'esewa',
  'khalti',
  'fonepay',
  'bank',
  'other',
];

export const PAYMENT_METHOD_ICON: Record<PaymentMethod, string> = {
  cash: 'banknote',
  esewa: 'smartphone',
  khalti: 'smartphone',
  fonepay: 'smartphone',
  bank: 'credit-card',
  other: 'tag',
};
