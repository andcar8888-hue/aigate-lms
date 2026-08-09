import { pool } from '../db/pool.js';

export interface CourseProgress {
  id: string;
  user_id: string;
  course_id: number;
  position_seconds: number;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export async function getProgress(
  userId: string,
  courseId: number,
): Promise<CourseProgress | null> {
  const { rows } = await pool.query<CourseProgress>(
    'SELECT * FROM course_progress WHERE user_id = $1 AND course_id = $2',
    [userId, courseId],
  );
  return rows[0] ?? null;
}

export async function upsertProgress(input: {
  userId: string;
  courseId: number;
  positionSeconds: number;
  completed: boolean;
}): Promise<CourseProgress> {
  const { rows } = await pool.query<CourseProgress>(
    `INSERT INTO course_progress (user_id, course_id, position_seconds, completed_at)
     VALUES ($1, $2, $3, CASE WHEN $4 THEN now() ELSE NULL END)
     ON CONFLICT (user_id, course_id) DO UPDATE SET
       position_seconds = EXCLUDED.position_seconds,
       completed_at = COALESCE(course_progress.completed_at, EXCLUDED.completed_at),
       updated_at = now()
     RETURNING *`,
    [input.userId, input.courseId, input.positionSeconds, input.completed],
  );
  return rows[0];
}
