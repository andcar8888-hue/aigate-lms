import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient, toUploadUrl } from '../lib/apiClient';
import { useLessons } from '../hooks/useLessons';
import type { Course } from '../types/course';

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

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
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
    </div>
  );
}
