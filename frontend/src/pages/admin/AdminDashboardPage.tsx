import { Link } from 'react-router-dom';
import { useAdminUsers } from '../../hooks/admin/useAdminUsers';
import { useAdminCourses } from '../../hooks/admin/useAdminCourses';
import { useAdminAnnouncements } from '../../hooks/admin/useAdminAnnouncements';
import { useAdminPricing } from '../../hooks/admin/useAdminPricing';
import { cardClass } from '../../components/admin/adminUi';

function StatCard({
  label,
  value,
  isError,
  to,
}: {
  label: string;
  value: number | undefined;
  isError: boolean;
  to: string;
}) {
  return (
    <Link to={to} className={`${cardClass} block transition-shadow hover:shadow-md`}>
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">
        {isError ? (
          <span className="text-base font-normal text-slate-400">Unavailable</span>
        ) : (
          (value ?? '—')
        )}
      </p>
    </Link>
  );
}

export default function AdminDashboardPage() {
  const users = useAdminUsers();
  const courses = useAdminCourses();
  const announcements = useAdminAnnouncements();
  const pricing = useAdminPricing();

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">Overview</h1>
      <p className="mt-1 text-sm text-slate-600">A quick look at AiGate Academy.</p>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total users"
          value={users.data?.length}
          isError={users.isError}
          to="/admin/users"
        />
        <StatCard
          label="Courses"
          value={courses.data?.length}
          isError={courses.isError}
          to="/admin/courses"
        />
        <StatCard
          label="Active announcements"
          value={announcements.data?.filter((a) => a.is_active).length}
          isError={announcements.isError}
          to="/admin/announcements"
        />
        <StatCard
          label="Pricing packages"
          value={pricing.data?.length}
          isError={pricing.isError}
          to="/admin/pricing"
        />
      </div>

      {courses.isError && (
        <p className="mt-6 text-sm text-slate-500">
          Course data needs the WordPress companion plugin installed on the live site — see{' '}
          <code className="rounded bg-slate-100 px-1">
            wp-plugin/aigate-course-bridge/README.md
          </code>
          .
        </p>
      )}
    </div>
  );
}
