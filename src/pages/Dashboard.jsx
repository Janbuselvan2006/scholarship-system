import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, getDeadlineBadge } from "../utils/constants";
import {
  getScholarships,
  getStudentApplications,
  toggleSavedScholarship,
} from "../utils/dataService";
import {
  checkEligibility,
  getProfileCompletion,
  getRecommendedScholarships,
  isProfileComplete,
} from "../utils/eligibility";
import {
  buildStudentNotifications,
  getReadNotificationIds,
  markNotificationsRead,
} from "../utils/notifications";

const CARD_ACCENTS = [
  "bg-brand-indigoSoft text-brand-indigo",
  "bg-brand-amberSoft text-brand-amberDark",
  "bg-brand-indigoSoft text-brand-indigo",
];

function StatusDot({ status }) {
  if (status === "approved") {
    return (
      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M19.916 4.626a.75.75 0 0 1 .208 1.04l-9 13.5a.75.75 0 0 1-1.154.114l-6-6a.75.75 0 0 1 1.06-1.06l5.353 5.353 8.493-12.74a.75.75 0 0 1 1.04-.207Z"
            clipRule="evenodd"
          />
        </svg>
      </span>
    );
  }
  if (status === "rejected") {
    return (
      <span className="w-6 h-6 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M5.47 5.47a.75.75 0 0 1 1.06 0L12 10.94l5.47-5.47a.75.75 0 1 1 1.06 1.06L13.06 12l5.47 5.47a.75.75 0 1 1-1.06 1.06L12 13.06l-5.47 5.47a.75.75 0 0 1-1.06-1.06L10.94 12 5.47 6.53a.75.75 0 0 1 0-1.06Z"
            clipRule="evenodd"
          />
        </svg>
      </span>
    );
  }
  return (
    <span className="w-6 h-6 rounded-full bg-brand-indigoSoft text-brand-indigo flex items-center justify-center shrink-0">
      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
      </svg>
    </span>
  );
}

