import type { Request, Response } from 'express';
import { z } from 'zod';
import * as bridge from '../services/wp/courseBridgeClient.js';
import { signVideoSessionToken } from '../services/videoSession.service.js';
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

// Strips the YouTube video ID from any response that isn't the dedicated,
// token-gated video-session endpoint below — the whole point of that gate is
// defeated if the ID rides along on the ordinary course list/detail payload.
function toPublicCourse(course: bridge.WpCourse) {
  const { videoId: _videoId, ...publicCourse } = course;
  return publicCourse;
}

// Public — the Home page course grid must be visible to logged-out visitors
// (that's the whole reason "Enroll Now" needs to detect logged-out state,
// per CLAUDE.md section 3). Only published courses are shown here.
export async function listPublic(_req: Request, res: Response) {
  const courses = (await getAllCourses()).filter((c) => c.status === 'publish').map(toPublicCourse);
  res.json({ courses });
}

// Admin — every status (draft, pending, private, publish), for the course
// management UI in Phase 5. Includes videoId since admins set it there.
export async function listAdmin(_req: Request, res: Response) {
  res.json({ courses: await getAllCourses() });
}

export async function get(req: Request, res: Response) {
  const course = await bridge.getCourse(Number(req.params.id));
  res.json({ course: toPublicCourse(course) });
}

// Requires login — "ALL courses accessible to any student role user, per
// requirement" (CLAUDE.md section 3), so no enrollment check beyond being
// authenticated. Issues a short-lived token tied to this user + course and
// hands back the YouTube ID only now, not in any list/detail response above.
export async function getVideoSession(req: Request, res: Response) {
  const courseId = Number(req.params.id);
  const course = await bridge.getCourse(courseId);

  if (!course.videoId) {
    res.status(404).json({ error: 'This course has no video yet' });
    return;
  }

  const token = signVideoSessionToken({ sub: req.user!.id, courseId });
  res.json({ youtubeId: course.videoId, token, expiresIn: 600 });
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
