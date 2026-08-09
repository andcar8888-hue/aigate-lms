export interface Course {
  id: string;
  title: string;
  slug: string;
  status: string;
  excerpt: string;
  content: string;
  featured_image: string | null;
  certificate_image: string | null;
  lesson_count: number;
  categories: { id: string; name: string; slug: string }[];
  created_at: string;
  updated_at: string;
}
