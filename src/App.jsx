import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import HomePage from './pages/HomePage';
import ProtectedRoute from './components/ProtectedRoute';

const TrackPage = lazy(() => import('./pages/TrackPage'));
const AuthPage = lazy(() => import('./pages/AuthPage'));
const CustomerDashboard = lazy(() => import('./pages/customer/DashboardPage'));
const AdminConsole = lazy(() => import('./pages/admin/ConsolePage'));

function RouteFallback() {
  return (
    <div className="min-h-screen bg-page text-primary flex items-center justify-center gap-2 text-sm">
      <Loader2 className="w-5 h-5 animate-spin text-brand-orange" />
      <span className="text-secondary">Loading Rovexn...</span>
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
