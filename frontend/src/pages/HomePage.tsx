import { useCourses } from '../hooks/useCourses';
import CourseCard from '../components/CourseCard';
import Hero from '../components/home/Hero';
import Testimonials from '../components/home/Testimonials';

function CourseGridSkeleton() {
  return (
    <div className="flex flex-wrap justify-center gap-8">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-[26rem] w-80 animate-pulse rounded-2xl bg-slate-100" />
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
            <div className="flex flex-wrap justify-center gap-8">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          )}
        </div>
      </section>

      <Testimonials />
    </>
  );
}
