import type {
  LedgerEntry,
  PaymentMethod,
  Transaction,
  TransactionType,
  TransactionWithRelations,
} from '@/types';
import type { DateRange } from '@/utils/date';
import { newId } from '@/utils/id';
import { getDatabase } from '../index';
import { mapTransaction, type TxnJoinRow, type TxnRow } from './mappers';

export interface TransactionInput {
  type: TransactionType;
  amount: number;
  categoryId: string | null;
  customerId: string | null;
  description: string;
  paymentMethod: PaymentMethod;
  notes: string | null;
  transactionDate: number;
}

const SELECT_WITH_RELATIONS = `
  SELECT t.*,
         c.name AS category_name,
         c.icon AS category_icon,
         c.color AS category_color,
         cu.name AS customer_name
  FROM txn t
  LEFT JOIN category c ON c.id = t.category_id
  LEFT JOIN customer cu ON cu.id = t.customer_id
`;

export async function createTransaction(
  input: TransactionInput,
): Promise<string> {
  const db = await getDatabase();
  const id = newId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO txn
      (id, type, amount, category_id, customer_id, description, payment_method, notes, transaction_date, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      input.type,
      input.amount,
      input.categoryId,
      input.customerId,
      input.description,
      input.paymentMethod,
      input.notes,
      input.transactionDate,
      now,
      now,
    ],
  );
  return id;
}

export async function updateTransaction(
  id: string,
  input: TransactionInput,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE txn SET
      type = ?, amount = ?, category_id = ?, customer_id = ?, description = ?,
      payment_method = ?, notes = ?, transaction_date = ?, updated_at = ?
     WHERE id = ?`,
    [
      input.type,
      input.amount,
      input.categoryId,
      input.customerId,
      input.description,
      input.paymentMethod,
      input.notes,
      input.transactionDate,
      Date.now(),
      id,
    ],
  );
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM txn WHERE id = ?', [id]);
}

export async function getTransactionById(
  id: string,
): Promise<TransactionWithRelations | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<TxnJoinRow>(
    `${SELECT_WITH_RELATIONS} WHERE t.id = ?`,
    [id],
  );
  return row ? mapTransaction(row) : null;
}

export interface ListFilters {
  type?: TransactionType;
  /** Restrict to income+expense "cash" transactions or credit+payment, etc. */
  types?: TransactionType[];
  customerId?: string;
  search?: string;
  range?: DateRange;
  limit?: number;
}

export async function listTransactions(
  filters: ListFilters = {},
): Promise<TransactionWithRelations[]> {
  const db = await getDatabase();
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (filters.type) {
    where.push('t.type = ?');
    params.push(filters.type);
  }
  if (filters.types && filters.types.length > 0) {
    where.push(`t.type IN (${filters.types.map(() => '?').join(',')})`);
    params.push(...filters.types);
  }
  if (filters.customerId) {
    where.push('t.customer_id = ?');
    params.push(filters.customerId);
  }
  if (filters.range) {
    where.push('t.transaction_date BETWEEN ? AND ?');
    params.push(filters.range.start, filters.range.end);
  }
  if (filters.search && filters.search.trim() !== '') {
    const q = `%${filters.search.trim().toLowerCase()}%`;
    where.push(
      `(LOWER(t.description) LIKE ? OR LOWER(COALESCE(c.name, '')) LIKE ? OR LOWER(COALESCE(cu.name, '')) LIKE ? OR CAST(t.amount / 100 AS TEXT) LIKE ?)`,
    );
    params.push(q, q, q, q);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const limitSql = filters.limit ? `LIMIT ${filters.limit}` : '';
  const rows = await db.getAllAsync<TxnJoinRow>(
    `${SELECT_WITH_RELATIONS} ${whereSql} ORDER BY t.transaction_date DESC, t.created_at DESC ${limitSql}`,
    params,
  );
  return rows.map(mapTransaction);
}

/** Chronological ledger (credit/payment) for one customer with running balance. */
export async function getCustomerLedger(
  customerId: string,
): Promise<LedgerEntry[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<TxnRow>(
    `SELECT * FROM txn
     WHERE customer_id = ? AND type IN ('credit', 'payment')
     ORDER BY transaction_date ASC, created_at ASC`,
    [customerId],
  );

  let running = 0;
  return rows.map((row) => {
    const credit = row.type === 'credit' ? row.amount : 0;
    const payment = row.type === 'payment' ? row.amount : 0;
    running += credit - payment;
    return {
      id: row.id,
      transactionDate: row.transaction_date,
      description: row.description,
      credit,
      payment,
      runningBalance: running,
      type: row.type,
    };
  });
}

/** Per-type totals within a date range (paisa). */
export async function getTypeTotals(
  range?: DateRange,
): Promise<Record<TransactionType, number>> {
  const db = await getDatabase();
  const where = range ? 'WHERE transaction_date BETWEEN ? AND ?' : '';
  const params = range ? [range.start, range.end] : [];
  const rows = await db.getAllAsync<{ type: TransactionType; total: number }>(
    `SELECT type, COALESCE(SUM(amount), 0) AS total FROM txn ${where} GROUP BY type`,
    params,
  );
  const totals: Record<TransactionType, number> = {
    income: 0,
    expense: 0,
    credit: 0,
    payment: 0,
  };
  for (const row of rows) totals[row.type] = row.total;
  return totals;
}

export async function getTransactionCount(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM txn',
  );
  return row?.count ?? 0;
}
