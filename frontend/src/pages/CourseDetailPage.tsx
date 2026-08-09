import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient, toUploadUrl } from '../lib/apiClient';
import { useLessons } from '../hooks/useLessons';
import { buildWhatsAppCertificateRequestUrl } from '../lib/whatsapp';
import type { Course } from '../types/course';

function LockIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="5"
        y="11"
        width="14"
        height="9"
        rx="1.5"
        stroke="currentColor"
        strokeWidth="1.75"
      />
      <path
        d="M8 11V7.5a4 4 0 0 1 8 0V11"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const courseId = id as string;

  const courseQuery = useQuery({
    queryKey: ['course', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ course: Course }>(`/courses/${courseId}`);
      return data.course;
    },
    retry: false,
  });

  const lessonsQuery = useLessons(courseId);

  const lessons = lessonsQuery.data ?? [];
  const courseCompleted = lessons.length > 0 && lessons.every((l) => l.completed);

  return (
    <div className="px-4 py-10 sm:px-6 lg:px-10 xl:px-16">
      <div className="mx-auto max-w-4xl">
        <Link to="/dashboard" className="text-sm text-brand-600 hover:underline">
          &larr; Back to dashboard
        </Link>

        {courseQuery.data && (
          <div className="mt-4">
            {courseQuery.data.featured_image && (
              <img
                src={toUploadUrl(courseQuery.data.featured_image)}
                alt=""
                className="aspect-video w-full rounded-xl object-cover"
              />
            )}
            <h1 className="mt-4 text-2xl font-bold text-slate-900">{courseQuery.data.title}</h1>
            {courseQuery.data.excerpt && (
              <p className="mt-2 text-slate-600">{courseQuery.data.excerpt}</p>
            )}
          </div>
        )}

        <h2 className="mt-8 text-lg font-semibold text-slate-900">Lessons</h2>

        <div className="mt-4 flex flex-col gap-3">
          {lessonsQuery.isLoading && <p className="text-slate-500">Loading lessons…</p>}

          {lessonsQuery.isError && (
            <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
              Couldn't load lessons — please try again.
            </p>
          )}

          {!lessonsQuery.isLoading && !lessonsQuery.isError && lessonsQuery.data?.length === 0 && (
            <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
              No lessons published yet — check back soon.
            </p>
          )}

          {lessonsQuery.data?.map((lesson, index) => (
            <Link
              key={lesson.id}
              to={`/lessons/${lesson.id}/player`}
              className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition-shadow hover:shadow-md"
            >
              <div className="h-16 w-28 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-brand-100 to-brand-50">
                <img
                  src={toUploadUrl(lesson.featured_image)}
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-slate-400">Lesson {index + 1}</p>
                <p className="truncate font-semibold text-slate-900">{lesson.title}</p>
              </div>
              {lesson.completed && (
                <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                  Completed
                </span>
              )}
            </Link>
          ))}
        </div>

        {courseQuery.data?.certificate_image && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold text-slate-900">Certificate</h2>
            <div className="relative mt-4 w-full max-w-sm overflow-hidden rounded-xl border border-slate-200">
              <img
                src={toUploadUrl(courseQuery.data.certificate_image)}
                alt="Course certificate"
                className="aspect-[4/3] w-full object-cover"
              />
              {!courseCompleted && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-slate-900/70 text-white backdrop-blur-sm">
                  <LockIcon className="h-8 w-8" />
                  <p className="px-4 text-center text-xs font-medium">
                    Complete all lessons to unlock
                  </p>
                </div>
              )}
            </div>
            {courseCompleted && (
              <a
                href={buildWhatsAppCertificateRequestUrl(courseQuery.data.title)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex items-center gap-2 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                Request Your Certificate
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
