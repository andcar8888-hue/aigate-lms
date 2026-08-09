import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { UploadValidationError } from './upload.js';

// Express only recognizes an error-handling middleware by its 4-arg signature,
// so _req and _next must stay even though this handler doesn't use them.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof multer.MulterError || err instanceof UploadValidationError) {
    res.status(400).json({ error: err.message });
    return;
  }

  console.error(err);
  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ error: env.nodeEnv === 'production' ? 'Internal server error' : message });
}
