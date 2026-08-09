import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  createPackage,
  deletePackage,
  listActivePackages,
  listAllPackages,
  updatePackage,
} from '../services/pricing.repository.js';

const packageSchema = z.object({
  name: z.string().min(1),
  originalPriceCents: z.number().int().positive(),
  discountedPriceCents: z.number().int().positive().nullable().optional(),
  currency: z.string().length(3).default('LKR'),
  badgeText: z.string().nullable().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

const updatePackageSchema = packageSchema.partial();

export async function listPublic(_req: Request, res: Response) {
  res.json({ packages: await listActivePackages() });
}

export async function listAdmin(_req: Request, res: Response) {
  res.json({ packages: await listAllPackages() });
}

export async function create(req: Request, res: Response) {
  const parsed = packageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const pkg = await createPackage({
    name: parsed.data.name,
    originalPriceCents: parsed.data.originalPriceCents,
    discountedPriceCents: parsed.data.discountedPriceCents ?? null,
    currency: parsed.data.currency,
    badgeText: parsed.data.badgeText ?? null,
    isActive: parsed.data.isActive,
    sortOrder: parsed.data.sortOrder,
  });
  res.status(201).json({ package: pkg });
}

export async function update(req: Request, res: Response) {
  const parsed = updatePackageSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const pkg = await updatePackage(req.params.id as string, parsed.data);
  if (!pkg) {
    res.status(404).json({ error: 'Package not found' });
    return;
  }
  res.json({ package: pkg });
}

export async function remove(req: Request, res: Response) {
  const deleted = await deletePackage(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'Package not found' });
    return;
  }
  res.status(204).send();
}
