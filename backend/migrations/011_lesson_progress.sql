-- Completion is now tracked per lesson, not per course — a course_progress
-- row couldn't express "3 of 5 lessons done" anyway. No production data
-- exists yet (see PROGRESS.md), so this drops the old table rather than
-- attempting a lossy course_id -> lesson_id migration.
DROP TABLE course_progress;

CREATE TABLE lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  position_seconds INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);
