import type { Category, CategoryType } from '@/types';
import { newId } from '@/utils/id';
import { getDatabase } from '../index';
import { mapCategory, type CategoryRow } from './mappers';

export async function listCategories(type?: CategoryType): Promise<Category[]> {
  const db = await getDatabase();
  const where = type ? 'WHERE type = ?' : '';
  const params = type ? [type] : [];
  const rows = await db.getAllAsync<CategoryRow>(
    `SELECT * FROM category ${where} ORDER BY is_default DESC, name ASC`,
    params,
  );
  return rows.map(mapCategory);
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<CategoryRow>(
    'SELECT * FROM category WHERE id = ?',
    [id],
  );
  return row ? mapCategory(row) : null;
}

export interface CategoryInput {
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export async function createCategory(input: CategoryInput): Promise<string> {
  const db = await getDatabase();
  const id = newId();
  await db.runAsync(
    `INSERT INTO category (id, name, type, icon, color, is_default, created_at)
     VALUES (?, ?, ?, ?, ?, 0, ?)`,
    [id, input.name, input.type, input.icon, input.color, Date.now()],
  );
  return id;
}

export async function deleteCategory(id: string): Promise<void> {
  const db = await getDatabase();
  // Default categories cannot be removed; referencing txns keep their data via
  // ON DELETE SET NULL on the FK.
  await db.runAsync('DELETE FROM category WHERE id = ? AND is_default = 0', [id]);
}

export async function categoryExists(
  name: string,
  type: CategoryType,
): Promise<boolean> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) AS count FROM category WHERE LOWER(name) = LOWER(?) AND type = ?',
    [name.trim(), type],
  );
  return (row?.count ?? 0) > 0;
}
