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
  featured_image: string | null;
  certificate_image: string | null;
  lesson_count: number;
  categories: CourseCategory[];
  created_at: string;
  updated_at: string;
}

const COURSE_COLUMNS =
  'c.id, c.title, c.slug, c.status, c.excerpt, c.content, c.featured_image, c.certificate_image, c.created_at, c.updated_at';

function makeExcerpt(content: string): string {
  return content
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, 200);
}

async function attachCategories(
  rows: Omit<Course, 'categories'>[],
): Promise<Course[]> {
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
    `SELECT ${COURSE_COLUMNS}, COUNT(l.id)::int AS lesson_count
     FROM courses c
     LEFT JOIN lessons l ON l.course_id = c.id
     GROUP BY c.id
     ORDER BY c.created_at DESC`,
  );
  return attachCategories(rows);
}

export async function getCourse(id: string): Promise<Course | null> {
  const { rows } = await pool.query<Omit<Course, 'categories'>>(
    `SELECT ${COURSE_COLUMNS}, COUNT(l.id)::int AS lesson_count
     FROM courses c
     LEFT JOIN lessons l ON l.course_id = c.id
     WHERE c.id = $1
     GROUP BY c.id`,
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
  featuredImage?: string | null;
  certificateImage?: string | null;
}): Promise<Course> {
  const slug = await uniqueSlug('courses', input.title);
  const content = input.content ?? '';
  const { rows } = await pool.query<{ id: string }>(
    `INSERT INTO courses (title, slug, status, excerpt, content, featured_image, certificate_image)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      input.title,
      slug,
      input.status ?? 'draft',
      makeExcerpt(content),
      content,
      input.featuredImage ?? null,
      input.certificateImage ?? null,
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
    featuredImage: string | null;
    certificateImage: string | null;
  }>,
): Promise<Course | null> {
  const current = await getCourse(id);
  if (!current) return null;

  const slug =
    input.title && input.title !== current.title
      ? await uniqueSlug('courses', input.title, id)
      : current.slug;
  const excerpt = input.content !== undefined ? makeExcerpt(input.content) : undefined;
  const featuredImage =
    input.featuredImage !== undefined ? input.featuredImage : current.featured_image;
  const certificateImage =
    input.certificateImage !== undefined ? input.certificateImage : current.certificate_image;

  await pool.query(
    `UPDATE courses SET
       title = COALESCE($2, title),
       slug = $3,
       status = COALESCE($4, status),
       content = COALESCE($5, content),
       excerpt = COALESCE($6, excerpt),
       featured_image = $7,
       certificate_image = $8,
       updated_at = now()
     WHERE id = $1`,
    [
      id,
      input.title,
      slug,
      input.status,
      input.content,
      excerpt,
      featuredImage,
      certificateImage,
    ],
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
