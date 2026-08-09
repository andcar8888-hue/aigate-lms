import { Router } from 'express';
import { login, logout, me, refresh } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { loginRateLimiter } from '../middleware/rateLimit.js';

export const authRouter = Router();

authRouter.post('/login', loginRateLimiter, login);
authRouter.post('/refresh', refresh);
authRouter.post('/logout', requireAuth, logout);
authRouter.get('/me', requireAuth, me);
