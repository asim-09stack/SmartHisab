import type { Customer, CustomerWithBalance } from '@/types';
import { newId } from '@/utils/id';
import { getDatabase } from '../index';
import { mapCustomer, type CustomerRow } from './mappers';

export interface CustomerInput {
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
}

export type CustomerFilter = 'all' | 'owes' | 'clear';

interface CustomerBalanceRow extends CustomerRow {
  outstanding: number;
  last_transaction_date: number | null;
}

const SELECT_WITH_BALANCE = `
  SELECT cu.*,
    COALESCE(SUM(CASE WHEN t.type = 'credit' THEN t.amount
                      WHEN t.type = 'payment' THEN -t.amount
                      ELSE 0 END), 0) AS outstanding,
    MAX(t.transaction_date) AS last_transaction_date
  FROM customer cu
  LEFT JOIN txn t ON t.customer_id = cu.id
`;

function mapWithBalance(row: CustomerBalanceRow): CustomerWithBalance {
  return {
    ...mapCustomer(row),
    outstanding: row.outstanding,
    lastTransactionDate: row.last_transaction_date,
  };
}

export async function createCustomer(input: CustomerInput): Promise<string> {
  const db = await getDatabase();
  const id = newId();
  const now = Date.now();
  await db.runAsync(
    `INSERT INTO customer (id, name, phone, address, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, input.name, input.phone, input.address, input.notes, now, now],
  );
  return id;
}

export async function updateCustomer(
  id: string,
  input: CustomerInput,
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE customer SET name = ?, phone = ?, address = ?, notes = ?, updated_at = ?
     WHERE id = ?`,
    [input.name, input.phone, input.address, input.notes, Date.now(), id],
  );
}

export interface DeleteCustomerPreview {
  /** Udhar ledger rows that will be deleted along with the customer. */
  ledgerEntries: number;
  /** Income/expense rows that will be kept, with the customer link removed. */
  keptTransactions: number;
}

/**
 * What `deleteCustomer` is about to do, so the confirmation dialog can state it
 * in real numbers instead of a vague warning.
 */
export async function previewDeleteCustomer(
  id: string,
): Promise<DeleteCustomerPreview> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ ledger: number; kept: number }>(
    `SELECT
       COALESCE(SUM(CASE WHEN type IN ('credit', 'payment') THEN 1 ELSE 0 END), 0) AS ledger,
       COALESCE(SUM(CASE WHEN type IN ('income', 'expense') THEN 1 ELSE 0 END), 0) AS kept
     FROM txn WHERE customer_id = ?`,
    [id],
  );
  return {
    ledgerEntries: row?.ledger ?? 0,
    keptTransactions: row?.kept ?? 0,
  };
}

/**
 * Deletes a customer and their udhar ledger, but preserves income and expense
 * rows — those are money that actually moved through the business, so erasing
 * them would silently change the books. They keep their amount, date and
 * category and simply lose the customer link.
 */
export async function deleteCustomer(id: string): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      "DELETE FROM txn WHERE customer_id = ? AND type IN ('credit', 'payment')",
      [id],
    );
    await db.runAsync(
      'UPDATE txn SET customer_id = NULL, updated_at = ? WHERE customer_id = ?',
      [Date.now(), id],
    );
    await db.runAsync('DELETE FROM customer WHERE id = ?', [id]);
  });
}

export async function getCustomerById(id: string): Promise<Customer | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CustomerRow>(
    'SELECT * FROM customer WHERE id = ?',
    [id],
  );
  return row ? mapCustomer(row) : null;
}

export async function getCustomerWithBalance(
  id: string,
): Promise<CustomerWithBalance | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CustomerBalanceRow>(
    `${SELECT_WITH_BALANCE} WHERE cu.id = ? GROUP BY cu.id`,
    [id],
  );
  return row ? mapWithBalance(row) : null;
}

export async function listCustomers(
  filter: CustomerFilter = 'all',
  search = '',
): Promise<CustomerWithBalance[]> {
  const db = await getDatabase();
  const params: (string | number)[] = [];
  let having = '';
  if (filter === 'owes') having = 'HAVING outstanding > 0';
  else if (filter === 'clear') having = 'HAVING outstanding <= 0';

  let searchSql = '';
  if (search.trim() !== '') {
    const q = `%${search.trim().toLowerCase()}%`;
    searchSql = `WHERE LOWER(cu.name) LIKE ? OR LOWER(COALESCE(cu.phone, '')) LIKE ?`;
    params.push(q, q);
  }

  const rows = await db.getAllAsync<CustomerBalanceRow>(
    `${SELECT_WITH_BALANCE} ${searchSql} GROUP BY cu.id ${having}
     ORDER BY outstanding DESC, cu.name ASC`,
    params,
  );
  return rows.map(mapWithBalance);
}

export interface OutstandingSummary {
  totalOutstanding: number;
  customersWithDues: number;
}

export async function getOutstandingSummary(): Promise<OutstandingSummary> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{
    total: number;
    count: number;
  }>(
    `SELECT COALESCE(SUM(bal), 0) AS total, COUNT(*) AS count FROM (
       SELECT SUM(CASE WHEN t.type = 'credit' THEN t.amount
                       WHEN t.type = 'payment' THEN -t.amount
                       ELSE 0 END) AS bal
       FROM customer cu
       JOIN txn t ON t.customer_id = cu.id
       GROUP BY cu.id
       HAVING bal > 0
     )`,
  );
  return {
    totalOutstanding: row?.total ?? 0,
    customersWithDues: row?.count ?? 0,
  };
}

export async function getCustomerCount(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM customer',
  );
  return row?.count ?? 0;
}
