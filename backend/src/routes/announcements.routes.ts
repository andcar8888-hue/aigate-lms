import { Router } from 'express';
import {
  create,
  listAdmin,
  listPublic,
  remove,
  update,
} from '../controllers/announcements.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const announcementsRouter = Router();

announcementsRouter.get('/', requireAuth, listPublic);
announcementsRouter.get('/admin', requireAuth, requireRole('admin'), listAdmin);
announcementsRouter.post('/', requireAuth, requireRole('admin'), create);
announcementsRouter.patch('/:id', requireAuth, requireRole('admin'), update);
announcementsRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
