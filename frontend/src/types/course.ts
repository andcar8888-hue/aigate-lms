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
