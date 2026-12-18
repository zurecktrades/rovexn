import { Routes, Route } from 'react-router-dom';
import HomePage from './pages/HomePage';
import TrackPage from './pages/TrackPage';
import AuthPage from './pages/AuthPage';
import CustomerDashboard from './pages/customer/DashboardPage';
import AdminConsole from './pages/admin/ConsolePage';
import ProtectedRoute from './components/ProtectedRoute';

export default function App() {
  return (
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
  );
}
