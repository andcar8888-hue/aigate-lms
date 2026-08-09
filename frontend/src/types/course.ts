export interface Course {
  id: number;
  title: string;
  slug: string;
  status: string;
  excerpt: string;
  content: string;
  thumbnail: string | null;
  categories: { id: number; name: string; slug: string }[];
  createdAt: string;
  updatedAt: string;
}

// The admin course list (GET /api/courses/admin) includes videoId since admins
// set it there; the public list/detail endpoints strip it (see
// backend courses.controller.ts toPublicCourse) so it never appears in a
// response before the token-gated video-session request.
export interface AdminCourse extends Course {
  videoId: string | null;
}
