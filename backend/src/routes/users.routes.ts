import { Router } from 'express';
import { create, list, remove, update, updateMe } from '../controllers/users.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const usersRouter = Router();

// Self-service — any authenticated user, registered before the admin-only
// middleware below so it never requires the admin role.
usersRouter.patch('/me', requireAuth, updateMe);

usersRouter.use(requireAuth, requireRole('admin'));
usersRouter.get('/', list);
usersRouter.post('/', create);
usersRouter.patch('/:id', update);
usersRouter.delete('/:id', remove);
