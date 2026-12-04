import type { FinancialSummary } from '@/types';
import { type DateRange, startOfDay } from '@/utils/date';
import { getDatabase } from '../index';
import { getOutstandingSummary } from './customers';
import { getTypeTotals } from './transactions';

export async function getFinancialSummary(
  range?: DateRange,
): Promise<FinancialSummary> {
  const totals = await getTypeTotals(range);
  const { totalOutstanding } = await getOutstandingSummary();
  return {
    income: totals.income,
    expense: totals.expense,
    net: totals.income - totals.expense,
    creditGiven: totals.credit,
    paymentsReceived: totals.payment,
    outstanding: totalOutstanding,
  };
}

export interface ExpenseBreakdownItem {
  categoryId: string | null;
  name: string;
  color: string;
  total: number;
}

export async function getExpenseBreakdown(
  range?: DateRange,
): Promise<ExpenseBreakdownItem[]> {
  const db = await getDatabase();
  const where = range
    ? "WHERE t.type = 'expense' AND t.transaction_date BETWEEN ? AND ?"
    : "WHERE t.type = 'expense'";
  const params = range ? [range.start, range.end] : [];
  const rows = await db.getAllAsync<{
    category_id: string | null;
    name: string | null;
    color: string | null;
    total: number;
  }>(
    `SELECT t.category_id,
            c.name AS name,
            c.color AS color,
            COALESCE(SUM(t.amount), 0) AS total
     FROM txn t
     LEFT JOIN category c ON c.id = t.category_id
     ${where}
     GROUP BY t.category_id
     ORDER BY total DESC`,
    params,
  );
  return rows.map((r) => ({
    categoryId: r.category_id,
    name: r.name ?? 'Uncategorized',
    color: r.color ?? '#7B8580',
    total: r.total,
  }));
}

export interface TrendPoint {
  date: number;
  income: number;
  expense: number;
}

/** Daily income/expense buckets across the given range. */
export async function getDailyTrend(range: DateRange): Promise<TrendPoint[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
    type: 'income' | 'expense';
    amount: number;
    transaction_date: number;
  }>(
    `SELECT type, amount, transaction_date FROM txn
     WHERE type IN ('income', 'expense') AND transaction_date BETWEEN ? AND ?`,
    [range.start, range.end],
  );

  const buckets = new Map<number, TrendPoint>();
  const dayMs = 24 * 60 * 60 * 1000;
  for (let d = startOfDay(range.start); d <= range.end; d += dayMs) {
    buckets.set(d, { date: d, income: 0, expense: 0 });
  }
  for (const row of rows) {
    const day = startOfDay(row.transaction_date);
    const point = buckets.get(day);
    if (point) {
      if (row.type === 'income') point.income += row.amount;
      else point.expense += row.amount;
    }
  }
  return Array.from(buckets.values()).sort((a, b) => a.date - b.date);
}

export async function getCollectedThisMonth(): Promise<number> {
  const db = await getDatabase();
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const row = await db.getFirstAsync<{ total: number }>(
    `SELECT COALESCE(SUM(amount), 0) AS total FROM txn
     WHERE type = 'payment' AND transaction_date >= ?`,
    [start],
  );
  return row?.total ?? 0;
}
