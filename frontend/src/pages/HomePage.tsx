import { useState, type MouseEvent } from 'react';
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
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-80 animate-pulse rounded-xl bg-slate-100" />
      ))}
    </div>
  );
}

export default function HomePage() {
  const { data: courses, isLoading, isError } = useCourses();
  const [spotlight, setSpotlight] = useState<{ x: number; y: number } | null>(null);

  function handleHeroMouseMove(e: MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    setSpotlight({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  }

  return (
    <>
      <section className="bg-white">
        <div className="px-4 py-10 sm:px-6 sm:py-16 lg:px-10 xl:px-16">
          <div
            onMouseMove={handleHeroMouseMove}
            onMouseLeave={() => setSpotlight(null)}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-900 to-brand-800 shadow-2xl"
          >
            <div
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                opacity: spotlight ? 1 : 0,
                background: spotlight
                  ? `radial-gradient(400px circle at ${spotlight.x}px ${spotlight.y}px, rgba(255,255,255,0.14), transparent 70%)`
                  : undefined,
              }}
            />

            <div className="relative z-10 flex flex-col md:flex-row md:items-center">
              <div className="flex-1 p-8 sm:p-12 md:py-20">
                <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-accent-300">
                  AI-powered learning
                </span>
                <h1 className="mt-4 bg-gradient-to-b from-white to-brand-100 bg-clip-text text-4xl font-bold tracking-tight text-transparent sm:text-5xl">
                  Learn the skills that move you forward
                </h1>
                <p className="mt-4 max-w-lg text-lg text-brand-100/80">
                  AiGate Academy offers practical, instructor-led courses designed to get you real
                  results — not just certificates.
                </p>
                <div className="mt-8 flex flex-wrap gap-3">
                  <a
                    href="#courses"
                    className="rounded-md bg-white px-6 py-3 text-sm font-semibold text-brand-800 transition-colors hover:bg-brand-50"
                  >
                    Browse Courses
                  </a>
                  <Link
                    to="/contact"
                    className="rounded-md border border-white/30 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                  >
                    Contact Us
                  </Link>
                </div>
              </div>

              <div className="relative flex flex-1 items-center justify-center p-8 sm:p-12 md:py-20">
                <div className="absolute h-64 w-64 rounded-full bg-accent-400/20 blur-3xl" />
                <img
                  src={logo}
                  alt="AiGate Academy"
                  className="relative h-48 w-48 object-contain drop-shadow-2xl sm:h-56 sm:w-56"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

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
