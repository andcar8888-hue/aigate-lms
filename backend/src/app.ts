import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.routes.js';
import { usersRouter } from './routes/users.routes.js';
import { pricingRouter } from './routes/pricing.routes.js';
import { announcementsRouter } from './routes/announcements.routes.js';
import { promptCollectionRouter } from './routes/promptCollection.routes.js';
import { coursesRouter } from './routes/courses.routes.js';
import { categoriesRouter } from './routes/categories.routes.js';
import { lessonsRouter } from './routes/lessons.routes.js';
import { uploadsRouter } from './routes/uploads.routes.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimit.js';
import { UPLOADS_ROOT } from './middleware/upload.js';

export function createApp() {
  const app = express();

  // Hostinger fronts the app with a reverse proxy — without this, req.ip
  // (used by rate limiting and reCAPTCHA's remoteip) would return the
  // proxy's IP for every visitor instead of the real client IP, making
  // per-IP rate limiting meaningless. Trusting only the first hop (not
  // arbitrary X-Forwarded-For depth) avoids the header being spoofable.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    }),
  );
  // Explicit cap (matches express.json's own default) — a clear, documented
  // ceiling against oversized request bodies rather than relying on the
  // implicit default.
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);

  // The frontend lives on a different origin and loads these directly via
  // <img>/<a> tags (not fetch/XHR, so CORS headers alone don't cover it) —
  // helmet's default Cross-Origin-Resource-Policy: same-origin would
  // otherwise block the browser from rendering/downloading them.
  app.use(
    '/uploads',
    express.static(UPLOADS_ROOT, {
      maxAge: '1y',
      immutable: true,
      setHeaders: (res) => {
        res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      },
    }),
  );

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/pricing-packages', pricingRouter);
  app.use('/api/announcements', announcementsRouter);
  app.use('/api/prompt-collection', promptCollectionRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/lessons', lessonsRouter);
  app.use('/api/uploads', uploadsRouter);

  app.use(errorHandler);

  return app;
}
