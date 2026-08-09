import axios from 'axios';
import { env } from '../../config/env.js';

export const wpClient = axios.create({
  baseURL: env.wpApiBaseUrl,
  auth:
    env.wpAppUser && env.wpAppPassword
      ? { username: env.wpAppUser, password: env.wpAppPassword }
      : undefined,
  timeout: 10_000,
});
