import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getScholarships, getStudentApplications } from "../utils/dataService";
import {
  buildStudentNotifications,
  getReadNotificationIds,
  markNotificationsRead,
} from "../utils/notifications";

export default function Notifications() {
  const { user, profile } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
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
    } finally {
      setLoading(false);
    }
  }, [user?.uid, profile]);

  useEffect(() => {
    load();
    const sync = () => load();
    window.addEventListener("notifications-updated", sync);
    return () => window.removeEventListener("notifications-updated", sync);
  }, [load]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  function handleMarkAllRead() {
    if (!user?.uid || notifications.length === 0) return;
    markNotificationsRead(
      user.uid,
      notifications.map((n) => n.id)
    );
    window.dispatchEvent(new Event("notifications-updated"));
  }

  function handleReadOne(id) {
    if (!user?.uid) return;
    markNotificationsRead(user.uid, [id]);
    window.dispatchEvent(new Event("notifications-updated"));
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-slate-500">
            Stay updated on new scholarships, deadlines, and application status changes.
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="px-4 py-2 rounded-xl bg-brand-indigo hover:bg-brand-indigoDark text-white text-sm font-medium"
          >
            Mark All Read ({unreadCount})
          </button>
        )}
      </div>

      {loading ? (
        <p className="text-sm text-slate-500">Loading notifications...</p>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
          No notifications right now.
        </div>
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => {
            const isWarning = n.type === "warning";
            const isNew = n.type === "new";
            return (
              <Link
                key={n.id}
                to={n.link}
                onClick={() => handleReadOne(n.id)}
                className={`block rounded-2xl border p-4 transition ${
                  isWarning
                    ? "bg-amber-50/80 border-amber-300 hover:bg-amber-50"
                    : n.unread
                      ? "bg-brand-indigoSoft/60 border-brand-indigo/20 hover:bg-brand-indigoSoft"
                      : "bg-white border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${
                        isWarning
                          ? "bg-amber-500"
                          : n.unread
                            ? "bg-brand-indigo"
                            : "bg-slate-300"
                      }`}
                    />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                        {isWarning && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-200 text-amber-950">
                            Deadline Warning
                          </span>
                        )}
                        {isNew && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-200 text-green-950">
                            Newly Arrived
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                    </div>
                  </div>
                  <span className="text-xs font-medium text-slate-500 shrink-0">
                    {n.timeLabel}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
