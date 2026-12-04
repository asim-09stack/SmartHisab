import * as SQLite from 'expo-sqlite';
import {
  CREATE_TABLES_SQL,
  DEFAULT_CATEGORIES,
  DEFAULT_SETTINGS,
  LATEST_DB_VERSION,
} from './schema';

const DB_NAME = 'smart_hisab.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

/**
 * Opens (once) and migrates the database. Safe to call from many places; the
 * underlying open/migrate work runs a single time.
 */
export function getDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) return Promise.resolve(dbInstance);
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await migrate(db);
      dbInstance = db;
      return db;
    })().catch((err) => {
      // Reset so a later retry can attempt init again.
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const versionRow = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  const current = versionRow?.user_version ?? 0;

  if (current < 1) {
    await db.execAsync(CREATE_TABLES_SQL);
    await seedDefaults(db);
  }

  // Future migrations go here, each guarded by `if (current < N)`.

  if (current !== LATEST_DB_VERSION) {
    await db.execAsync(`PRAGMA user_version = ${LATEST_DB_VERSION};`);
  }
}

async function seedDefaults(db: SQLite.SQLiteDatabase): Promise<void> {
  const now = Date.now();
  await db.withTransactionAsync(async () => {
    for (const cat of DEFAULT_CATEGORIES) {
      await db.runAsync(
        `INSERT OR IGNORE INTO category (id, name, type, icon, color, is_default, created_at)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [cat.id, cat.name, cat.type, cat.icon, cat.color, now],
      );
    }
    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
      await db.runAsync(
        'INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)',
        [key, value],
      );
    }
  });
}

/** Test/maintenance helper — wipes all business data (keeps schema). */
export async function resetAllData(): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.execAsync('DELETE FROM txn;');
    await db.execAsync('DELETE FROM customer;');
    await db.execAsync('DELETE FROM category WHERE is_default = 0;');
    await db.execAsync('DELETE FROM business;');
  });
}
