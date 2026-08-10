import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import logo from '../../assets/brand/logo.png';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors ${
    isActive ? 'text-brand-700' : 'text-slate-600 hover:text-brand-700'
  }`;

export default function Header() {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2">
          <img src={logo} alt="AiGate Academy" className="h-10 w-10 object-contain" />
          <span className="text-lg font-bold tracking-tight text-slate-900">
            AiGate <span className="text-brand-600">Academy</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-8 sm:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          {user && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
          {user && (
            <a
              href="https://drive.google.com/drive/folders/155LYDfVf61lGn59fpUpt5krDrwQBi-E2?usp=sharing"
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-slate-600 transition-colors hover:text-brand-700"
            >
              Master Prompt Collection
            </a>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
        </nav>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              <Link
                to="/profile"
                className="hidden text-sm text-slate-600 hover:text-brand-700 sm:inline"
              >
                Hi, {user.name}
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Log out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-md bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Login
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
