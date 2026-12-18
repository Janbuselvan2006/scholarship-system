import { useCallback, useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "./ConfirmDialog";
import ScholarshipBackground3D from "./ScholarshipBackground3D";
import { getScholarships, getStudentApplications } from "../utils/dataService";
import {
  buildStudentNotifications,
  getReadNotificationIds,
  markNotificationsRead,
} from "../utils/notifications";

function NavIcon({ name }) {
  const cls = "w-5 h-5 shrink-0";
  switch (name) {
    case "dashboard":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="currentColor">
          <path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z" />
          <path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z" />
        </svg>
      );
    case "scholarships":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.375c0-.621-.503-1.125-1.125-1.125h-.871M7.5 18.75v-3.375c0-.621.504-1.125 1.125-1.125h.872m5.007 0H9.497m5.007 0a7.454 7.454 0 0 1-.982-3.172M9.497 14.25a7.454 7.454 0 0 0 .981-3.172M5.25 4.236c-.982.143-1.954.317-2.916.52A6.003 6.003 0 0 0 7.73 9.728M5.25 4.236V4.5c0 2.108.966 3.99 2.48 5.228M5.25 4.236V2.721C7.456 2.41 9.71 2.25 12 2.25c2.291 0 4.545.16 6.75.47v1.516M7.73 9.728a6.726 6.726 0 0 0 2.748 1.35m8.272-6.842V4.5c0 2.108-.966 3.99-2.48 5.228m2.48-5.492a46.32 46.32 0 0 1 2.916.52 6.003 6.003 0 0 1-5.395 4.972m0 0a6.726 6.726 0 0 1-2.749 1.35m0 0a6.772 6.772 0 0 1-3.044 0" />
        </svg>
      );
    case "profile":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0ZM4.501 20.118a7.5 7.5 0 0 1 14.998 0A17.933 17.933 0 0 1 12 21.75c-2.676 0-5.216-.584-7.499-1.632Z" />
        </svg>
      );
    case "tracking":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
        </svg>
      );
    case "documents":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m6.75 12-3-3m0 0-3 3m3-3v6m-1.5-15H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
        </svg>
      );
    case "notifications":
      return (
        <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
        </svg>
      );
    default:
      return null;
  }
}

