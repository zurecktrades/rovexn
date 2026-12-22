// src/components/Navbar.jsx
import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, Menu, X } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import BrandLogo from './BrandLogo';
import { useAuthStore } from '../store/useAuthStore';

const serviceLinks = [
  { label: 'Services Showcase', href: '/#services-showcase' },
  { label: 'How We Work', href: '/#how-we-work' },
  { label: 'FAQ & Support', href: '/#faq' },
];

export default function Navbar() {
  const { user, profile, signOut } = useAuthStore();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);

  const portalPath = profile?.role === 'admin' ? '/admin' : '/dashboard';
  const portalLabel = profile?.role === 'admin' ? 'Admin Console' : 'Dashboard';

  useEffect(() => {
    setMobileOpen(false);
    setServicesOpen(false);
  }, [location.pathname, location.hash]);

  const handleSignOut = async () => {
    setMobileOpen(false);
    await signOut();
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-card/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <BrandLogo className="h-14 w-auto" />
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
          <Link to="/track" className="text-secondary transition hover:text-primary">
            Track
          </Link>

          <div
            className="relative"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              type="button"
              aria-expanded={servicesOpen}
              onClick={() => setServicesOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-secondary transition hover:text-primary"
            >
              Services
              <ChevronDown
                className={`h-4 w-4 transition-transform ${servicesOpen ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence>
              {servicesOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 top-full mt-2 w-52 rounded-xl border border-line bg-card p-1.5 shadow-xl"
                >
                  {serviceLinks.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setServicesOpen(false)}
                      className="block rounded-lg px-3 py-2 text-xs font-semibold text-secondary transition hover:bg-surface hover:text-primary"
                    >
                      {item.label}
                    </a>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link to="/auth" className="text-secondary transition hover:text-primary">
            Ship
          </Link>

          <ThemeToggle />

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={portalPath}
                className="rounded-lg bg-brand-navy px-3.5 py-2 text-white transition hover:opacity-95"
              >
                {portalLabel}
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg border border-line px-3 py-2 text-secondary transition hover:text-primary"
              >
                Sign out
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="rounded-lg bg-brand-orange px-4 py-2 font-semibold text-white transition hover:bg-brand-orange-hover"
            >
              Sign in
            </Link>
          )}
        </nav>

        {/* Mobile Controls */}
        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-primary transition hover:border-brand-orange"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-line bg-card md:hidden"
          >
            <div className="space-y-1 px-4 py-4 text-sm font-medium">
              <Link
                to="/track"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-primary transition hover:bg-surface"
              >
                Track Shipment
              </Link>

              <div className="rounded-xl bg-surface/60 p-1">
                <p className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-secondary">
                  Services
                </p>
                {serviceLinks.map((item) => (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="block rounded-lg px-2.5 py-2 text-secondary transition hover:bg-card hover:text-primary"
                  >
                    {item.label}
                  </a>
                ))}
              </div>

              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="block rounded-xl px-3 py-2.5 text-primary transition hover:bg-surface"
              >
                Ship with ROVEXN
              </Link>

              <div className="border-t border-line pt-3">
                {user ? (
                  <div className="flex flex-col gap-2">
                    <Link
                      to={portalPath}
                      onClick={() => setMobileOpen(false)}
                      className="w-full rounded-xl bg-brand-navy px-4 py-2.5 text-center font-semibold text-white transition hover:opacity-95"
                    >
                      {portalLabel}
                    </Link>
                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="w-full rounded-xl border border-line px-4 py-2.5 text-center text-secondary transition hover:text-primary"
                    >
                      Sign out
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="block w-full rounded-xl bg-brand-orange px-4 py-2.5 text-center font-semibold text-white transition hover:bg-brand-orange-hover"
                  >
                    Sign in
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
