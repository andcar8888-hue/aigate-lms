import { pool } from '../db/pool.js';

export interface Announcement {
  id: string;
  title: string;
  body: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export async function listActiveAnnouncements(): Promise<Announcement[]> {
  const { rows } = await pool.query<Announcement>(
    'SELECT * FROM announcements WHERE is_active = true ORDER BY created_at DESC',
  );
  return rows;
}

export async function listAllAnnouncements(): Promise<Announcement[]> {
  const { rows } = await pool.query<Announcement>(
    'SELECT * FROM announcements ORDER BY created_at DESC',
  );
  return rows;
}

export async function createAnnouncement(input: {
  title: string;
  body: string;
  isActive: boolean;
}): Promise<Announcement> {
  const { rows } = await pool.query<Announcement>(
    `INSERT INTO announcements (title, body, is_active) VALUES ($1, $2, $3) RETURNING *`,
    [input.title, input.body, input.isActive],
  );
  return rows[0];
}

export async function updateAnnouncement(
  id: string,
  input: Partial<{ title: string; body: string; isActive: boolean }>,
): Promise<Announcement | null> {
  const { rows } = await pool.query<Announcement>(
    `UPDATE announcements SET
       title = COALESCE($2, title),
       body = COALESCE($3, body),
       is_active = COALESCE($4, is_active),
       updated_at = now()
     WHERE id = $1
     RETURNING *`,
    [id, input.title, input.body, input.isActive],
  );
  return rows[0] ?? null;
}

export async function deleteAnnouncement(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM announcements WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
