import type { Request, Response } from 'express';
import { z } from 'zod';
import * as bridge from '../services/wp/courseBridgeClient.js';
import { TtlCache } from '../utils/ttlCache.js';

// Course/category reads hit WordPress over HTTP — cache briefly per CLAUDE.md 4.3
// ("response cached briefly and shown in our UI") rather than on every page load.
const coursesCache = new TtlCache<bridge.WpCourse[]>(60_000);
const CACHE_KEY = 'courses';

const courseSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
  status: z.enum(['draft', 'publish']).optional(),
  categoryIds: z.array(z.number().int()).optional(),
});

const updateCourseSchema = courseSchema.partial();

async function getAllCourses(): Promise<bridge.WpCourse[]> {
  const cached = coursesCache.get(CACHE_KEY);
  if (cached) return cached;
  const courses = await bridge.listCourses();
  coursesCache.set(CACHE_KEY, courses);
  return courses;
}

// Public — the Home page course grid must be visible to logged-out visitors
// (that's the whole reason "Enroll Now" needs to detect logged-out state,
// per CLAUDE.md section 3). Only published courses are shown here.
export async function listPublic(_req: Request, res: Response) {
  const courses = (await getAllCourses()).filter((c) => c.status === 'publish');
  res.json({ courses });
}

// Admin — every status (draft, pending, private, publish), for the course
// management UI in Phase 5.
export async function listAdmin(_req: Request, res: Response) {
  res.json({ courses: await getAllCourses() });
}

export async function get(req: Request, res: Response) {
  const course = await bridge.getCourse(Number(req.params.id));
  res.json({ course });
}

export async function create(req: Request, res: Response) {
  const parsed = courseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const course = await bridge.createCourse(parsed.data);
  coursesCache.invalidate();
  res.status(201).json({ course });
}

export async function update(req: Request, res: Response) {
  const parsed = updateCourseSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const course = await bridge.updateCourse(Number(req.params.id), parsed.data);
  coursesCache.invalidate();
  res.json({ course });
}

export async function remove(req: Request, res: Response) {
  await bridge.deleteCourse(Number(req.params.id));
  coursesCache.invalidate();
  res.status(204).send();
}
