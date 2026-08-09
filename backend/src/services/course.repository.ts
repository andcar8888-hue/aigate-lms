import { pool } from '../db/pool.js';
import { uniqueSlug } from '../utils/slugify.js';

export interface CourseCategory {
  id: string;
  name: string;
  slug: string;
}

export interface Course {
  id: string;
  title: string;
  slug: string;
  status: 'draft' | 'publish';
  excerpt: string;
  content: string;
  thumbnail: string | null;
  video_id: string | null;
  categories: CourseCategory[];
  created_at: string;
  updated_at: string;
}

const COURSE_COLUMNS =
  'id, title, slug, status, excerpt, content, thumbnail, video_id, created_at, updated_at';

function makeExcerpt(content: string): string {
  return content
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, 200);
}

async function attachCategories(rows: Omit<Course, 'categories'>[]): Promise<Course[]> {
  if (rows.length === 0) return [];
  const { rows: links } = await pool.query<{
    course_id: string;
    id: string;
    name: string;
    slug: string;
  }>(
    `SELECT cc.course_id, cat.id, cat.name, cat.slug
     FROM course_categories cc
     JOIN categories cat ON cat.id = cc.category_id
     WHERE cc.course_id = ANY($1)`,
    [rows.map((r) => r.id)],
  );
  const byCourse = new Map<string, CourseCategory[]>();
  for (const link of links) {
    const list = byCourse.get(link.course_id) ?? [];
    list.push({ id: link.id, name: link.name, slug: link.slug });
    byCourse.set(link.course_id, list);
  }
  return rows.map((row) => ({ ...row, categories: byCourse.get(row.id) ?? [] }));
}

async function setCourseCategories(courseId: string, categoryIds: string[]): Promise<void> {
  await pool.query('DELETE FROM course_categories WHERE course_id = $1', [courseId]);
  if (categoryIds.length === 0) return;
  const values = categoryIds.map((_, i) => `($1, $${i + 2})`).join(', ');
  await pool.query(`INSERT INTO course_categories (course_id, category_id) VALUES ${values}`, [
    courseId,
    ...categoryIds,
  ]);
}

export async function listCourses(): Promise<Course[]> {
  const { rows } = await pool.query<Omit<Course, 'categories'>>(
    `SELECT ${COURSE_COLUMNS} FROM courses ORDER BY created_at DESC`,
  );
  return attachCategories(rows);
}

export async function getCourse(id: string): Promise<Course | null> {
  const { rows } = await pool.query<Omit<Course, 'categories'>>(
    `SELECT ${COURSE_COLUMNS} FROM courses WHERE id = $1`,
    [id],
  );
  if (!rows[0]) return null;
  const [course] = await attachCategories(rows);
  return course;
}

export async function createCourse(input: {
  title: string;
  content?: string;
  status?: 'draft' | 'publish';
  categoryIds?: string[];
  videoId?: string;
}): Promise<Course> {
  const slug = await uniqueSlug('courses', input.title);
  const content = input.content ?? '';
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO courses (title, slug, status, excerpt, content, video_id)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [
      input.title,
      slug,
      input.status ?? 'draft',
      makeExcerpt(content),
      content,
      input.videoId ?? null,
    ],
  );
  const courseId = rows[0].id;
  if (input.categoryIds?.length) {
    await setCourseCategories(courseId, input.categoryIds);
  }
  return (await getCourse(courseId))!;
}

export async function updateCourse(
  id: string,
  input: Partial<{
    title: string;
    content: string;
    status: 'draft' | 'publish';
    categoryIds: string[];
    videoId: string;
  }>,
): Promise<Course | null> {
  const current = await getCourse(id);
  if (!current) return null;

  const slug =
    input.title && input.title !== current.title
      ? await uniqueSlug('courses', input.title, id)
      : current.slug;
  const excerpt = input.content !== undefined ? makeExcerpt(input.content) : undefined;

  await pool.query(
    `UPDATE courses SET
       title = COALESCE($2, title),
       slug = $3,
       status = COALESCE($4, status),
       content = COALESCE($5, content),
       excerpt = COALESCE($6, excerpt),
       video_id = COALESCE($7, video_id),
       updated_at = now()
     WHERE id = $1`,
    [id, input.title, slug, input.status, input.content, excerpt, input.videoId],
  );

  if (input.categoryIds) {
    await setCourseCategories(id, input.categoryIds);
  }

  return getCourse(id);
}

export async function deleteCourse(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM courses WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
