import { pool } from '../db/pool.js';

export interface PromptCollectionItem {
  id: string;
  title: string;
  content: string;
  category: string | null;
  sort_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function listActiveItems(): Promise<PromptCollectionItem[]> {
  const { rows } = await pool.query<PromptCollectionItem>(
    'SELECT * FROM prompt_collection_items WHERE is_active = true ORDER BY sort_order, created_at',
  );
  return rows;
}

export async function listAllItems(): Promise<PromptCollectionItem[]> {
  const { rows } = await pool.query<PromptCollectionItem>(
    'SELECT * FROM prompt_collection_items ORDER BY sort_order, created_at',
  );
  return rows;
}

export async function createItem(input: {
  title: string;
  content: string;
  category: string | null;
  sortOrder: number;
  isActive: boolean;
}): Promise<PromptCollectionItem> {
  const { rows } = await pool.query<PromptCollectionItem>(
    `INSERT INTO prompt_collection_items (title, content, category, sort_order, is_active)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [input.title, input.content, input.category, input.sortOrder, input.isActive],
  );
  return rows[0];
}

export async function updateItem(
  id: string,
  input: Partial<{
    title: string;
    content: string;
    category: string | null;
    sortOrder: number;
    isActive: boolean;
  }>,
): Promise<PromptCollectionItem | null> {
  const { rows } = await pool.query<PromptCollectionItem>(
    `UPDATE prompt_collection_items SET
       title = COALESCE($2, title),
       content = COALESCE($3, content),
       category = COALESCE($4, category),
       sort_order = COALESCE($5, sort_order),
       is_active = COALESCE($6, is_active),
       updated_at = now()
     WHERE id = $1
     RETURNING *`,
    [id, input.title, input.content, input.category, input.sortOrder, input.isActive],
  );
  return rows[0] ?? null;
}

export async function deleteItem(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM prompt_collection_items WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
