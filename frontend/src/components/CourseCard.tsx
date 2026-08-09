import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { buildWhatsAppEnrollUrl } from '../lib/whatsapp';
import { toUploadUrl } from '../lib/apiClient';
import type { Course } from '../types/course';

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

export default function CourseCard({ course }: { course: Course }) {
  const { user } = useAuth();
  const excerpt = stripHtml(course.excerpt || course.content).slice(0, 140);

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="aspect-video w-full bg-gradient-to-br from-brand-100 to-brand-50">
        {course.featured_image && (
          <img
            src={toUploadUrl(course.featured_image)}
            alt=""
            className="h-full w-full object-cover"
            loading="lazy"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        {course.categories[0] && (
          <span className="w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
            {course.categories[0].name}
          </span>
        )}
        <h3 className="text-lg font-semibold text-slate-900">{course.title}</h3>
        <p className="flex-1 text-sm text-slate-600">{excerpt}</p>
        <p className="text-xs text-slate-400">
          {course.lesson_count} {course.lesson_count === 1 ? 'lesson' : 'lessons'}
        </p>

        {user ? (
          <Link
            to={`/courses/${course.id}`}
            className="mt-2 w-fit rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            Start Learning
          </Link>
        ) : (
          <a
            href={buildWhatsAppEnrollUrl(course.title)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 w-fit rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
          >
            Enroll Now
          </a>
        )}
      </div>
    </article>
  );
}
