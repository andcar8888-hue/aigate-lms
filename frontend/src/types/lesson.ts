export type AttachmentType = 'none' | 'pdf' | 'link';

export interface Lesson {
  id: string;
  course_id: string;
  title: string;
  featured_image: string;
  attachment_type: AttachmentType;
  attachment_pdf_path: string | null;
  attachment_link_url: string | null;
  sort_order: number;
  completed: boolean;
  created_at: string;
  updated_at: string;
}

// The lesson list only includes video_id for admins — see
// backend lessons.controller.ts `list`.
export interface AdminLesson extends Lesson {
  video_id?: string;
}

export interface VideoSession {
  youtubeId: string;
  token: string;
  expiresIn: number;
  title: string;
  courseId: string;
  attachmentType: AttachmentType;
  attachmentPdfPath: string | null;
  attachmentLinkUrl: string | null;
}
