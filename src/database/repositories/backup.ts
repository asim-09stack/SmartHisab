/**
 * Whole-database dump and restore, used by the backup service.
 *
 * This deliberately works in raw table rows rather than domain types: a backup
 * must round-trip exactly what is stored, including columns the app does not
 * currently read, so that a file written today still restores after the domain
 * types move on.
 */
import { getDatabase } from '../index';
import { LATEST_DB_VERSION } from '../schema';
import type { CategoryRow, CustomerRow, TxnRow } from './mappers';

export interface BusinessRowRaw {
  id: string;
  name: string;
  business_type: string;
  phone: string | null;
  address: string | null;
  created_at: number;
  updated_at: number;
}

export interface SettingRowRaw {
  key: string;
  value: string;
}

export interface DatabaseDump {
  business: BusinessRowRaw[];
  customer: CustomerRow[];
  category: CategoryRow[];
  txn: TxnRow[];
  settings: SettingRowRaw[];
}

/**
 * Settings that must never come back from a backup file.
 *
 * The PIN itself lives in the keychain, not in SQLite, so restoring
 * `pinEnabled: true` onto a device with no stored PIN would lock the user out
 * of the app permanently. Security settings always stay as they are on *this*
 * device.
 */
const NON_RESTORABLE_SETTINGS = new Set([
  'pinEnabled',
  'biometricEnabled',
  'lockTimeoutMinutes',
]);

export async function dumpAll(): Promise<DatabaseDump> {
  const db = await getDatabase();
  const [business, customer, category, txn, settings] = await Promise.all([
    db.getAllAsync<BusinessRowRaw>('SELECT * FROM business'),
    db.getAllAsync<CustomerRow>('SELECT * FROM customer'),
    db.getAllAsync<CategoryRow>('SELECT * FROM category'),
    db.getAllAsync<TxnRow>('SELECT * FROM txn'),
    db.getAllAsync<SettingRowRaw>('SELECT * FROM settings'),
  ]);
  return { business, customer, category, txn, settings };
}

export const DUMP_DB_VERSION = LATEST_DB_VERSION;

/**
 * Replaces every row in the database with the contents of `dump`, atomically.
 *
 * Parents are inserted before `txn` so the foreign keys hold at every point,
 * and the whole thing runs in one transaction — a failure part-way leaves the
 * existing data untouched rather than half-replaced.
 */
export async function replaceAll(dump: DatabaseDump): Promise<void> {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM txn');
    await db.runAsync('DELETE FROM customer');
    await db.runAsync('DELETE FROM category');
    await db.runAsync('DELETE FROM business');

    for (const row of dump.category) {
      await db.runAsync(
        `INSERT INTO category (id, name, type, icon, color, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [row.id, row.name, row.type, row.icon, row.color, row.is_default, row.created_at],
      );
    }

    for (const row of dump.customer) {
      await db.runAsync(
        `INSERT INTO customer (id, name, phone, address, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id,
          row.name,
          row.phone,
          row.address,
          row.notes,
          row.created_at,
          row.updated_at,
        ],
      );
    }

    for (const row of dump.business) {
      await db.runAsync(
        `INSERT INTO business (id, name, business_type, phone, address, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id,
          row.name,
          row.business_type,
          row.phone,
          row.address,
          row.created_at,
          row.updated_at,
        ],
      );
    }

    for (const row of dump.txn) {
      await db.runAsync(
        `INSERT INTO txn
          (id, type, amount, category_id, customer_id, description, payment_method,
           notes, transaction_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          row.id,
          row.type,
          row.amount,
          row.category_id,
          row.customer_id,
          row.description,
          row.payment_method,
          row.notes,
          row.transaction_date,
          row.created_at,
          row.updated_at,
        ],
      );
    }

    for (const row of dump.settings) {
      if (NON_RESTORABLE_SETTINGS.has(row.key)) continue;
      await db.runAsync(
        `INSERT INTO settings (key, value) VALUES (?, ?)
         ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
        [row.key, row.value],
      );
    }

    // Restored data means there is something to show, so never land the user
    // back in onboarding.
    await db.runAsync(
      `INSERT INTO settings (key, value) VALUES ('onboardingCompleted', 'true')
       ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    );
  });
}
