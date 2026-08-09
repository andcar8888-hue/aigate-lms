import { pool } from '../db/pool.js';

export function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

// Appends -2, -3, ... until the slug is free in `table`, excluding the row
// itself on update. `table` is always a hardcoded caller-supplied constant,
// never user input, so interpolating it into the query is safe.
export async function uniqueSlug(
  table: 'courses' | 'categories',
  base: string,
  excludeId?: string,
): Promise<string> {
  const root = slugify(base);
  let slug = root;
  let n = 2;
  for (;;) {
    const { rows } = await pool.query(
      excludeId
        ? `SELECT id FROM ${table} WHERE slug = $1 AND id != $2`
        : `SELECT id FROM ${table} WHERE slug = $1`,
      excludeId ? [slug, excludeId] : [slug],
    );
    if (rows.length === 0) return slug;
    slug = `${root}-${n++}`;
  }
}
