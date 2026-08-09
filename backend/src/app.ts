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
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigin,
      credentials: true,
    }),
  );
  app.use(express.json());
  app.use(cookieParser());

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/pricing-packages', pricingRouter);
  app.use('/api/announcements', announcementsRouter);
  app.use('/api/prompt-collection', promptCollectionRouter);
  app.use('/api/courses', coursesRouter);
  app.use('/api/categories', categoriesRouter);

  app.use(errorHandler);

  return app;
}
