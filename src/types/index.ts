/**
 * Core domain types for Smart Hisab.
 *
 * Monetary values are always stored and passed around as integer *paisa*
 * (1 NPR = 100 paisa) to avoid floating point errors. Convert to rupees only
 * for display via the currency utils.
 */

export type TransactionType = 'income' | 'expense' | 'credit' | 'payment';

export type CategoryType = 'income' | 'expense';

export type PaymentMethod =
  | 'cash'
  | 'esewa'
  | 'khalti'
  | 'fonepay'
  | 'bank'
  | 'other';

export type BusinessType =
  | 'kirana'
  | 'retail'
  | 'clothing'
  | 'electronics'
  | 'hardware'
  | 'restaurant'
  | 'other';

export type Language = 'en' | 'ne';

export interface Business {
  id: string;
  name: string;
  businessType: BusinessType;
  phone: string | null;
  address: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  createdAt: number;
  updatedAt: number;
}

export interface CustomerWithBalance extends Customer {
  /** Outstanding balance in paisa (credit given - payments received). */
  outstanding: number;
  lastTransactionDate: number | null;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Amount in paisa. Always positive. */
  amount: number;
  categoryId: string | null;
  customerId: string | null;
  description: string;
  paymentMethod: PaymentMethod;
  notes: string | null;
  /** Epoch milliseconds of when the transaction took place. */
  transactionDate: number;
  createdAt: number;
  updatedAt: number;
}

export interface TransactionWithRelations extends Transaction {
  categoryName: string | null;
  categoryIcon: string | null;
  categoryColor: string | null;
  customerName: string | null;
}

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  isDefault: boolean;
  createdAt: number;
}

export interface LedgerEntry {
  id: string;
  transactionDate: number;
  description: string;
  /** Credit given in paisa (udhar). 0 if this entry is a payment. */
  credit: number;
  /** Payment received in paisa. 0 if this entry is a credit. */
  payment: number;
  /** Running outstanding balance in paisa after this entry. */
  runningBalance: number;
  type: TransactionType;
}

export interface AppSettings {
  language: Language;
  biometricEnabled: boolean;
  notificationEnabled: boolean;
  onboardingCompleted: boolean;
  pinEnabled: boolean;
  lockTimeoutMinutes: number;
}

export interface FinancialSummary {
  income: number;
  expense: number;
  net: number;
  creditGiven: number;
  paymentsReceived: number;
  outstanding: number;
}

export type DateRangeKey =
  | 'today'
  | 'week'
  | 'month'
  | 'lastMonth'
  | 'last7'
  | 'custom';
