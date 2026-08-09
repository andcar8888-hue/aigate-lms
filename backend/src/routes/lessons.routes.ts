import { Router } from 'express';
import {
  getProgress,
  getVideoSession,
  remove,
  update,
  updateProgress,
} from '../controllers/lessons.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const lessonsRouter = Router();

lessonsRouter.patch('/:id', requireAuth, requireRole('admin'), update);
lessonsRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
lessonsRouter.get('/:id/video-session', requireAuth, getVideoSession);
lessonsRouter.get('/:id/progress', requireAuth, getProgress);
lessonsRouter.put('/:id/progress', requireAuth, updateProgress);
