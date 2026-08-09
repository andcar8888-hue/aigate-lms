import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000/api';

// The backend serves uploaded lesson images/PDFs from /uploads, a sibling of
// /api rather than under it — strip the /api suffix to get that origin.
export const UPLOADS_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, '');

export function toUploadUrl(path: string): string {
  return `${UPLOADS_BASE_URL}${path}`;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// Held in memory only (never localStorage) so an XSS payload can't read it off disk —
// the refresh token that can mint a new one lives in an httpOnly cookie instead.
let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

apiClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }
  return config;
});
