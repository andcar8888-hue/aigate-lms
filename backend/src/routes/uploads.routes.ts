import { Router } from 'express';
import { uploadImageHandler, uploadPdfHandler } from '../controllers/uploads.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';
import { uploadImage, uploadPdf } from '../middleware/upload.js';

export const uploadsRouter = Router();

uploadsRouter.post(
  '/image',
  requireAuth,
  requireRole('admin'),
  uploadImage.single('file'),
  uploadImageHandler,
);
uploadsRouter.post(
  '/pdf',
  requireAuth,
  requireRole('admin'),
  uploadPdf.single('file'),
  uploadPdfHandler,
);
