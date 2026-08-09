-- Purely additive: a nullable certificate_image column for the course's
-- optional completion certificate. Existing courses are untouched (defaults
-- to NULL). Separate from featured_image — this one is shown locked to
-- students until they finish every lesson in the course.
ALTER TABLE courses ADD COLUMN certificate_image TEXT;
