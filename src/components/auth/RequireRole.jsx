import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/** UI gate only. The backend enforces every permission again; never rely on this for security. */
export default function RequireRole({ roles, children }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <div className="p-8 text-center text-sm" role="status">Loading…</div>;   // restoring a saved login
  if (!user) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  if (!user.roles.some((r) => roles.includes(r))) return <Navigate to="/" replace />;
  return children;
}
