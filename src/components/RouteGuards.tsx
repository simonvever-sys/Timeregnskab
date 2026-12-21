import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { needsSetup } from '../services/authValidation';

export function ProtectedRoute() {
  const { user, profile, activeWorkplace, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="screen-state">Indlæser…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!profile || needsSetup(profile.setup_completed) || !activeWorkplace)
    return <Navigate to="/setup" replace />;
  return <Outlet />;
}
export function SetupRoute() {
  const { user, profile, activeWorkplace, loading } = useAuth();
  if (loading) return <div className="screen-state">Indlæser…</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (profile && !needsSetup(profile.setup_completed) && activeWorkplace) return <Navigate to="/" replace />;
  return <Outlet />;
}
export function PublicRoute() {
  const { user, loading } = useAuth();
  if (loading) return <div className="screen-state">Indlæser…</div>;
  return user ? <Navigate to="/" replace /> : <Outlet />;
}
