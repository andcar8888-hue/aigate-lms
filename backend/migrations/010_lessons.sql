CREATE TYPE lesson_attachment_type AS ENUM ('none', 'pdf', 'link');

-- A course is now a container for ordered lessons; each lesson owns its own
-- video, not the course. featured_image/attachment_pdf_path are paths under
-- /uploads (see backend/src/middleware/upload.ts), not external URLs.
CREATE TABLE lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course_id UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  featured_image TEXT NOT NULL,
  video_id TEXT NOT NULL,
  attachment_type lesson_attachment_type NOT NULL DEFAULT 'none',
  attachment_pdf_path TEXT,
  attachment_link_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT attachment_matches_type CHECK (
    (attachment_type = 'none' AND attachment_pdf_path IS NULL AND attachment_link_url IS NULL) OR
    (attachment_type = 'pdf' AND attachment_pdf_path IS NOT NULL AND attachment_link_url IS NULL) OR
    (attachment_type = 'link' AND attachment_link_url IS NOT NULL AND attachment_pdf_path IS NULL)
  )
);

CREATE INDEX idx_lessons_course_id ON lessons (course_id, sort_order);
