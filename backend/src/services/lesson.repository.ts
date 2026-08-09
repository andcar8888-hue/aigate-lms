import { pool } from '../db/pool.js';

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  featured_image: string;
  video_id: string;
  attachment_type: 'none' | 'pdf' | 'link';
  attachment_pdf_path: string | null;
  attachment_link_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

const LESSON_COLUMNS =
  'id, course_id, title, featured_image, video_id, attachment_type, attachment_pdf_path, attachment_link_url, sort_order, created_at, updated_at';

export async function listLessonsByCourse(courseId: string): Promise<Lesson[]> {
  const { rows } = await pool.query<Lesson>(
    `SELECT ${LESSON_COLUMNS} FROM lessons WHERE course_id = $1 ORDER BY sort_order, created_at`,
    [courseId],
  );
  return rows;
}

export async function getLesson(id: string): Promise<Lesson | null> {
  const { rows } = await pool.query<Lesson>(`SELECT ${LESSON_COLUMNS} FROM lessons WHERE id = $1`, [
    id,
  ]);
  return rows[0] ?? null;
}

export interface LessonInput {
  title: string;
  featuredImage: string;
  videoId: string;
  attachmentType: 'none' | 'pdf' | 'link';
  attachmentPdfPath: string | null;
  attachmentLinkUrl: string | null;
}

export async function createLesson(courseId: string, input: LessonInput): Promise<Lesson> {
  const { rows } = await pool.query<{ next_order: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM lessons WHERE course_id = $1',
    [courseId],
  );
  const sortOrder = rows[0].next_order;

  const { rows: inserted } = await pool.query<Lesson>(
    `INSERT INTO lessons
       (course_id, title, featured_image, video_id, attachment_type, attachment_pdf_path, attachment_link_url, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING ${LESSON_COLUMNS}`,
    [
      courseId,
      input.title,
      input.featuredImage,
      input.videoId,
      input.attachmentType,
      input.attachmentPdfPath,
      input.attachmentLinkUrl,
      sortOrder,
    ],
  );
  return inserted[0];
}

export async function updateLesson(
  id: string,
  input: Partial<LessonInput>,
): Promise<Lesson | null> {
  const current = await getLesson(id);
  if (!current) return null;

  // Attachment fields are always updated as a triple (see the zod schema in
  // lessons.controller.ts) — if attachmentType isn't in this update, keep the
  // existing attachment untouched rather than trying to COALESCE three
  // interdependent columns against each other.
  const attachmentType = input.attachmentType ?? current.attachment_type;
  const attachmentPdfPath =
    input.attachmentType === undefined ? current.attachment_pdf_path : (input.attachmentPdfPath ?? null);
  const attachmentLinkUrl =
    input.attachmentType === undefined ? current.attachment_link_url : (input.attachmentLinkUrl ?? null);

  const { rows } = await pool.query<Lesson>(
    `UPDATE lessons SET
       title = COALESCE($2, title),
       featured_image = COALESCE($3, featured_image),
       video_id = COALESCE($4, video_id),
       attachment_type = $5,
       attachment_pdf_path = $6,
       attachment_link_url = $7,
       updated_at = now()
     WHERE id = $1
     RETURNING ${LESSON_COLUMNS}`,
    [
      id,
      input.title,
      input.featuredImage,
      input.videoId,
      attachmentType,
      attachmentPdfPath,
      attachmentLinkUrl,
    ],
  );
  return rows[0] ?? null;
}

export async function deleteLesson(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM lessons WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}

// Verifies lessonIds is exactly the set of lessons belonging to courseId
// before touching anything, so a caller can't reorder lessons into/out of a
// course they don't belong to by passing a crafted ID list.
export async function reorderLessons(courseId: string, lessonIds: string[]): Promise<boolean> {
  const { rows } = await pool.query<{ id: string }>(
    'SELECT id FROM lessons WHERE course_id = $1',
    [courseId],
  );
  const actualIds = new Set(rows.map((r) => r.id));
  if (lessonIds.length !== actualIds.size || !lessonIds.every((id) => actualIds.has(id))) {
    return false;
  }

  await Promise.all(
    lessonIds.map((id, index) =>
      pool.query('UPDATE lessons SET sort_order = $2, updated_at = now() WHERE id = $1', [
        id,
        index,
      ]),
    ),
  );
  return true;
}
