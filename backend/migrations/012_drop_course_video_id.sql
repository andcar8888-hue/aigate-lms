-- A course's video now lives on its lessons, not the course itself.
ALTER TABLE courses DROP COLUMN video_id;
