import { Link } from 'react-router-dom';
import { useCourses } from '../hooks/useCourses';
import CourseCard from '../components/CourseCard';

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
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-xl bg-slate-100" />
      ))}
    </div>
  );
}

export default function HomePage() {
  const { data: courses, isLoading, isError } = useCourses();

  return (
    <>
      <section className="bg-gradient-to-b from-brand-50 to-white">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Learn the skills that move you forward
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            AiGate Academy offers practical, instructor-led courses designed to get you real results
            — not just certificates.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <a
              href="#courses"
              className="rounded-md bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Browse Courses
            </a>
            <Link
              to="/contact"
              className="rounded-md border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>

      <section id="courses" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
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
