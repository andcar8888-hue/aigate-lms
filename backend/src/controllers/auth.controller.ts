import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import {
  newSessionId,
  refreshCookieOptions,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../services/auth.service.js';
import { verifyRecaptcha } from '../services/recaptcha.service.js';
import {
  findUserByEmail,
  findUserById,
  recordFailedLogin,
  resetFailedLogins,
  setSession,
} from '../services/user.repository.js';
import { toPublicUser } from '../types/user.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  recaptchaToken: z.string().min(1),
  // Honeypot field — real users never fill this in; bots that auto-fill every
  // input will. No length cap here: that would fail schema validation and
  // return a distinguishable "Invalid request" 400 instead of blending in
  // with the generic bad-credentials response below.
  website: z.string().optional().default(''),
});

export async function login(req: Request, res: Response) {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid request' });
    return;
  }
  const { email, password, recaptchaToken, website } = parsed.data;

  if (website) {
    // Honeypot tripped — respond identically to a bad password so bots learn nothing.
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const recaptchaOk = await verifyRecaptcha(recaptchaToken, req.ip);
  if (!recaptchaOk) {
    res.status(400).json({ error: 'reCAPTCHA verification failed' });
    return;
  }

  const user = await findUserByEmail(email);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    res.status(423).json({ error: 'Account temporarily locked — try again later' });
    return;
  }

  const passwordOk = await bcrypt.compare(password, user.password_hash);
  if (!passwordOk) {
    await recordFailedLogin(user.email);
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  await resetFailedLogins(user.id);

  // Rotate the session id — any token tied to the previous session id fails
  // requireAuth's check on its very next request (single-active-session).
  const sessionId = newSessionId();
  await setSession(user.id, sessionId);

  const tokenPayload = { sub: user.id, role: user.role, sessionId };
  const accessToken = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);

  res.cookie('refreshToken', refreshToken, refreshCookieOptions);
  res.json({ accessToken, user: toPublicUser(user) });
}

export async function refresh(req: Request, res: Response) {
  const token = req.cookies?.refreshToken as string | undefined;
  if (!token) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }

  try {
    const payload = verifyRefreshToken(token);
    const user = await findUserById(payload.sub);

    if (!user || user.current_session_id !== payload.sessionId) {
      res.status(401).json({ error: 'Session expired — please log in again' });
      return;
    }

    const accessToken = signAccessToken({
      sub: user.id,
      role: user.role,
      sessionId: payload.sessionId,
    });
    res.json({ accessToken, user: toPublicUser(user) });
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
}

export async function logout(req: Request, res: Response) {
  if (req.user) {
    await setSession(req.user.id, null);
  }
  res.clearCookie('refreshToken', { path: '/api/auth' });
  res.status(204).send();
}

export async function me(req: Request, res: Response) {
  if (!req.user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  const user = await findUserById(req.user.id);
  if (!user) {
    res.status(401).json({ error: 'Not authenticated' });
    return;
  }
  res.json({ user: toPublicUser(user) });
}
