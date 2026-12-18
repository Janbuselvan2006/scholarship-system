import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

/**
 * Protects routes based on authentication and optional required role ("student" | "admin").
 */
export default function ProtectedRoute({ children, allowedRole }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500">
        Loading...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Wait until profile document is loaded
  if (!profile) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500">
        Loading user profile...
      </div>
    );
  }

  // Redirect to the user's own home route if their role does not match
  if (allowedRole && profile.role !== allowedRole) {
    const fallback = profile.role === "admin" ? "/admin/scholarships" : "/scholarships";
    return <Navigate to={fallback} replace />;
  }

  return children;
}
