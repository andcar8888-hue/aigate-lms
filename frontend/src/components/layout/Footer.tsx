import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-10 text-center sm:flex-row sm:justify-between sm:text-left">
        <div>
          <p className="text-sm font-semibold text-slate-900">AiGate Academy</p>
          <p className="mt-1 text-sm text-slate-500">
            &copy; {new Date().getFullYear()} AiGate Academy. All rights reserved.
          </p>
        </div>
        <nav className="flex gap-6 text-sm text-slate-600">
          <Link to="/" className="hover:text-brand-700">
            Home
          </Link>
          <Link to="/contact" className="hover:text-brand-700">
            Contact
          </Link>
          <Link to="/login" className="hover:text-brand-700">
            Login
          </Link>
        </nav>
      </div>
    </footer>
  );
}
