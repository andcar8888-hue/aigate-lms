import type { Request, Response } from 'express';
import { z } from 'zod';
import * as categoryRepo from '../services/category.repository.js';

const categorySchema = z.object({ name: z.string().min(1) });

export async function list(_req: Request, res: Response) {
  res.json({ categories: await categoryRepo.listCategories() });
}

export async function create(req: Request, res: Response) {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const category = await categoryRepo.createCategory(parsed.data.name);
  res.status(201).json({ category });
}

export async function update(req: Request, res: Response) {
  const parsed = categorySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const category = await categoryRepo.updateCategory(req.params.id as string, parsed.data.name);
  if (!category) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  res.json({ category });
}

export async function remove(req: Request, res: Response) {
  const deleted = await categoryRepo.deleteCategory(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'Category not found' });
    return;
  }
  res.status(204).send();
}
