import type { Request, Response } from 'express';
import { z } from 'zod';
import * as bridge from '../services/wp/courseBridgeClient.js';
import { TtlCache } from '../utils/ttlCache.js';

const categoriesCache = new TtlCache<bridge.WpCategory[]>(60_000);
const CACHE_KEY = 'categories';

const categorySchema = z.object({ name: z.string().min(1) });

export async function list(_req: Request, res: Response) {
  const cached = categoriesCache.get(CACHE_KEY);
  if (cached) {
    res.json({ categories: cached, cached: true });
    return;
  }
  const categories = await bridge.listCategories();
  categoriesCache.set(CACHE_KEY, categories);
  res.json({ categories, cached: false });
}

export async function create(req: Request, res: Response) {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const category = await bridge.createCategory(parsed.data.name);
  categoriesCache.invalidate();
  res.status(201).json({ category });
}

export async function update(req: Request, res: Response) {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const category = await bridge.updateCategory(Number(req.params.id), parsed.data.name);
  categoriesCache.invalidate();
  res.json({ category });
}

export async function remove(req: Request, res: Response) {
  await bridge.deleteCategory(Number(req.params.id));
  categoriesCache.invalidate();
  res.status(204).send();
}
