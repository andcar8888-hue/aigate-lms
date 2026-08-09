import type { Request, Response } from 'express';
import { z } from 'zod';
import * as courseRepo from '../services/course.repository.js';
import { signVideoSessionToken } from '../services/videoSession.service.js';

const courseSchema = z.object({
  title: z.string().min(1),
  content: z.string().optional(),
  status: z.enum(['draft', 'publish']).optional(),
  categoryIds: z.array(z.string()).optional(),
  videoId: z.string().optional(),
});

const updateCourseSchema = courseSchema.partial();

// Strips the YouTube video ID from any response that isn't the dedicated,
// token-gated video-session endpoint below — the whole point of that gate is
// defeated if the ID rides along on the ordinary course list/detail payload.
function toPublicCourse(course: courseRepo.Course) {
  const { video_id: _video_id, ...publicCourse } = course;
  return publicCourse;
}

// Public — the Home page course grid must be visible to logged-out visitors
// (that's the whole reason "Enroll Now" needs to detect logged-out state,
// per CLAUDE.md section 3). Only published courses are shown here.
export async function listPublic(_req: Request, res: Response) {
  const courses = (await courseRepo.listCourses())
    .filter((c) => c.status === 'publish')
    .map(toPublicCourse);
  res.json({ courses });
}

// Admin — every status (draft, publish), for the course management UI in
// Phase 5. Includes video_id since admins set it there.
export async function listAdmin(_req: Request, res: Response) {
  res.json({ courses: await courseRepo.listCourses() });
}

export async function get(req: Request, res: Response) {
  const course = await courseRepo.getCourse(req.params.id as string);
  if (!course) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  res.json({ course: toPublicCourse(course) });
}

// Requires login — "ALL courses accessible to any student role user, per
// requirement" (CLAUDE.md section 3), so no enrollment check beyond being
// authenticated. Issues a short-lived token tied to this user + course and
// hands back the YouTube ID only now, not in any list/detail response above.
export async function getVideoSession(req: Request, res: Response) {
  const courseId = req.params.id as string;
  const course = await courseRepo.getCourse(courseId);

  if (!course) {
    res.status(404).json({ error: 'Course not found' });
    return;
  }
  if (!course.video_id) {
    res.status(404).json({ error: 'This course has no video yet' });
    return;
  }

  const token = signVideoSessionToken({ sub: req.user!.id, courseId });
  res.json({ youtubeId: course.video_id, token, expiresIn: 600 });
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
