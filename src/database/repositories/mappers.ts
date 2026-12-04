import type {
  Category,
  Customer,
  Transaction,
  TransactionWithRelations,
} from '@/types';

export interface CustomerRow {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  notes: string | null;
  created_at: number;
  updated_at: number;
}

export interface TxnRow {
  id: string;
  type: Transaction['type'];
  amount: number;
  category_id: string | null;
  customer_id: string | null;
  description: string;
  payment_method: Transaction['paymentMethod'];
  notes: string | null;
  transaction_date: number;
  created_at: number;
  updated_at: number;
}

export interface TxnJoinRow extends TxnRow {
  category_name: string | null;
  category_icon: string | null;
  category_color: string | null;
  customer_name: string | null;
}

export interface CategoryRow {
  id: string;
  name: string;
  type: Category['type'];
  icon: string;
  color: string;
  is_default: number;
  created_at: number;
}

export function mapCustomer(row: CustomerRow): Customer {
  return {
    id: row.id,
    name: row.name,
    phone: row.phone,
    address: row.address,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapTransaction(row: TxnJoinRow): TransactionWithRelations {
  return {
    id: row.id,
    type: row.type,
    amount: row.amount,
    categoryId: row.category_id,
    customerId: row.customer_id,
    description: row.description,
    paymentMethod: row.payment_method,
    notes: row.notes,
    transactionDate: row.transaction_date,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    categoryName: row.category_name,
    categoryIcon: row.category_icon,
    categoryColor: row.category_color,
    customerName: row.customer_name,
  };
}

export function mapCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    type: row.type,
    icon: row.icon,
    color: row.color,
    isDefault: row.is_default === 1,
    createdAt: row.created_at,
  };
}
