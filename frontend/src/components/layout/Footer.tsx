import { Link } from 'react-router-dom';
import logo from '../../assets/brand/logo.png';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-slate-50">
      <div className="flex flex-col items-center gap-4 px-4 py-10 text-center sm:flex-row sm:justify-between sm:px-6 sm:text-left lg:px-10 xl:px-16">
        <div className="flex items-center gap-3">
          <img src={logo} alt="AiGate Academy" className="h-10 w-10 object-contain" />
          <div>
            <p className="text-sm font-semibold text-slate-900">AiGate Academy</p>
            <p className="mt-1 text-sm text-slate-500">
              &copy; {new Date().getFullYear()} AiGate Academy. All rights reserved.
            </p>
            <a
              href="mailto:aigateacademy@gmail.com"
              className="mt-1 inline-block text-sm text-slate-500 hover:text-brand-700"
            >
              aigateacademy@gmail.com
            </a>
          </div>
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
