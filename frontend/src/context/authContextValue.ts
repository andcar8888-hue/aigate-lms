import { createContext } from 'react';

export interface PublicUser {
  id: string;
  email: string;
  role: 'admin' | 'student';
  name: string;
  createdAt: string;
}

export interface AuthContextValue {
  user: PublicUser | null;
  isLoading: boolean;
  login: (email: string, password: string, recaptchaToken: string) => Promise<PublicUser>;
  logout: () => Promise<void>;
  setUser: (user: PublicUser) => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
