import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { motion } from 'framer-motion';
import HomePage from './pages/HomePage';
import ProtectedRoute from './components/ProtectedRoute';

const TrackPage = lazy(() => import('./pages/TrackPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const CustomerDashboard = lazy(() => import('./pages/customer/DashboardPage'));
const AdminConsole = lazy(() => import('./pages/admin/ConsolePage'));

function RouteFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-brand-navy px-4 text-white"
    >
      <div className="flex flex-col items-center rounded-2xl border border-white/15 bg-card px-8 py-7 text-center text-primary shadow-2xl">
        <div className="relative flex h-16 w-16 items-center justify-center">
          <motion.span
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.05, ease: 'linear' }}
            className="absolute inset-0 rounded-full border-[3px] border-slate-200 border-t-brand-orange"
          />
          <motion.span
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 1.9, ease: 'linear' }}
            className="absolute inset-2 rounded-full border-2 border-transparent border-b-brand-navy"
          />
          <span className="text-xs font-extrabold tracking-tight text-brand-navy">
            RV<span className="text-brand-orange">X</span>
          </span>
        </div>

        <p className="mt-4 text-sm font-bold tracking-tight text-primary">Loading ROVEXN</p>
        <p className="mt-1 text-xs text-secondary">Shipping made easier</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/track" element={<TrackPage />} />
        <Route path="/track/:trackingNumber" element={<TrackPage />} />
        <Route path="/auth" element={<AuthPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute allowedRole="customer">
              <CustomerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminConsole />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  );
}
