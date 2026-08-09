import { Link } from 'react-router-dom';
import { useCourses } from '../hooks/useCourses';
import CourseCard from '../components/CourseCard';
import logo from '../assets/brand/logo.png';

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
      <section className="relative overflow-hidden bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 px-4 py-20 sm:px-6 sm:py-28 lg:grid-cols-2">
          <div>
            <span className="inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700">
              AI-powered learning
            </span>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
              Learn the skills that move you forward
            </h1>
            <p className="mt-4 max-w-lg text-lg text-slate-600">
              AiGate Academy offers practical, instructor-led courses designed to get you real
              results — not just certificates.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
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

          <div className="relative mx-auto w-full max-w-sm lg:max-w-none">
            <div className="absolute -left-10 -top-10 h-56 w-56 rounded-full bg-brand-200/50 blur-3xl" />
            <div className="absolute -bottom-10 -right-6 h-56 w-56 rounded-full bg-accent-200/60 blur-3xl" />

            <div className="relative rounded-2xl border border-slate-200 bg-white p-10 shadow-xl">
              <img
                src={logo}
                alt="AiGate Academy"
                className="mx-auto h-32 w-32 object-contain"
              />
              <p className="mt-6 text-center text-sm font-medium text-slate-500">
                Practical, project-based courses
              </p>

              <div className="absolute -left-6 top-8 hidden rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:block">
                <p className="text-lg font-bold text-brand-700">100%</p>
                <p className="text-xs text-slate-500">Practical projects</p>
              </div>
              <div className="absolute -right-6 bottom-8 hidden rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-lg sm:block">
                <p className="text-lg font-bold text-accent-600">Certificate</p>
                <p className="text-xs text-slate-500">On completion</p>
              </div>
            </div>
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
