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

  if (current === 0) {
    // Fresh install. CREATE_TABLES_SQL is always the latest shape, so no
    // incremental migration needs to run on top of it.
    await db.execAsync(CREATE_TABLES_SQL);
    await seedDefaults(db);
  } else {
    if (current < 2) await migrateToV2(db);
    // Future migrations go here, each guarded by `if (current < N)`.
  }

  if (current !== LATEST_DB_VERSION) {
    await db.execAsync(`PRAGMA user_version = ${LATEST_DB_VERSION};`);
  }
}

/**
 * v1 -> v2: change `txn.customer_id` from ON DELETE CASCADE to ON DELETE SET
 * NULL so that deleting a customer no longer destroys their income/expense
 * rows. SQLite cannot alter a foreign key in place, so the table is rebuilt.
 *
 * `PRAGMA foreign_keys` is a no-op inside a transaction, so it is toggled
 * outside of one — required, because DROP TABLE on the old `txn` would
 * otherwise trip the very constraint being replaced.
 */
async function migrateToV2(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = OFF;');
  try {
    await db.withTransactionAsync(async () => {
      await db.execAsync(`
        CREATE TABLE txn_v2 (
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

        INSERT INTO txn_v2 (
          id, type, amount, category_id, customer_id, description,
          payment_method, notes, transaction_date, created_at, updated_at
        )
        SELECT
          id, type, amount, category_id, customer_id, description,
          payment_method, notes, transaction_date, created_at, updated_at
        FROM txn;

        DROP TABLE txn;
        ALTER TABLE txn_v2 RENAME TO txn;

        CREATE INDEX IF NOT EXISTS idx_txn_date ON txn(transaction_date);
        CREATE INDEX IF NOT EXISTS idx_txn_customer ON txn(customer_id);
        CREATE INDEX IF NOT EXISTS idx_txn_type ON txn(type);
      `);
    });
  } finally {
    await db.execAsync('PRAGMA foreign_keys = ON;');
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
    await db.runAsync('DELETE FROM txn');
    await db.runAsync('DELETE FROM customer');
    await db.runAsync('DELETE FROM category WHERE is_default = 0');
    await db.runAsync('DELETE FROM business');
  });
}
