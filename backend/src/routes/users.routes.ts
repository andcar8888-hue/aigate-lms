import { Router } from 'express';
import { create, list, remove, update } from '../controllers/users.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const usersRouter = Router();

usersRouter.use(requireAuth, requireRole('admin'));
usersRouter.get('/', list);
usersRouter.post('/', create);
usersRouter.patch('/:id', update);
usersRouter.delete('/:id', remove);
