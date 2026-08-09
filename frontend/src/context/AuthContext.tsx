import { useEffect, useState, type ReactNode } from 'react';
import { apiClient, setAccessToken } from '../lib/apiClient';
import { AuthContext, type PublicUser } from './authContextValue';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Access tokens live only in memory, so a hard page reload needs the
    // httpOnly refresh cookie to silently restore the session.
    apiClient
      .post('/auth/refresh')
      .then(({ data }) => {
        setAccessToken(data.accessToken);
        setUser(data.user);
      })
      .catch(() => {
        setAccessToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  async function login(email: string, password: string, recaptchaToken: string) {
    const { data } = await apiClient.post('/auth/login', { email, password, recaptchaToken });
    setAccessToken(data.accessToken);
    setUser(data.user);
    return data.user as PublicUser;
  }

  async function logout() {
    await apiClient.post('/auth/logout').catch(() => {});
    setAccessToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}
