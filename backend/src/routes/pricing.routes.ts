import { Router } from 'express';
import {
  create,
  listAdmin,
  listPublic,
  remove,
  update,
} from '../controllers/pricing.controller.js';
import { requireAuth, requireRole } from '../middleware/auth.middleware.js';

export const pricingRouter = Router();

pricingRouter.get('/', listPublic);
pricingRouter.get('/admin', requireAuth, requireRole('admin'), listAdmin);
pricingRouter.post('/', requireAuth, requireRole('admin'), create);
pricingRouter.patch('/:id', requireAuth, requireRole('admin'), update);
pricingRouter.delete('/:id', requireAuth, requireRole('admin'), remove);
