import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

// Repo root .env, loaded regardless of the process cwd — npm workspace scripts
// (`npm run dev --workspace backend`) run with cwd set to backend/, not the repo root.
const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../../.env') });

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: Number(process.env.PORT ?? 4000),
  corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
  get jwtAccessSecret() {
    return required('JWT_ACCESS_SECRET');
  },
  get jwtRefreshSecret() {
    return required('JWT_REFRESH_SECRET');
  },
  get jwtVideoSecret() {
    return required('JWT_VIDEO_SECRET');
  },
  get databaseUrl() {
    return required('DATABASE_URL');
  },
  wpApiBaseUrl: process.env.WP_API_BASE_URL ?? '',
  wpAppUser: process.env.WP_APP_USER ?? '',
  wpAppPassword: process.env.WP_APP_PASSWORD ?? '',
  recaptchaSecretKey: process.env.RECAPTCHA_SECRET_KEY ?? '',
  whatsappNumber: process.env.WHATSAPP_NUMBER ?? '',
};
