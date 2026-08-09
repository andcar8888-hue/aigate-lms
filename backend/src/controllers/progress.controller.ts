import type { Request, Response } from 'express';
import { z } from 'zod';
import { verifyVideoSessionToken } from '../services/videoSession.service.js';
import { getProgress, upsertProgress } from '../services/progress.repository.js';

const updateProgressSchema = z.object({
  positionSeconds: z.number().int().nonnegative(),
  completed: z.boolean().default(false),
  videoSessionToken: z.string().min(1),
});

export async function get(req: Request, res: Response) {
  const courseId = req.params.id as string;
  const progress = await getProgress(req.user!.id, courseId);
  res.json({ progress });
}

export async function update(req: Request, res: Response) {
  const courseId = req.params.id as string;
  const parsed = updateProgressSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() });
    return;
  }

  // The video-session token proves this write came from an actual granted player
  // session for this exact user + course, not an arbitrary authenticated request.
  try {
    const session = verifyVideoSessionToken(parsed.data.videoSessionToken);
    if (session.sub !== req.user!.id || session.courseId !== courseId) {
      res.status(403).json({ error: 'Video session does not match this user/course' });
      return;
    }
  } catch {
    res.status(401).json({ error: 'Invalid or expired video session' });
    return;
  }

  const progress = await upsertProgress({
    userId: req.user!.id,
    courseId,
    positionSeconds: parsed.data.positionSeconds,
    completed: parsed.data.completed,
  });
  res.json({ progress });
}
