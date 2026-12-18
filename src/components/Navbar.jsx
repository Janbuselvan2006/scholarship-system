import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, role, profile, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  // Highlight active navigation link
  function linkClass({ isActive }) {
    return isActive
      ? "text-indigo-600 font-semibold"
      : "text-slate-600 hover:text-indigo-600 font-medium";
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="text-xl font-bold text-indigo-600 tracking-tight">
          ScholarMatch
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
                  Scholarships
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
              <span className="text-xs px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-medium capitalize">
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
          <div className="flex items-center gap-3 text-sm">
            <Link to="/login" className="text-slate-600 hover:text-indigo-600 font-medium">
              Login
            </Link>
            <Link
              to="/register"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-medium transition"
            >
              Register
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
