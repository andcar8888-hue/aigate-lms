import { useAuth } from '../hooks/useAuth';
import { useCourses } from '../hooks/useCourses';
import { useAnnouncements } from '../hooks/useAnnouncements';
import CourseCard from '../components/CourseCard';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const { data: courses, isLoading: coursesLoading, isError: coursesError } = useCourses();
  const { data: announcements } = useAnnouncements();

  return (
    <div className="px-4 py-10 sm:px-6 lg:px-10 xl:px-16">
      <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.name}</h1>
      <p className="mt-1 text-slate-600">All courses are available to you — jump back in.</p>

      {announcements && announcements.length > 0 && (
        <div className="mt-6 flex flex-col gap-3">
          {announcements.map((a) => (
            <div key={a.id} className="rounded-lg border border-brand-100 bg-brand-50 p-4">
              <p className="text-sm font-semibold text-brand-900">{a.title}</p>
              <p className="mt-1 text-sm text-brand-800">{a.body}</p>
            </div>
          ))}
        </div>
      )}

      <h2 className="mt-10 text-lg font-semibold text-slate-900">Your Courses</h2>
      <div className="mt-4">
        {coursesLoading && <p className="text-slate-500">Loading courses…</p>}
        {coursesError && (
          <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
            Courses are being set up — check back soon.
          </p>
        )}
        {!coursesLoading && !coursesError && courses?.length === 0 && (
          <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
            No courses published yet — check back soon.
          </p>
        )}
        {!coursesLoading && !coursesError && courses && courses.length > 0 && (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {courses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
