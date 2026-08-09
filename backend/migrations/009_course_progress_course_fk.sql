-- course_id previously referenced a WordPress post ID (no FK possible). Now
-- that courses live in our own DB, point it at a real UUID FK. No production
-- data exists yet, so this drops and recreates rather than attempting an
-- INTEGER -> UUID cast.
DROP TABLE course_progress;

CREATE TABLE course_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  position_seconds INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, course_id)
);