export default function Dashboard() {
  const { user, profile, refreshProfile } = useAuth();

  const [scholarships, setScholarships] = useState([]);
  const [applications, setApplications] = useState([]);
  const [readIds, setReadIds] = useState(() => getReadNotificationIds(user?.uid));
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!user?.uid) return;
    try {
      const [allScholarships, studentApps] = await Promise.all([
        getScholarships(),
        getStudentApplications(user.uid),
      ]);
      setScholarships(allScholarships.filter((s) => s.isActive !== false));
      setApplications(studentApps);
      setReadIds(getReadNotificationIds(user.uid));
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    loadDashboard();
    const syncRead = () => setReadIds(getReadNotificationIds(user?.uid));
    window.addEventListener("notifications-updated", syncRead);
    return () => window.removeEventListener("notifications-updated", syncRead);
  }, [loadDashboard, user?.uid]);

  const completion = useMemo(() => getProfileCompletion(profile), [profile]);
  const profileReady = isProfileComplete(profile);

  const recommended = useMemo(
    () => getRecommendedScholarships(profile, scholarships),
    [profile, scholarships]
  );

  const appliedIds = useMemo(
    () => new Set(applications.map((a) => a.scholarshipId)),
    [applications]
  );

  const featuredScholarships = useMemo(() => {
    const picked = [];
    const seen = new Set();

    for (const item of recommended) {
      if (picked.length >= 3) break;
      picked.push({
        scholarship: item.scholarship,
        eligible: true,
        matchScore: item.matchScore,
      });
      seen.add(item.scholarship.id);
    }

    for (const schol of scholarships) {
      if (picked.length >= 3) break;
      if (seen.has(schol.id)) continue;
      const res = checkEligibility(profile, schol);
      picked.push({
        scholarship: schol,
        eligible: res.eligible,
        matchScore: null,
      });
      seen.add(schol.id);
    }

    return picked;
  }, [recommended, scholarships, profile]);

  const notifications = useMemo(
    () => buildStudentNotifications(profile, scholarships, applications, readIds),
    [profile, scholarships, applications, readIds]
  );

  const unreadCount = notifications.filter((n) => n.unread).length;

  const savedIds = profile?.savedScholarships || [];

  async function handleToggleSave(scholarshipId) {
    if (!user?.uid) return;
    await toggleSavedScholarship(user.uid, savedIds, scholarshipId);
    await refreshProfile();
  }
  function handleMarkAllRead() {
    if (!user?.uid || notifications.length === 0) return;
    const next = markNotificationsRead(
      user.uid,
      notifications.map((n) => n.id)
    );
    setReadIds(new Set(next));
    window.dispatchEvent(new Event("notifications-updated"));
  }

  function handleReadSingle(id) {
    if (!user?.uid) return;
    const next = markNotificationsRead(user.uid, [id]);
    setReadIds(new Set(next));
    window.dispatchEvent(new Event("notifications-updated"));
  }

  const firstName = (profile?.name || "Student").split(" ")[0];

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 rounded-2xl bg-brand-indigoSoft" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-24 rounded-2xl bg-white border border-brand-border" />
          <div className="h-24 rounded-2xl bg-white border border-brand-border" />
          <div className="h-24 rounded-2xl bg-white border border-brand-border" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Welcome Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-white border border-brand-border text-brand-ink p-6 sm:p-8 shadow-sm">
        <div className="relative z-10 max-w-xl space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome back, <span className="text-brand-amber">{firstName}!</span> 👋
          </h1>
          <p className="text-sm sm:text-base text-slate-500 leading-relaxed">
            Discover scholarships, track your applications and build a brighter future.
          </p>
        </div>

        {/* Decorative Right-side Academic Illustration */}
        <div className="hidden md:flex items-center justify-end absolute right-6 bottom-0 top-0 pointer-events-none select-none">
          <svg className="w-64 h-44" viewBox="0 0 280 180" fill="none">
            <circle cx="195" cy="90" r="72" fill="#EEF0FF" />
            <circle cx="220" cy="60" r="46" fill="#4E4FE0" fillOpacity="0.12" />
            <rect x="135" y="96" width="120" height="72" rx="6" fill="#4E4FE0" fillOpacity="0.14" />
            <rect x="172" y="74" width="46" height="94" rx="4" fill="#4E4FE0" fillOpacity="0.22" />
            <rect x="150" y="114" width="14" height="18" rx="2" fill="#FFFFFF" fillOpacity="0.85" />
            <rect x="188" y="94" width="14" height="18" rx="2" fill="#FFFFFF" fillOpacity="0.9" />
            <rect x="226" y="114" width="14" height="18" rx="2" fill="#FFFFFF" fillOpacity="0.85" />
            <path
              d="M95 54L142 34L189 54L142 74L95 54Z"
              fill="#4E4FE0"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path
              d="M114 63V82C114 87 127 94 142 94C157 94 170 87 170 82V63"
              fill="#3F40C7"
              stroke="#FFFFFF"
              strokeWidth="2"
            />
            <path d="M180 58V84" stroke="#F4A938" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="180" cy="87" r="4" fill="#F4A938" />
            <circle cx="72" cy="48" r="4" fill="#F4A938" />
            <circle cx="244" cy="40" r="3" fill="#4E4FE0" fillOpacity="0.45" />
            <circle cx="105" cy="112" r="3" fill="#F4A938" fillOpacity="0.7" />
          </svg>
        </div>
      </section>

      {/* 3 Requested KPI Cards: Available Scholarships, Profile Completion %, New Notifications */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* 1. How many scholarships are available */}
        <Link
          to="/scholarships"
          className="group rounded-2xl bg-white border border-brand-border p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand-indigo/40 hover:shadow-md transition"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-brand-indigoSoft text-brand-indigo flex items-center justify-center shrink-0">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path d="M11.7 2.805a.75.75 0 0 1 .6 0A60.65 60.65 0 0 1 22.83 8.72a.75.75 0 0 1-.231 1.337 49.948 49.948 0 0 0-9.902 3.912l-.003.002c-.114.06-.227.119-.34.18a.75.75 0 0 1-.707 0A50.88 50.88 0 0 0 7.5 12.173v-.224c0-.131.067-.248.172-.311a54.615 54.615 0 0 1 4.653-2.52.75.75 0 0 0-.65-1.352 56.123 56.123 0 0 0-4.78 2.589 1.858 1.858 0 0 0-.859 1.228 49.803 49.803 0 0 0-4.634-1.527.75.75 0 0 1-.231-1.337A60.653 60.653 0 0 1 11.7 2.805Z" />
                <path d="M13.06 15.473a48.45 48.45 0 0 1 7.666-3.282c.134 1.414.22 2.843.255 4.284a.75.75 0 0 1-.46.711 47.87 47.87 0 0 0-8.105 4.342.75.75 0 0 1-.832 0 47.87 47.87 0 0 0-8.104-4.342.75.75 0 0 1-.461-.71c.035-1.442.121-2.87.255-4.286.921.304 1.83.634 2.726.99v1.27a1.5 1.5 0 0 0-.14 2.508c-.09.38-.222.753-.397 1.11.452.213.901.434 1.346.66a6.727 6.727 0 0 0 .551-1.607 1.5 1.5 0 0 0 .14-2.67v-.645a48.549 48.549 0 0 1 3.44 1.667 2.25 2.25 0 0 0 2.12 0Z" />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-brand-ink leading-none">
                {String(scholarships.length).padStart(2, "0")}
              </p>
              <p className="text-sm font-medium text-slate-600 mt-1">
                Available Scholarships
              </p>
              <p className="text-xs text-brand-indigo font-medium mt-0.5">
                {profileReady
                  ? `${recommended.length} eligible for you`
                  : "Complete profile to match"}
              </p>
            </div>
          </div>
          <span className="w-8 h-8 rounded-full bg-brand-bg text-brand-indigo flex items-center justify-center group-hover:translate-x-0.5 transition">
            ›
          </span>
        </Link>

        {/* 2. Profile completion percentage with circular progress ring */}
        <Link
          to="/profile"
          title="Update your profile to unlock more matches"
          className="group rounded-2xl bg-white border border-brand-border p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand-amber/50 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200"
        >
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 44 44">
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="#FFF4E0"
                  strokeWidth="4"
                />
                <circle
                  cx="22"
                  cy="22"
                  r="18"
                  fill="none"
                  stroke="#F4A938"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 18}
                  strokeDashoffset={
                    2 * Math.PI * 18 * (1 - completion.percentage / 100)
                  }
                  className="transition-all duration-500"
                />
              </svg>
              <span className="absolute text-[11px] font-bold text-brand-ink">
                {completion.percentage}%
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-2xl font-bold text-brand-ink leading-none">
                {completion.percentage}%
              </p>
              <p className="text-sm font-medium text-slate-600 mt-1">
                Profile Complete
              </p>
              <p className="text-xs text-brand-amberDark font-medium mt-0.5">
                {completion.completedCount}/{completion.totalCount} fields filled
              </p>
            </div>
          </div>
          <span className="w-8 h-8 rounded-full bg-brand-bg text-brand-amberDark flex items-center justify-center group-hover:translate-x-0.5 transition shrink-0">
            ›
          </span>
        </Link>

        {/* 3. New notifications */}
        <a
          href="#recent-notifications"
          className="group rounded-2xl bg-white border border-brand-border p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-brand-indigo/40 hover:shadow-md transition"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-brand-indigoSoft text-brand-indigo flex items-center justify-center shrink-0">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M5.25 9a6.75 6.75 0 0 1 13.5 0v.75c0 2.123.8 4.057 2.118 5.52a.75.75 0 0 1-.297 1.206c-1.544.57-3.16.99-4.831 1.243a3.75 3.75 0 1 1-7.48 0 24.585 24.585 0 0 1-4.831-1.244.75.75 0 0 1-.298-1.205A8.217 8.217 0 0 0 5.25 9.75V9Zm4.502 8.9a2.25 2.25 0 1 0 4.496 0 25.057 25.057 0 0 1-4.496 0Z"
                  clipRule="evenodd"
                />
              </svg>
            </div>
            <div>
              <p className="text-2xl font-bold text-brand-ink leading-none">
                {String(unreadCount).padStart(2, "0")}
              </p>
              <p className="text-sm font-medium text-slate-600 mt-1">
                New Notifications
              </p>
              <p className="text-xs text-brand-amberDark font-medium mt-0.5">
                {unreadCount > 0 ? "Unread updates waiting" : "All caught up"}
              </p>
            </div>
          </div>
          <span className="w-8 h-8 rounded-full bg-brand-bg text-brand-indigo flex items-center justify-center group-hover:translate-x-0.5 transition">
            ›
          </span>
        </a>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 columns: Recommended Scholarships + Pro Tip */}
        <div className="lg:col-span-8 space-y-5">
          <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-brand-amber text-lg">★</span>
                <h2 className="text-lg font-bold text-brand-ink">
                  Recommended Scholarships
                </h2>
              </div>
              <Link
                to="/scholarships"
                className="text-xs font-semibold text-brand-indigo hover:text-brand-indigoDark flex items-center gap-1"
              >
                View All <span>→</span>
              </Link>
            </div>

            {featuredScholarships.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                No scholarships available right now.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {featuredScholarships.map(({ scholarship, eligible }, idx) => {
                  const isApplied = appliedIds.has(scholarship.id);
                  const isSaved = savedIds.includes(scholarship.id);
                  const deadlineBadge = getDeadlineBadge(
                    scholarship.deadline,
                    scholarship.statusTag
                  );
                  return (
                    <div
                      key={scholarship.id}
                      className="rounded-xl border border-brand-border p-4 flex flex-col justify-between gap-4 hover:border-brand-indigo/40 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 bg-white"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              CARD_ACCENTS[idx % CARD_ACCENTS.length]
                            }`}
                          >
                            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0 0 12 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18" />
                            </svg>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                                eligible
                                  ? "bg-brand-indigoSoft text-brand-indigo"
                                  : "bg-brand-amberSoft text-brand-amberDark"
                              }`}
                            >
                              {eligible ? "✓ Eligible" : "Partial Match"}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleToggleSave(scholarship.id)}
                              title={isSaved ? "Remove bookmark" : "Bookmark scholarship"}
                              aria-label={isSaved ? "Remove bookmark" : "Bookmark scholarship"}
                              className={`w-7 h-7 rounded-lg border text-xs flex items-center justify-center transition ${
                                isSaved
                                  ? "bg-brand-amberSoft border-brand-amber/40 text-brand-amberDark"
                                  : "bg-white border-brand-border text-slate-400 hover:text-brand-amberDark hover:border-brand-amber/40"
                              }`}
                            >
                              {isSaved ? "★" : "☆"}
                            </button>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-bold text-brand-ink line-clamp-2 leading-snug">
                            {scholarship.title}
                          </h3>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                            {scholarship.description}
                          </p>
                        </div>

                        <div className="pt-1 space-y-1">
                          <p className="text-base font-bold text-brand-indigo">
                            {formatCurrency(scholarship.amount)}{" "}
                            <span className="text-[11px] font-normal text-slate-500">
                              up to
                            </span>
                          </p>
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="text-slate-500">
                              📅 {scholarship.deadline || "Always Open"}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full font-semibold ${deadlineBadge.style}`}
                            >
                              {deadlineBadge.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      {isApplied ? (
                        <Link
                          to="/applications"
                          className="w-full text-center py-2 px-3 rounded-lg bg-brand-indigoSoft text-brand-indigo border border-brand-indigo/20 text-xs font-semibold"
                        >
                          Applied ✓
                        </Link>
                      ) : eligible ? (
                        <Link
                          to={`/apply/${scholarship.id}`}
                          className="w-full text-center py-2 px-3 rounded-lg bg-brand-amber hover:bg-brand-amberDark text-white text-xs font-semibold transition"
                        >
                          Apply Now →
                        </Link>
                      ) : (
                        <Link
                          to={`/scholarship/${scholarship.id}`}
                          className="w-full text-center py-2 px-3 rounded-lg border border-brand-indigo/30 text-brand-indigo hover:bg-brand-indigoSoft text-xs font-semibold transition"
                        >
                          Check Eligibility
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pro Tip Banner */}
          <div className="rounded-2xl bg-white border border-brand-border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-sm">
              <span className="w-8 h-8 rounded-full bg-brand-amberSoft text-brand-amberDark flex items-center justify-center shrink-0">
                💡
              </span>
              <p className="text-slate-600">
                <span className="font-semibold text-brand-amberDark">Pro Tip:</span>{" "}
                {completion.percentage < 100
                  ? `Complete your profile (${completion.percentage}% done) to unlock more scholarship opportunities!`
                  : "Your profile is 100% complete! Explore eligible scholarships and apply before deadlines close."}
              </p>
            </div>
            <Link
              to="/profile"
              className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-brand-indigo hover:bg-brand-indigoDark text-white text-xs font-semibold shadow-sm transition"
            >
              Update Profile <span>→</span>
            </Link>
          </div>
        </div>

        {/* Right 4 columns: Application Status + Recent Notifications */}
        <div className="lg:col-span-4 space-y-5">
          {/* Your Application Status */}
          <div className="bg-white rounded-2xl border border-brand-border p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-brand-ink flex items-center gap-2">
                <span className="text-brand-indigo">📊</span>
                <span>Your Application Status</span>
              </h2>
              <Link
                to="/applications"
                className="text-xs font-semibold text-brand-indigo hover:text-brand-indigoDark"
              >
                Track All →
              </Link>
            </div>

            {applications.length === 0 ? (
              <div className="rounded-xl bg-brand-bg border border-brand-border p-4 text-center space-y-2">
                <p className="text-xs text-slate-500">
                  You haven&apos;t submitted any applications yet.
                </p>
                <Link
                  to="/scholarships"
                  className="inline-block text-xs font-semibold text-brand-indigo hover:underline"
                >
                  Browse Eligible Scholarships →
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {applications.slice(0, 3).map((app) => {
                  const statusLabel =
                    app.status === "approved"
                      ? "Approved"
                      : app.status === "rejected"
                        ? "Rejected"
                        : "Pending Review";
                  const badgeText =
                    app.status === "approved"
                      ? "Success"
                      : app.status === "rejected"
                        ? "Closed"
                        : "In Progress";
                  const badgeStyle =
                    app.status === "approved"
                      ? "bg-emerald-50 text-emerald-700"
                      : app.status === "rejected"
                        ? "bg-rose-50 text-rose-700"
                        : "bg-brand-indigoSoft text-brand-indigo";

                  const appliedDate = app.appliedAt?.toDate
                    ? app.appliedAt.toDate().toLocaleDateString()
                    : app.appliedAtFormatted || "Recent";

                  return (
                    <div
                      key={app.id}
                      className="flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <StatusDot status={app.status} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-brand-ink">
                            {statusLabel}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {app.scholarshipTitle}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">
                            {appliedDate}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold ${badgeStyle}`}
                      >
                        {badgeText}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Notifications */}
          <div
            id="recent-notifications"
            className="bg-white rounded-2xl border border-brand-border p-5 shadow-sm space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-brand-ink flex items-center gap-2">
                <span className="text-brand-amber">🔔</span>
                <span>Recent Notifications</span>
              </h2>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs font-semibold text-brand-indigo hover:underline"
                >
                  Mark all read
                </button>
              ) : (
                <Link
                  to="/notifications"
                  className="text-xs font-semibold text-brand-indigo hover:text-brand-indigoDark"
                >
                  View All →
                </Link>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">
                No notifications yet.
              </p>
            ) : (
              <div className="space-y-3">
                {notifications.slice(0, 3).map((n) => (
                  <Link
                    key={n.id}
                    to={n.link}
                    onClick={() => handleReadSingle(n.id)}
                    className={`block rounded-xl p-3 border transition ${
                      n.unread
                        ? "bg-brand-indigoSoft/60 border-brand-indigo/20 hover:bg-brand-indigoSoft"
                        : "bg-brand-bg border-brand-border hover:bg-slate-100/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                            n.unread ? "bg-brand-indigo" : "bg-slate-300"
                          }`}
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-brand-ink">
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0 whitespace-nowrap">
                        {n.timeLabel}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
