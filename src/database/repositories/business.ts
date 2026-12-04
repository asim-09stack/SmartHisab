import type { Business, BusinessType } from '@/types';
import { newId } from '@/utils/id';
import { getDatabase } from '../index';

interface BusinessRow {
  id: string;
  name: string;
  business_type: BusinessType;
  phone: string | null;
  address: string | null;
  created_at: number;
  updated_at: number;
}

export interface BusinessInput {
  name: string;
  businessType: BusinessType;
  phone: string | null;
  address: string | null;
}

function mapBusiness(row: BusinessRow): Business {
  return {
    id: row.id,
    name: row.name,
    businessType: row.business_type,
    phone: row.phone,
    address: row.address,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/** There is a single business profile per app install. */
export async function getBusiness(): Promise<Business | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<BusinessRow>(
    'SELECT * FROM business ORDER BY created_at ASC LIMIT 1',
  );
  return row ? mapBusiness(row) : null;
}

export async function saveBusiness(input: BusinessInput): Promise<void> {
  const db = await getDatabase();
  const existing = await getBusiness();
  const now = Date.now();
  if (existing) {
    await db.runAsync(
      `UPDATE business SET name = ?, business_type = ?, phone = ?, address = ?, updated_at = ?
       WHERE id = ?`,
      [input.name, input.businessType, input.phone, input.address, now, existing.id],
    );
  } else {
    await db.runAsync(
      `INSERT INTO business (id, name, business_type, phone, address, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [newId(), input.name, input.businessType, input.phone, input.address, now, now],
    );
  }
}
