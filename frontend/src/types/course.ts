export interface Course {
  id: string;
  title: string;
  slug: string;
  status: string;
  excerpt: string;
  content: string;
  thumbnail: string | null;
  categories: { id: string; name: string; slug: string }[];
  created_at: string;
  updated_at: string;
}

// The admin course list (GET /api/courses/admin) includes video_id since
// admins set it there; the public list/detail endpoints strip it (see
// backend courses.controller.ts toPublicCourse) so it never appears in a
// response before the token-gated video-session request.
export interface AdminCourse extends Course {
  video_id: string | null;
}
