import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../types";

export function ProtectedRoute({ roles }: { roles: UserRole[] }) {
  const { user, profile, loading } = useAuth();
  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (!profile) return <Navigate to="/login" replace />;
  if (!roles.includes(profile.role)) {
    const target = profile.role === "admin" ? "/admin/dashboard" : profile.role === "security" ? "/security/dashboard" : "/applicant/dashboard";
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
