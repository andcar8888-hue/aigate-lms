-- Purely additive: a nullable featured_image column for the course's own cover
-- image (distinct from each lesson's featured_image). Existing courses/lessons
-- rows are untouched; new column defaults to NULL for all of them.
ALTER TABLE courses ADD COLUMN featured_image TEXT;
