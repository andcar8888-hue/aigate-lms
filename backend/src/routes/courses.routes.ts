import { Router } from 'express';
import {
  create,
  get,
  listAdmin,
  listPublic,
  remove,
  update,
} from '../controllers/courses.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const coursesRouter = Router();

coursesRouter.get('/', listPublic);
coursesRouter.get('/admin', requireAuth, requireRole('admin'), listAdmin);
coursesRouter.get('/:id', get);
coursesRouter.post('/', requireAuth, requireRole('admin'), create);
coursesRouter.patch('/:id', requireAuth, requireRole('admin'), update);
coursesRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
