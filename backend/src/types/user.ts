export type UserRole = 'admin' | 'student';

export interface User {
  id: string;
  email: string;
  password_hash: string;
  role: UserRole;
  name: string;
  current_session_id: string | null;
  failed_login_attempts: number;
  locked_until: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicUser {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  createdAt: string;
}

export function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
    createdAt: user.created_at,
  };
}
