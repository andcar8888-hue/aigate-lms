import { useCourses } from '../hooks/useCourses';
import CourseCard from '../components/CourseCard';
import Hero from '../components/home/Hero';

// Placeholder copy only — replace with real student testimonials before launch.
const TESTIMONIALS = [
  {
    quote:
      'The courses are practical and easy to follow. I went from zero to building real projects in weeks.',
    name: 'Nimali P.',
  },
  {
    quote: 'Great instructors and a supportive community. Highly recommend AiGate Academy.',
    name: 'Kasun R.',
  },
  {
    quote: 'Clear, structured lessons that actually stick. Worth every rupee.',
    name: 'Dilani S.',
  },
];

function CourseGridSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-xl bg-slate-100" />
      ))}
    </div>
  );
}

export default function HomePage() {
  const { data: courses, isLoading, isError } = useCourses();

  return (
    <>
      <Hero />

      <section id="courses" className="px-4 py-16 sm:px-6 lg:px-10 xl:px-16">
        <h2 className="text-2xl font-bold text-slate-900">Our Courses</h2>
        <p className="mt-2 text-slate-600">Explore what you can learn with us.</p>

        <div className="mt-8">
          {isLoading && <CourseGridSkeleton />}

          {isError && (
            <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
              Courses are being set up — check back soon.
            </p>
          )}

          {!isLoading && !isError && courses?.length === 0 && (
            <p className="rounded-lg bg-slate-50 p-6 text-center text-slate-500">
              No courses published yet — check back soon.
            </p>
          )}

          {!isLoading && !isError && courses && courses.length > 0 && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="px-4 py-16 sm:px-6 lg:px-10 xl:px-16">
          <h2 className="text-center text-2xl font-bold text-slate-900">What students say</h2>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <blockquote
                key={t.name}
                className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600"
              >
                <p>&ldquo;{t.quote}&rdquo;</p>
                <footer className="mt-4 font-semibold text-slate-900">{t.name}</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
