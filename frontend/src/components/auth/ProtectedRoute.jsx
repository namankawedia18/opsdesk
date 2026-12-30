import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import { AuthLayout } from '../../layouts/AuthLayout.jsx';

export function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <AuthLayout
        title="OpsDesk Workspace"
        subtitle="Verifying your authentication session..."
      >
        <p className="auth-loading-state">Loading session...</p>
      </AuthLayout>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
