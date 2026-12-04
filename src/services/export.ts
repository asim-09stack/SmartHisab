import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { customersRepo, reportsRepo, transactionsRepo } from '@/database/repositories';
import type { DateRange } from '@/utils/date';
import { formatDateTime } from '@/utils/date';
import { paisaToRupees } from '@/utils/currency';

function escapeCsv(value: string | number | null): string {
  const str = value === null ? '' : String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function toCsv(rows: (string | number | null)[][]): string {
  return rows.map((row) => row.map(escapeCsv).join(',')).join('\n');
}

async function writeAndShare(filename: string, content: string): Promise<boolean> {
  const file = new File(Paths.cache, filename);
  try {
    if (file.exists) file.delete();
    file.create();
    await file.write(content);
  } catch {
    return false;
  }
  if (!(await Sharing.isAvailableAsync())) return false;
  await Sharing.shareAsync(file.uri, {
    mimeType: 'text/csv',
    UTI: 'public.comma-separated-values-text',
    dialogTitle: filename,
  });
  return true;
}

export async function exportTransactions(): Promise<boolean> {
  const txns = await transactionsRepo.listTransactions();
  if (txns.length === 0) return false;
  const rows: (string | number | null)[][] = [
    ['Date', 'Type', 'Category', 'Customer', 'Description', 'Payment Method', 'Amount (NPR)', 'Notes'],
    ...txns.map((t) => [
      formatDateTime(t.transactionDate),
      t.type,
      t.categoryName ?? '',
      t.customerName ?? '',
      t.description,
      t.paymentMethod,
      paisaToRupees(t.amount).toFixed(2),
      t.notes ?? '',
    ]),
  ];
  return writeAndShare('smart-hisab-transactions.csv', toCsv(rows));
}

export async function exportCustomers(): Promise<boolean> {
  const customers = await customersRepo.listCustomers('all');
  if (customers.length === 0) return false;
  const rows: (string | number | null)[][] = [
    ['Name', 'Phone', 'Address', 'Outstanding (NPR)'],
    ...customers.map((c) => [
      c.name,
      c.phone ?? '',
      c.address ?? '',
      paisaToRupees(Math.max(c.outstanding, 0)).toFixed(2),
    ]),
  ];
  return writeAndShare('smart-hisab-customers.csv', toCsv(rows));
}

export async function exportReport(range: DateRange): Promise<boolean> {
  const summary = await reportsRepo.getFinancialSummary(range);
  const rows: (string | number | null)[][] = [
    ['Metric', 'Amount (NPR)'],
    ['Total income', paisaToRupees(summary.income).toFixed(2)],
    ['Total expenses', paisaToRupees(summary.expense).toFixed(2)],
    ['Net cash flow', paisaToRupees(summary.net).toFixed(2)],
    ['Credit given (udhar)', paisaToRupees(summary.creditGiven).toFixed(2)],
    ['Payments received', paisaToRupees(summary.paymentsReceived).toFixed(2)],
    ['Outstanding receivables', paisaToRupees(summary.outstanding).toFixed(2)],
  ];
  return writeAndShare('smart-hisab-report.csv', toCsv(rows));
}
