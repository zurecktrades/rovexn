// src/components/Navbar.jsx
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import { useAuthStore } from '../store/useAuthStore';

export default function Navbar() {
  const { user, profile, signOut } = useAuthStore();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card/95 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight text-brand-navy dark:text-white">
          <span className="p-1.5 rounded-lg bg-brand-orange text-white">
            <Package className="w-5 h-5" />
          </span>
          Rovexn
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
