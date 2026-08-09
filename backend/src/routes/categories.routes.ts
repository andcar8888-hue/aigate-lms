import { Router } from 'express';
import { create, list, remove, update } from '../controllers/categories.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const categoriesRouter = Router();

categoriesRouter.get('/', requireAuth, list);
categoriesRouter.post('/', requireAuth, requireRole('admin'), create);
categoriesRouter.patch('/:id', requireAuth, requireRole('admin'), update);
categoriesRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
