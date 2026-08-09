import { pool } from '../db/pool.js';
import { uniqueSlug } from '../utils/slugify.js';

export interface Category {
  id: string;
  name: string;
  slug: string;
  count: number;
}

export async function listCategories(): Promise<Category[]> {
  const { rows } = await pool.query<Category>(
    `SELECT c.id, c.name, c.slug, COUNT(cc.course_id)::int AS count
     FROM categories c
     LEFT JOIN course_categories cc ON cc.category_id = c.id
     GROUP BY c.id
     ORDER BY c.name`,
  );
  return rows;
}

export async function createCategory(name: string): Promise<Category> {
  const slug = await uniqueSlug('categories', name);
  // A brand-new category can't have any courses yet.
  const { rows } = await pool.query(
    'INSERT INTO categories (name, slug) VALUES ($1, $2) RETURNING id, name, slug, 0 AS count',
    [name, slug],
  );
  return rows[0];
}

export async function updateCategory(id: string, name: string): Promise<Category | null> {
  const slug = await uniqueSlug('categories', name, id);
  const { rows } = await pool.query(
    `UPDATE categories SET name = $2, slug = $3, updated_at = now()
     WHERE id = $1
     RETURNING id, name, slug,
       (SELECT COUNT(*)::int FROM course_categories WHERE category_id = $1) AS count`,
    [id, name, slug],
  );
  return rows[0] ?? null;
}

export async function deleteCategory(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM categories WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
