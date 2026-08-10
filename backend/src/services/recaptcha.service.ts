import axios from 'axios';
import { env } from '../config/env.js';

const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const MIN_SCORE = 0.5;

export async function verifyRecaptcha(token: string, remoteIp?: string): Promise<boolean> {
  if (!env.recaptchaSecretKey) {
    if (env.nodeEnv === 'production') {
      throw new Error('RECAPTCHA_SECRET_KEY is not configured');
    }
    console.warn('[recaptcha] RECAPTCHA_SECRET_KEY not set — skipping verification (dev only)');
    return true;
  }

  const { data } = await axios.post(RECAPTCHA_VERIFY_URL, null, {
    params: {
      secret: env.recaptchaSecretKey,
      response: token,
      remoteip: remoteIp,
    },
  });

  // TEMPORARY debug log — remove once the real siteverify response is confirmed.
  console.log('[recaptcha] siteverify response:', data);

  return Boolean(data.success) && (data.score === undefined || data.score >= MIN_SCORE);
}
