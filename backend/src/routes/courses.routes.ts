import { Router } from 'express';
import { create, get, list, remove, update } from '../controllers/courses.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const coursesRouter = Router();

coursesRouter.get('/', requireAuth, list);
coursesRouter.get('/:id', requireAuth, get);
coursesRouter.post('/', requireAuth, requireRole('admin'), create);
coursesRouter.patch('/:id', requireAuth, requireRole('admin'), update);
coursesRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