export default function StudentLayout({ children }) {
  const { user, profile, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileMenuOpen(false);
      }
    }
    function handleEscape(e) {
      if (e.key === "Escape") {
        setNotifOpen(false);
        setProfileMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const loadNotifications = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const [scholarships, applications] = await Promise.all([
        getScholarships(),
        getStudentApplications(user.uid),
      ]);
      const readIds = getReadNotificationIds(user.uid);
      setNotifications(
        buildStudentNotifications(profile, scholarships, applications, readIds)
      );
    } catch {
      setNotifications([]);
    }
  }, [user?.uid, profile]);

  useEffect(() => {
    loadNotifications();
    const handler = () => loadNotifications();
    window.addEventListener("notifications-updated", handler);
    return () => window.removeEventListener("notifications-updated", handler);
  }, [loadNotifications]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  function handleMarkAllRead() {
    if (!user?.uid || notifications.length === 0) return;
    markNotificationsRead(
      user.uid,
      notifications.map((n) => n.id)
    );
    window.dispatchEvent(new Event("notifications-updated"));
  }

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/scholarships?q=${encodeURIComponent(q)}` : "/scholarships");
  }

  async function handleConfirmLogout() {
    setLogoutConfirmOpen(false);
    await logout();
    navigate("/login");
  }

  const initials = (profile?.name || "S")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");

  const navItems = [
    { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
    { to: "/scholarships", label: "Scholarships", icon: "scholarships" },
    { to: "/profile", label: "My Profile", icon: "profile" },
    { to: "/applications", label: "Application Tracking", icon: "tracking" },
    { to: "/documents", label: "Documents Upload", icon: "documents" },
    {
      to: "/notifications",
      label: "Notifications",
      icon: "notifications",
      badge: unreadCount,
    },
  ];

  const sidebarContent = (
    <div className="h-full flex flex-col justify-between bg-white border-r border-brand-border text-brand-ink select-none">
      <div>
        {/* Brand */}
        <Link
          to="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="px-5 py-6 flex items-center gap-3 border-b border-brand-border"
        >
          <div className="w-10 h-10 rounded-xl bg-brand-indigo flex items-center justify-center shadow-sm shrink-0">
            <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor">
              <path d="M11.7 2.805a.75.75 0 0 1 .6 0A60.65 60.65 0 0 1 22.83 8.72a.75.75 0 0 1-.231 1.337 49.948 49.948 0 0 0-9.902 3.912l-.003.002c-.114.06-.227.119-.34.18a.75.75 0 0 1-.707 0A50.88 50.88 0 0 0 7.5 12.173v-.224c0-.131.067-.248.172-.311a54.615 54.615 0 0 1 4.653-2.52.75.75 0 0 0-.65-1.352 56.123 56.123 0 0 0-4.78 2.589 1.858 1.858 0 0 0-.859 1.228 49.803 49.803 0 0 0-4.634-1.527.75.75 0 0 1-.231-1.337A60.653 60.653 0 0 1 11.7 2.805Z" />
              <path d="M13.06 15.473a48.45 48.45 0 0 1 7.666-3.282c.134 1.414.22 2.843.255 4.284a.75.75 0 0 1-.46.711 47.87 47.87 0 0 0-8.105 4.342.75.75 0 0 1-.832 0 47.87 47.87 0 0 0-8.104-4.342.75.75 0 0 1-.461-.71c.035-1.442.121-2.87.255-4.286.921.304 1.83.634 2.726.99v1.27a1.5 1.5 0 0 0-.14 2.508c-.09.38-.222.753-.397 1.11.452.213.901.434 1.346.66a6.727 6.727 0 0 0 .551-1.607 1.5 1.5 0 0 0 .14-2.67v-.645a48.549 48.549 0 0 1 3.44 1.667 2.25 2.25 0 0 0 2.12 0Z" />
            </svg>
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight text-brand-ink leading-tight">
              Scholar<span className="text-brand-amber">Match</span>
            </p>
            <p className="text-[11px] text-slate-400 tracking-wide">
              Learn · Apply · Achieve
            </p>
          </div>
        </Link>

        {/* Sidebar Links */}
        <nav aria-label="Student navigation" className="px-3 py-5 space-y-1.5">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              title={item.label}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-brand-indigo text-white shadow-sm"
                    : "text-slate-600 hover:bg-brand-indigoSoft hover:text-brand-indigo hover:translate-x-0.5"
                }`
              }
            >
              <span className="flex items-center gap-3">
                <NavIcon name={item.icon} />
                <span>{item.label}</span>
              </span>
              {item.badge > 0 && (
                <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-brand-amber text-white">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Bottom Promo + Log Out */}
      <div className="px-4 pb-5 space-y-4">
        <div className="rounded-2xl p-4 bg-brand-bg border border-brand-border text-center space-y-2.5">
          <div className="w-10 h-10 mx-auto rounded-full bg-brand-amberSoft flex items-center justify-center text-brand-amberDark">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
              <path
                fillRule="evenodd"
                d="M5.166 2.621v.858c-1.035.148-2.059.33-3.071.543a.75.75 0 0 0-.584.859 6.753 6.753 0 0 0 6.138 5.6 6.73 6.73 0 0 0 2.743 1.346A6.707 6.707 0 0 1 9.279 15H8.54c-1.036 0-1.875.84-1.875 1.875V19.5h-.75a2.25 2.25 0 0 0-2.25 2.25c0 .414.336.75.75.75h15a.75.75 0 0 0 .75-.75 2.25 2.25 0 0 0-2.25-2.25h-.75v-2.625c0-1.036-.84-1.875-1.875-1.875h-.739a6.706 6.706 0 0 1-1.112-3.173 6.73 6.73 0 0 0 2.743-1.347 6.753 6.753 0 0 0 6.139-5.6.75.75 0 0 0-.585-.858 47.077 47.077 0 0 0-3.07-.543V2.62a.75.75 0 0 0-.658-.744 49.22 49.22 0 0 0-6.093-.377c-2.063 0-4.096.128-6.093.377a.75.75 0 0 0-.657.744Zm0 2.629c0 1.196.312 2.32.857 3.294A5.266 5.266 0 0 1 3.16 5.337a45.6 45.6 0 0 1 2.006-.343v.256Zm13.5 0v-.256c.674.1 1.343.214 2.006.343a5.265 5.265 0 0 1-2.863 3.207 6.72 6.72 0 0 0 .857-3.294Z"
                clipRule="evenodd"
              />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold text-brand-ink leading-snug">
              Dream Bigger,
              <br />
              Achieve More
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              Get the right scholarship for your bright future!
            </p>
          </div>
          <Link
            to="/scholarships"
            onClick={() => setMobileOpen(false)}
            className="inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-xl bg-brand-amber hover:bg-brand-amberDark text-white text-xs font-semibold shadow-sm transition"
          >
            Explore Now <span>→</span>
          </Link>
        </div>

        <button
          type="button"
          title="Log out of your account"
          onClick={() => setLogoutConfirmOpen(true)}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-all duration-200"
        >
          <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0 0 13.5 3h-6a2.25 2.25 0 0 0-2.25 2.25v13.5A2.25 2.25 0 0 0 7.5 21h6a2.25 2.25 0 0 0 2.25-2.25V15m3 0 3-3m0 0-3-3m3 3H9" />
          </svg>
          <span>Log Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-brand-bg relative">
      <ScholarshipBackground3D />
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen z-10">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-brand-ink/40 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-brand-border px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-brand-indigoSoft"
            >
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>

            <form onSubmit={handleSearchSubmit} className="relative flex-1">
              <svg
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.607 10.607Z" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search scholarships..."
                className="w-full pl-10 pr-4 py-2 rounded-full bg-brand-bg border border-brand-border focus:border-brand-indigo focus:bg-white text-sm text-brand-ink outline-none transition"
              />
            </form>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 relative">
            {/* Bell Notification Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileMenuOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                title="View notifications"
                className="relative p-2 rounded-full text-slate-600 hover:bg-brand-indigoSoft hover:text-brand-indigo transition"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0" />
                </svg>
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-brand-amber text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-brand-border rounded-2xl shadow-xl z-30 overflow-hidden">
                  <div className="px-4 py-3 border-b border-brand-border flex items-center justify-between">
                    <span className="text-sm font-semibold text-brand-ink">
                      Notifications ({unreadCount} new)
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        className="text-xs font-medium text-brand-indigo hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto divide-y divide-brand-border">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500 text-center">
                        No notifications right now.
                      </p>
                    ) : (
                      notifications.slice(0, 4).map((n) => (
                        <Link
                          key={n.id}
                          to={n.link}
                          onClick={() => {
                            if (user?.uid) {
                              markNotificationsRead(user.uid, [n.id]);
                              window.dispatchEvent(new Event("notifications-updated"));
                            }
                            setNotifOpen(false);
                          }}
                          className="block px-4 py-3 hover:bg-brand-bg transition"
                        >
                          <div className="flex items-start gap-2.5">
                            <span
                              className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                                n.unread ? "bg-brand-indigo" : "bg-slate-300"
                              }`}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-brand-ink truncate">
                                {n.title}
                              </p>
                              <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                                {n.message}
                              </p>
                            </div>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>
                  <Link
                    to="/notifications"
                    onClick={() => setNotifOpen(false)}
                    className="block text-center py-2.5 text-xs font-semibold text-brand-indigo bg-brand-bg hover:bg-brand-indigoSoft border-t border-brand-border"
                  >
                    View All Notifications →
                  </Link>
                </div>
              )}
            </div>

            {/* User Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-label="Account menu"
                aria-expanded={profileMenuOpen}
                title="Account settings & profile"
                className="flex items-center gap-2.5 pl-2 pr-3 py-1 rounded-full hover:bg-brand-bg transition"
              >
                <div className="w-8 h-8 rounded-full bg-brand-indigo text-white text-xs font-bold flex items-center justify-center shadow-xs">
                  {initials}
                </div>
                <span className="hidden sm:inline text-sm font-medium text-brand-ink max-w-[140px] truncate">
                  {profile?.name || "Student"}
                </span>
                <svg className="w-4 h-4 text-slate-400 hidden sm:block" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-brand-border rounded-2xl shadow-xl z-30 overflow-hidden page-transition">
                  <div className="px-4 py-3 border-b border-brand-border bg-brand-bg/60">
                    <p className="text-sm font-semibold text-brand-ink truncate">
                      {profile?.name || "Student"}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {profile?.email || user?.email || "Student Account"}
                    </p>
                  </div>
                  <div className="py-1.5">
                    <Link
                      to="/profile"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-brand-indigoSoft hover:text-brand-indigo transition"
                    >
                      Account Settings &amp; Profile
                    </Link>
                    <Link
                      to="/applications"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-brand-indigoSoft hover:text-brand-indigo transition"
                    >
                      Application Tracking
                    </Link>
                    <Link
                      to="/documents"
                      onClick={() => setProfileMenuOpen(false)}
                      className="block px-4 py-2 text-sm text-slate-700 hover:bg-brand-indigoSoft hover:text-brand-indigo transition"
                    >
                      Documents Upload
                    </Link>
                  </div>
                  <div className="border-t border-brand-border py-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        setLogoutConfirmOpen(true);
                      }}
                      className="w-full text-left px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition"
                    >
                      Log Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main
          key={location.pathname}
          className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 page-transition"
        >
          {children}
        </main>
      </div>

      <ConfirmDialog
        open={logoutConfirmOpen}
        title="Log out of ScholarMatch?"
        message="You will be signed out of your current session and redirected to the login page."
        confirmLabel="Log Out"
        tone="danger"
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutConfirmOpen(false)}
      />
    </div>
  );
}
