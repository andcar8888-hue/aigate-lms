import pg from 'pg';
import { env } from '../config/env.js';

// Local dev Postgres (see PROGRESS.md) has no TLS listener and rejects an SSL
// handshake outright, while managed remote hosts (Neon, Supabase, etc.) require
// one. Detect by hostname rather than NODE_ENV so a local script can still point
// DATABASE_URL at a remote database for one-off testing.
const { hostname } = new URL(env.databaseUrl);
const isLocalHost = hostname === 'localhost' || hostname === '127.0.0.1';

export const pool = new pg.Pool({
  connectionString: env.databaseUrl,
  ssl: isLocalHost ? false : { rejectUnauthorized: true },
});
