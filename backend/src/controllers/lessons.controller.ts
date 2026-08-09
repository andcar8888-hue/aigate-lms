import type { Request, Response } from 'express';
import { z } from 'zod';
import * as lessonRepo from '../services/lesson.repository.js';
import * as lessonProgressRepo from '../services/lessonProgress.repository.js';
import { signVideoSessionToken, verifyVideoSessionToken } from '../services/videoSession.service.js';

const lessonSchema = z
  .object({
    title: z.string().min(1),
    featuredImage: z.string().min(1),
    videoId: z.string().min(1),
    attachmentType: z.enum(['none', 'pdf', 'link']).default('none'),
    attachmentPdfPath: z.string().min(1).optional(),
    attachmentLinkUrl: z.string().url().optional(),
  })
  .refine(
    (data) => {
      if (data.attachmentType === 'pdf') return Boolean(data.attachmentPdfPath);
      if (data.attachmentType === 'link') return Boolean(data.attachmentLinkUrl);
      return true;
    },
    { message: 'attachmentPdfPath or attachmentLinkUrl is required for this attachment type' },
  );

const updateLessonSchema = z
  .object({
    title: z.string().min(1).optional(),
    featuredImage: z.string().min(1).optional(),
    videoId: z.string().min(1).optional(),
    attachmentType: z.enum(['none', 'pdf', 'link']).optional(),
    attachmentPdfPath: z.string().min(1).optional(),
    attachmentLinkUrl: z.string().url().optional(),
  })
  .refine(
    (data) => {
      if (data.attachmentType === 'pdf') return Boolean(data.attachmentPdfPath);
      if (data.attachmentType === 'link') return Boolean(data.attachmentLinkUrl);
      return true;
    },
    { message: 'attachmentPdfPath or attachmentLinkUrl is required for this attachment type' },
  );

function toLessonInput(data: z.infer<typeof lessonSchema>): lessonRepo.LessonInput {
  return {
    title: data.title,
    featuredImage: data.featuredImage,
    videoId: data.videoId,
    attachmentType: data.attachmentType,
    attachmentPdfPath: data.attachmentType === 'pdf' ? (data.attachmentPdfPath ?? null) : null,
    attachmentLinkUrl: data.attachmentType === 'link' ? (data.attachmentLinkUrl ?? null) : null,
  };
}

// video_id is stripped for non-admins — same reasoning as courses previously
// had: it's only ever handed over by the token-gated /video-session endpoint.
// completed reflects the requesting user's own progress, computed in one
// batch query rather than per-lesson.
export async function list(req: Request, res: Response) {
  const courseId = req.params.courseId as string;
  const lessons = await lessonRepo.listLessonsByCourse(courseId);
  const isAdmin = req.user!.role === 'admin';
  const completedIds = await lessonProgressRepo.listCompletedLessonIds(
    req.user!.id,
    lessons.map((l) => l.id),
  );

  res.json({
    lessons: lessons.map((lesson) => {
      const { video_id: videoId, ...rest } = lesson;
      return {
        ...rest,
        ...(isAdmin ? { video_id: videoId } : {}),
        completed: completedIds.has(lesson.id),
      };
    }),
  });
}

export async function create(req: Request, res: Response) {
  const parsed = lessonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const lesson = await lessonRepo.createLesson(req.params.courseId as string, toLessonInput(parsed.data));
  res.status(201).json({ lesson });
}

export async function update(req: Request, res: Response) {
  const parsed = updateLessonSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const { attachmentType, attachmentPdfPath, attachmentLinkUrl, ...rest } = parsed.data;
  const lesson = await lessonRepo.updateLesson(req.params.id as string, {
    ...rest,
    attachmentType,
    attachmentPdfPath: attachmentType === 'pdf' ? (attachmentPdfPath ?? null) : null,
    attachmentLinkUrl: attachmentType === 'link' ? (attachmentLinkUrl ?? null) : null,
  });
  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  res.json({ lesson });
}

export async function remove(req: Request, res: Response) {
  const deleted = await lessonRepo.deleteLesson(req.params.id as string);
  if (!deleted) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }
  res.status(204).send();
}

const reorderSchema = z.object({ lessonIds: z.array(z.string()).min(1) });

export async function reorder(req: Request, res: Response) {
  const parsed = reorderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }
  const ok = await lessonRepo.reorderLessons(req.params.courseId as string, parsed.data.lessonIds);
  if (!ok) {
    res.status(400).json({ error: 'lessonIds must exactly match this course’s lessons' });
    return;
  }
  res.json({ lessons: await lessonRepo.listLessonsByCourse(req.params.courseId as string) });
}

// Requires login only — "ALL courses accessible to any student role user"
// (CLAUDE.md section 3), so no per-lesson enrollment check. Issues a
// short-lived token tied to this user + lesson and hands back the YouTube ID
// only now, alongside the lesson metadata the player page needs in one call.
export async function getVideoSession(req: Request, res: Response) {
  const lessonId = req.params.id as string;
  const lesson = await lessonRepo.getLesson(lessonId);

  if (!lesson) {
    res.status(404).json({ error: 'Lesson not found' });
    return;
  }

  const token = signVideoSessionToken({ sub: req.user!.id, lessonId });
  res.json({
    youtubeId: lesson.video_id,
    token,
    expiresIn: 600,
    title: lesson.title,
    courseId: lesson.course_id,
    attachmentType: lesson.attachment_type,
    attachmentPdfPath: lesson.attachment_pdf_path,
    attachmentLinkUrl: lesson.attachment_link_url,
  });
}

export async function getProgress(req: Request, res: Response) {
  const progress = await lessonProgressRepo.getProgress(req.user!.id, req.params.id as string);
  res.json({ progress });
}

const updateProgressSchema = z.object({
  positionSeconds: z.number().int().nonnegative(),
  completed: z.boolean().default(false),
  videoSessionToken: z.string().min(1),
});

export async function updateProgress(req: Request, res: Response) {
  const lessonId = req.params.id as string;
  const parsed = updateProgressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  // The video-session token proves this write came from an actual granted
  // player session for this exact user + lesson, not an arbitrary
  // authenticated request.
  try {
    const session = verifyVideoSessionToken(parsed.data.videoSessionToken);
    if (session.sub !== req.user!.id || session.lessonId !== lessonId) {
      res.status(403).json({ error: 'Video session does not match this user/lesson' });
      return;
    }
  } catch {
    res.status(401).json({ error: 'Invalid or expired video session' });
    return;
  }

  const progress = await lessonProgressRepo.upsertProgress({
    userId: req.user!.id,
    lessonId,
    positionSeconds: parsed.data.positionSeconds,
    completed: parsed.data.completed,
  });
  res.json({ progress });
}
