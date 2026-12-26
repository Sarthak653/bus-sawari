import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar({ transparent = false }) {
  const { user, logout } = useAuth();

  return (
    <header
      className={`px-6 md:px-10 py-4 flex items-center justify-between gap-4 z-20 ${
        transparent
          ? 'absolute top-0 left-0 right-0 bg-gradient-to-b from-navy/80 to-transparent text-white'
          : 'bg-navy text-white shadow'
      }`}
    >
      <Link to="/" className="flex items-center gap-2.5 font-heading font-bold text-xl">
        <span className="w-9 h-9 rounded-lg bg-white text-teal-brand flex items-center justify-center shadow-sm">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M8 6v6" />
            <path d="M16 6v6" />
            <path d="M2 12h20" />
            <path d="M4 18h16a2 2 0 0 0 2-2V6a3 3 0 0 0-3-3H5a3 3 0 0 0-3 3v10a2 2 0 0 0 2 2Z" />
            <circle cx="7" cy="18" r="2" />
            <circle cx="17" cy="18" r="2" />
          </svg>
        </span>
        <span>bus-sawari</span>
      </Link>

      <nav className="flex items-center gap-5 text-sm font-medium">
        <Link to="/" className="hover:text-amber-brand transition hidden sm:inline">
          Home
        </Link>
        <a href="/#about" className="hover:text-amber-brand transition hidden sm:inline">
          About
        </a>
        {user ? (
          <>
            <span className="text-xs bg-white/15 px-3 py-1 rounded-full hidden sm:inline">
              {user.full_name} ({user.role})
            </span>
            <button
              onClick={logout}
              className="border border-white/40 hover:bg-white/10 px-4 py-1.5 rounded-full transition"
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="hover:text-amber-brand transition">
              Log in
            </Link>
            <Link
              to="/signup"
              className="bg-teal-brand hover:bg-teal-700 text-white px-4 py-1.5 rounded-full transition"
            >
              Book Now
            </Link>
          </>
        )}
      </nav>
    </header>
  );
}
