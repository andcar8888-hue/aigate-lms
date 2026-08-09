import type { Request, Response } from 'express';
import { z } from 'zod';
import {
  createAnnouncement,
  deleteAnnouncement,
  listActiveAnnouncements,
  listAllAnnouncements,
  updateAnnouncement,
} from '../services/announcement.repository.js';

const announcementSchema = z.object({
  title: z.string().min(1),
  body: z.string().min(1),
  isActive: z.boolean().default(true),
});

const updateAnnouncementSchema = announcementSchema.partial();

export async function listPublic(_req: Request, res: Response) {
  res.json({ announcements: await listActiveAnnouncements() });
}

export async function listAdmin(_req: Request, res: Response) {
  res.json({ announcements: await listAllAnnouncements() });
}

export async function create(req: Request, res: Response) {
  const parsed = announcementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const announcement = await createAnnouncement(parsed.data);
  res.status(201).json({ announcement });
}

export async function update(req: Request, res: Response) {
  const parsed = updateAnnouncementSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const announcement = await updateAnnouncement(req.params.id as string, parsed.data);
  if (!announcement) {
    res.status(404).json({ error: 'Announcement not found' });
    return;
  }
  res.json({ announcement });
}

export async function remove(req: Request, res: Response) {
  const deleted = await deleteAnnouncement(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'Announcement not found' });
    return;
  }
  res.status(204).send();
}
