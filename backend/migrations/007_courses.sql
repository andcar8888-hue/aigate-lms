CREATE TYPE course_status AS ENUM ('draft', 'publish');

-- Courses live entirely in our own DB — no WordPress/Tutor LMS integration.
-- video_id is the YouTube video ID, set manually by an admin per course.
CREATE TABLE courses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status course_status NOT NULL DEFAULT 'draft',
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  thumbnail TEXT,
  video_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_courses_status ON courses (status);
