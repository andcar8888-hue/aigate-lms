import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  createItem,
  deleteItem,
  listActiveItems,
  listAllItems,
  updateItem,
} from '../services/promptCollection.repository.js';

const itemSchema = z.object({
  title: z.string().min(1),
  content: z.string().min(1),
  category: z.string().nullable().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

const updateItemSchema = itemSchema.partial();

export async function listPublic(_req: Request, res: Response) {
  res.json({ items: await listActiveItems() });
}

export async function listAdmin(_req: Request, res: Response) {
  res.json({ items: await listAllItems() });
}

export async function create(req: Request, res: Response) {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const item = await createItem({
    title: parsed.data.title,
    content: parsed.data.content,
    category: parsed.data.category ?? null,
    sortOrder: parsed.data.sortOrder,
    isActive: parsed.data.isActive,
  });
  res.status(201).json({ item });
}

export async function update(req: Request, res: Response) {
  const parsed = updateItemSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const item = await updateItem(req.params.id as string, parsed.data);
  if (!item) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }
  res.json({ item });
}

export async function remove(req: Request, res: Response) {
  const deleted = await deleteItem(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'Item not found' });
    return;
  }
  res.status(204).send();
}
