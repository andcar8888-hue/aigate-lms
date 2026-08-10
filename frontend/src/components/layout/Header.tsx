import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import logo from '../../assets/brand/logo.png';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium transition-colors ${
    isActive ? 'text-brand-700' : 'text-slate-600 hover:text-brand-700'
  }`;

const mobileNavLinkClass = ({ isActive }: { isActive: boolean }) =>
  `block rounded-md px-3 py-2 text-base font-medium transition-colors ${
    isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-50'
  }`;

export default function Header() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  function closeMobileMenu() {
    setMobileOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2" onClick={closeMobileMenu}>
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
          <div className="hidden items-center gap-4 sm:flex">
            {user ? (
              <>
                <Link to="/profile" className="text-sm text-slate-600 hover:text-brand-700">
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

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="flex h-10 w-10 items-center justify-center rounded-md text-slate-700 hover:bg-slate-100 sm:hidden"
          >
            {mobileOpen ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6"
              >
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-6 w-6"
              >
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-slate-200 bg-white px-4 py-3 sm:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={mobileNavLinkClass} onClick={closeMobileMenu}>
              Home
            </NavLink>
            {user && (
              <NavLink to="/dashboard" className={mobileNavLinkClass} onClick={closeMobileMenu}>
                Dashboard
              </NavLink>
            )}
            {user && (
              <a
                href="https://drive.google.com/drive/folders/155LYDfVf61lGn59fpUpt5krDrwQBi-E2?usp=sharing"
                target="_blank"
                rel="noopener noreferrer"
                onClick={closeMobileMenu}
                className="block rounded-md px-3 py-2 text-base font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Master Prompt Collection
              </a>
            )}
            {user?.role === 'admin' && (
              <NavLink to="/admin" className={mobileNavLinkClass} onClick={closeMobileMenu}>
                Admin
              </NavLink>
            )}
            <NavLink to="/contact" className={mobileNavLinkClass} onClick={closeMobileMenu}>
              Contact
            </NavLink>

            <div className="mt-2 border-t border-slate-200 pt-3">
              {user ? (
                <div className="flex flex-col gap-2">
                  <Link
                    to="/profile"
                    onClick={closeMobileMenu}
                    className="block px-3 text-sm text-slate-600 hover:text-brand-700"
                  >
                    Hi, {user.name}
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      closeMobileMenu();
                      logout();
                    }}
                    className="mx-3 rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    Log out
                  </button>
                </div>
              ) : (
                <Link
                  to="/login"
                  onClick={closeMobileMenu}
                  className="mx-3 block rounded-md bg-brand-600 px-4 py-1.5 text-center text-sm font-semibold text-white transition-colors hover:bg-brand-700"
                >
                  Login
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
