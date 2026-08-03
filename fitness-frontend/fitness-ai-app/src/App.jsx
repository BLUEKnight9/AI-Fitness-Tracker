import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from './auth/AuthContext';
import AppLayout from './components/layout/AppLayout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import LogActivity from './pages/LogActivity';
import Recommendations from './pages/Recommendations';
import ActivityHistory from './pages/ActivityHistory';
import Profile from './pages/Profile';

/** Shown while Keycloak is initializing */
function InitLoader() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
      background: 'var(--bg)',
    }}>
      <div style={{
        width: 52, height: 52,
        background: 'linear-gradient(135deg, #6366f1, #4f46e5)',
        borderRadius: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: 'white',
        boxShadow: '0 0 24px rgba(99,102,241,0.3)',
      }}>
        <Zap size={26} />
      </div>
      <div style={{
        width: 28, height: 28,
        border: '3px solid rgba(99,102,241,0.2)',
        borderTopColor: '#6366f1',
        borderRadius: '50%',
        animation: 'spin 0.8s linear infinite',
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

/** Redirects to login if not authenticated */
function ProtectedRoute({ children }) {
  const { initialized, authenticated, login } = useAuth();

  if (!initialized) return <InitLoader />;

  if (!authenticated) {
    // Trigger Keycloak login redirect
    login();
    return <InitLoader />;
  }

  return children;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Login page — shows a "Sign in" button that triggers Keycloak */}
        <Route path="/login" element={<Login />} />

        {/* All app routes are protected */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard"       element={<Dashboard />} />
          <Route path="log-activity"    element={<LogActivity />} />
          <Route path="activities"      element={<ActivityHistory />} />
          <Route path="recommendations" element={<Recommendations />} />
          <Route path="profile"         element={<Profile />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
