import { NavLink, Outlet } from 'react-router-dom';

const links = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/users', label: 'Users' },
  { to: '/admin/courses', label: 'Courses' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/announcements', label: 'Announcements' },
  { to: '/admin/pricing', label: 'Pricing Packages' },
  { to: '/admin/prompt-collection', label: 'Master Prompt Collection' },
];

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-50'
  }`;

export default function AdminLayout() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:flex-row sm:px-6">
      <aside className="shrink-0 sm:w-56">
        <h2 className="mb-3 px-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
          Admin
        </h2>
        <nav className="flex flex-row flex-wrap gap-1 sm:flex-col">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end} className={navLinkClass}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="min-w-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
