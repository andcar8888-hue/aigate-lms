import { Router } from 'express';
import {
  create,
  listAdmin,
  listPublic,
  remove,
  update,
} from '../controllers/promptCollection.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const promptCollectionRouter = Router();

promptCollectionRouter.get('/', requireAuth, listPublic);
promptCollectionRouter.get('/admin', requireAuth, requireRole('admin'), listAdmin);
promptCollectionRouter.post('/', requireAuth, requireRole('admin'), create);
promptCollectionRouter.patch('/:id', requireAuth, requireRole('admin'), update);
promptCollectionRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
