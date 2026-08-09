import { Router } from 'express';
import {
  create,
  get,
  getVideoSession,
  listAdmin,
  listPublic,
  remove,
  update,
} from '../controllers/courses.controller.js';
import {
  get as getProgress,
  update as updateProgress,
} from '../controllers/progress.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const coursesRouter = Router();

coursesRouter.get('/', listPublic);
coursesRouter.get('/admin', requireAuth, requireRole('admin'), listAdmin);
// requireAuth (not just public) — this admin-oriented "full read" doesn't filter
// by status, so it shouldn't hand draft content to anonymous visitors. A real
// public course-landing page (see CLAUDE.md section 3) is a known gap — see
// PROGRESS.md.
coursesRouter.get('/:id', requireAuth, get);
coursesRouter.get('/:id/video-session', requireAuth, getVideoSession);
coursesRouter.get('/:id/progress', requireAuth, getProgress);
coursesRouter.put('/:id/progress', requireAuth, updateProgress);
coursesRouter.post('/', requireAuth, requireRole('admin'), create);
coursesRouter.patch('/:id', requireAuth, requireRole('admin'), update);
coursesRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
