// src/components/Navbar.jsx
import { Link } from 'react-router-dom';
import ThemeToggle from './ThemeToggle';
import BrandLogo from './BrandLogo';
import { useAuthStore } from '../store/useAuthStore';

export default function Navbar() {
  const { user, profile, signOut } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <BrandLogo className="h-16 w-full" />
        </Link>

        <nav className="flex items-center gap-3 text-sm font-medium">
          <Link to="/track" className="text-secondary hover:text-primary transition hidden sm:inline">
            Track
          </Link>

          <ThemeToggle />

          {user ? (
            <>
              <Link
                to={profile?.role === 'admin' ? '/admin' : '/dashboard'}
                className="px-3.5 py-2 rounded-lg bg-brand-navy text-white hover:opacity-95 transition"
              >
                {profile?.role === 'admin' ? 'Admin Console' : 'Dashboard'}
              </Link>
              <button
                onClick={signOut}
                className="px-3 py-2 rounded-lg border border-line text-secondary hover:text-primary transition"
              >
                Sign out
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="px-4 py-2 rounded-lg bg-brand-navy text-white hover:opacity-95 transition"
            >
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
