import { pool } from '../db/pool.js';
import type { User, UserRole } from '../types/user.js';

export async function findUserByEmail(email: string): Promise<User | null> {
  const { rows } = await pool.query<User>('SELECT * FROM users WHERE email = $1', [
    email.toLowerCase(),
  ]);
  return rows[0] ?? null;
}

export async function findUserById(id: string): Promise<User | null> {
  const { rows } = await pool.query<User>('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] ?? null;
}

export async function listUsers(): Promise<User[]> {
  const { rows } = await pool.query<User>('SELECT * FROM users ORDER BY created_at DESC');
  return rows;
}

export async function createUser(input: {
  email: string;
  passwordHash: string;
  role: UserRole;
  name: string;
}): Promise<User> {
  const { rows } = await pool.query<User>(
    `INSERT INTO users (email, password_hash, role, name)
     VALUES ($1, $2, $3, $4)
     RETURNING *`,
    [input.email.toLowerCase(), input.passwordHash, input.role, input.name],
  );
  return rows[0];
}

export async function updateUser(
  id: string,
  input: Partial<{ email: string; passwordHash: string; role: UserRole; name: string }>,
): Promise<User | null> {
  const { rows } = await pool.query<User>(
    `UPDATE users SET
       email = COALESCE($2, email),
       password_hash = COALESCE($3, password_hash),
       role = COALESCE($4, role),
       name = COALESCE($5, name),
       updated_at = now()
     WHERE id = $1
     RETURNING *`,
    [id, input.email?.toLowerCase(), input.passwordHash, input.role, input.name],
  );
  return rows[0] ?? null;
}

export async function deleteUser(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM users WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}

export async function setSession(id: string, sessionId: string | null): Promise<void> {
  await pool.query('UPDATE users SET current_session_id = $2, updated_at = now() WHERE id = $1', [
    id,
    sessionId,
  ]);
}

export async function recordFailedLogin(email: string): Promise<void> {
  await pool.query(
    `UPDATE users SET
       failed_login_attempts = failed_login_attempts + 1,
       locked_until = CASE
         WHEN failed_login_attempts + 1 >= 5 THEN now() + interval '15 minutes'
         ELSE locked_until
       END
     WHERE email = $1`,
    [email.toLowerCase()],
  );
}

export async function resetFailedLogins(id: string): Promise<void> {
  await pool.query(
    'UPDATE users SET failed_login_attempts = 0, locked_until = NULL WHERE id = $1',
    [id],
  );
}
