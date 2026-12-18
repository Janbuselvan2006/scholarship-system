import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, role, profile, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  function linkClass({ isActive }) {
    return isActive
      ? "text-blue-800 font-semibold"
      : "text-slate-600 hover:text-blue-800 font-medium";
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link
          to={role === "admin" ? "/admin/scholarships" : "/scholarships"}
          className="flex items-center gap-2"
        >
          <span className="w-8 h-8 rounded-lg bg-blue-900 text-white font-bold text-sm flex items-center justify-center">
            S
          </span>
          <span className="text-xl font-bold text-blue-900 tracking-tight">
            Scholar<span className="text-orange-500">Match</span>
          </span>
        </Link>

        {user && role ? (
          <nav className="flex items-center gap-5 text-sm flex-wrap">
            {role === "admin" ? (
              <>
                <NavLink to="/admin/scholarships" className={linkClass}>
                  Manage Scholarships
                </NavLink>
                <NavLink to="/admin/applications" className={linkClass}>
                  Review Applications
                </NavLink>
              </>
            ) : (
              <>
                <NavLink to="/scholarships" className={linkClass}>
                  All Scholarships
                </NavLink>
                <NavLink to="/applications" className={linkClass}>
                  My Applications
                </NavLink>
                <NavLink to="/profile" className={linkClass}>
                  My Profile
                </NavLink>
              </>
            )}

            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 font-medium capitalize">
                {role}
              </span>
              <span className="text-slate-700 hidden sm:inline">
                {profile?.name || user.displayName || user.email}
              </span>
              <button
                onClick={handleLogout}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
              >
                Logout
              </button>
            </div>
          </nav>
        ) : (
          <nav className="flex items-center gap-4 text-sm">
            <NavLink to="/scholarships" className={linkClass}>
              Browse Scholarships
            </NavLink>
            <Link to="/login" className="text-slate-600 hover:text-blue-800 font-medium">
              Login
            </Link>
            <Link
              to="/register"
              className="px-3.5 py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white font-semibold transition"
            >
              Register
            </Link>
          </nav>
        )}
      </div>
    </header>
  );
}
