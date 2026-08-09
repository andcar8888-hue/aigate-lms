import type { Request, Response } from 'express';
import { z } from 'zod';
import * as courseRepo from '../services/course.repository.js';

const courseSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
  status: z.enum(['draft', 'publish']).optional(),
  categoryIds: z.array(z.string()).optional(),
  featuredImage: z.string().nullable().optional(),
  certificateImage: z.string().nullable().optional(),
});

const updateCourseSchema = courseSchema.partial();

// Public — the Home page course grid must be visible to logged-out visitors
// (that's the whole reason "Enroll Now" needs to detect logged-out state,
// per CLAUDE.md section 3). Only published courses are shown here.
export async function listPublic(_req: Request, res: Response) {
  const courses = (await courseRepo.listCourses()).filter((c) => c.status === 'publish');
  res.json({ courses });
}

// Admin — every status (draft, publish), for the course management UI.
export async function listAdmin(_req: Request, res: Response) {
  res.json({ courses: await courseRepo.listCourses() });
}

export async function get(req: Request, res: Response) {
  const course = await courseRepo.getCourse(req.params.id as string);
  if (!course) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  res.json({ course });
}

export async function create(req: Request, res: Response) {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const course = await courseRepo.createCourse(parsed.data);
  res.status(201).json({ course });
}

export async function update(req: Request, res: Response) {
  const parsed = updateCourseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const course = await courseRepo.updateCourse(req.params.id as string, parsed.data);
  if (!course) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  res.json({ course });
}

export async function remove(req: Request, res: Response) {
  const deleted = await courseRepo.deleteCourse(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  res.status(204).send();
}
