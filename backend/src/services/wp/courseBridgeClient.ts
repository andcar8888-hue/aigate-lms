import { wpClient } from './wpClient.js';

// Talks to the aigate/v1 namespace registered by wp-plugin/aigate-course-bridge —
// Tutor LMS Free doesn't expose course/category writes over REST natively.
const BASE = '/aigate/v1';

export interface WpCourse {
  id: number;
  title: string;
  slug: string;
  status: string;
  excerpt: string;
  content: string;
  thumbnail: string | null;
  categories: WpCategory[];
  // YouTube video ID for the course player (Phase 4) — set by admins via the
  // course form, stored as WP post meta. Not derived from Tutor LMS's own
  // lesson/curriculum structure, which the companion plugin doesn't expose;
  // one course = one video for now (see PROGRESS.md).
  videoId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WpCategory {
  id: number;
  name: string;
  slug: string;
  count?: number;
}

export async function listCourses(): Promise<WpCourse[]> {
  const { data } = await wpClient.get<WpCourse[]>(`${BASE}/courses`);
  return data;
}

export async function getCourse(id: number): Promise<WpCourse> {
  const { data } = await wpClient.get<WpCourse>(`${BASE}/courses/${id}`);
  return data;
}

export async function createCourse(input: {
  title: string;
  content?: string;
  status?: 'draft' | 'publish';
  categoryIds?: number[];
  videoId?: string;
}): Promise<WpCourse> {
  const { data } = await wpClient.post<WpCourse>(`${BASE}/courses`, input);
  return data;
}

export async function updateCourse(
  id: number,
  input: Partial<{
    title: string;
    content: string;
    status: 'draft' | 'publish';
    categoryIds: number[];
    videoId: string;
  }>,
): Promise<WpCourse> {
  const { data } = await wpClient.put<WpCourse>(`${BASE}/courses/${id}`, input);
  return data;
}

export async function deleteCourse(id: number): Promise<void> {
  await wpClient.delete(`${BASE}/courses/${id}`);
}

export async function listCategories(): Promise<WpCategory[]> {
  const { data } = await wpClient.get<WpCategory[]>(`${BASE}/categories`);
  return data;
}

export async function createCategory(name: string): Promise<WpCategory> {
  const { data } = await wpClient.post<WpCategory>(`${BASE}/categories`, { name });
  return data;
}

export async function updateCategory(id: number, name: string): Promise<WpCategory> {
  const { data } = await wpClient.put<WpCategory>(`${BASE}/categories/${id}`, { name });
  return data;
}

export async function deleteCategory(id: number): Promise<void> {
  await wpClient.delete(`${BASE}/categories/${id}`);
}
