import { pool } from '../db/pool.js';

export interface LessonProgress {
  id: string;
  user_id: string;
  lesson_id: string;
  position_seconds: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function getProgress(
  userId: string,
  lessonId: string,
): Promise<LessonProgress | null> {
  const { rows } = await pool.query<LessonProgress>(
    'SELECT * FROM lesson_progress WHERE user_id = $1 AND lesson_id = $2',
    [userId, lessonId],
  );
  return rows[0] ?? null;
}

export async function upsertProgress(input: {
  userId: string;
  lessonId: string;
  positionSeconds: number;
  completed: boolean;
}): Promise<LessonProgress> {
  const { rows } = await pool.query<LessonProgress>(
    `INSERT INTO lesson_progress (user_id, lesson_id, position_seconds, completed_at)
     VALUES ($1, $2, $3, CASE WHEN $4 THEN now() ELSE NULL END)
     ON CONFLICT (user_id, lesson_id) DO UPDATE SET
       position_seconds = EXCLUDED.position_seconds,
       completed_at = COALESCE(lesson_progress.completed_at, EXCLUDED.completed_at),
       updated_at = now()
     RETURNING *`,
    [input.userId, input.lessonId, input.positionSeconds, input.completed],
  );
  return rows[0];
}

// Batch lookup to avoid N+1 queries when listing a course's lessons with a
// per-lesson "completed" flag for the requesting user.
export async function listCompletedLessonIds(
  userId: string,
  lessonIds: string[],
): Promise<Set<string>> {
  if (lessonIds.length === 0) return new Set();
  const { rows } = await pool.query<{ lesson_id: string }>(
    `SELECT lesson_id FROM lesson_progress
     WHERE user_id = $1 AND lesson_id = ANY($2) AND completed_at IS NOT NULL`,
    [userId, lessonIds],
  );
  return new Set(rows.map((r) => r.lesson_id));
}
