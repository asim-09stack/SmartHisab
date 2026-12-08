/**
 * SQLite schema + default seed data for Smart Hisab.
 *
 * Notes:
 * - All money columns (`amount`) are INTEGER paisa.
 * - Customer outstanding balance is NEVER stored; it is always derived from the
 *   `txn` ledger (SUM of credit - SUM of payment) to keep a single source of
 *   truth.
 * - The table is named `txn` rather than `transaction` because `transaction`
 *   is a reserved SQL keyword.
 * - `txn.customer_id` is ON DELETE SET NULL, not CASCADE. Income and expense
 *   rows are real business records that happen to name a customer; deleting the
 *   customer must not erase the money. The udhar ledger (credit/payment) *does*
 *   belong to the customer and is removed explicitly in `deleteCustomer`.
 */

export const LATEST_DB_VERSION = 2;

export const CREATE_TABLES_SQL = `
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS business (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  business_type TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS customer (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  notes TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS category (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS txn (
  id TEXT PRIMARY KEY NOT NULL,
  type TEXT NOT NULL,
  amount INTEGER NOT NULL,
  category_id TEXT,
  customer_id TEXT,
  description TEXT NOT NULL DEFAULT '',
  payment_method TEXT NOT NULL DEFAULT 'cash',
  notes TEXT,
  transaction_date INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (category_id) REFERENCES category(id) ON DELETE SET NULL,
  FOREIGN KEY (customer_id) REFERENCES customer(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_txn_date ON txn(transaction_date);
CREATE INDEX IF NOT EXISTS idx_txn_customer ON txn(customer_id);
CREATE INDEX IF NOT EXISTS idx_txn_type ON txn(type);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
`;

export interface SeedCategory {
  id: string;
  name: string;
  type: 'income' | 'expense';
  icon: string;
  color: string;
}

/** Default categories, seeded once on first launch. Stable ids. */
export const DEFAULT_CATEGORIES: SeedCategory[] = [
  // Income
  { id: 'cat_sales', name: 'Sales', type: 'income', icon: 'shopping-bag', color: '#16A34A' },
  { id: 'cat_service', name: 'Service', type: 'income', icon: 'wrench', color: '#0891B2' },
  { id: 'cat_other_income', name: 'Other income', type: 'income', icon: 'circle-plus', color: '#7C3AED' },
  // Expense
  { id: 'cat_rent', name: 'Rent', type: 'expense', icon: 'house', color: '#DC5A5A' },
  { id: 'cat_electricity', name: 'Electricity', type: 'expense', icon: 'zap', color: '#F59E0B' },
  { id: 'cat_internet', name: 'Internet', type: 'expense', icon: 'wifi', color: '#0EA5E9' },
  { id: 'cat_transport', name: 'Transportation', type: 'expense', icon: 'truck', color: '#8B5CF6' },
  { id: 'cat_salary', name: 'Salary', type: 'expense', icon: 'users', color: '#0891B2' },
  { id: 'cat_inventory', name: 'Inventory purchase', type: 'expense', icon: 'package', color: '#B45309' },
  { id: 'cat_food', name: 'Food', type: 'expense', icon: 'utensils', color: '#EA580C' },
  { id: 'cat_maintenance', name: 'Maintenance', type: 'expense', icon: 'hammer', color: '#64748B' },
  { id: 'cat_misc', name: 'Miscellaneous', type: 'expense', icon: 'ellipsis', color: '#7B8580' },
];

export const DEFAULT_SETTINGS: Record<string, string> = {
  language: 'en',
  theme: 'light',
  biometricEnabled: 'false',
  notificationEnabled: 'false',
  onboardingCompleted: 'false',
  pinEnabled: 'false',
  lockTimeoutMinutes: '0',
};
