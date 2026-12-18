import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ScholarshipCard from "../components/ScholarshipCard";
import {
  CATEGORIES,
  COURSES,
  SCHOLARSHIP_TYPES,
  STATES,
} from "../utils/constants";
import {
  getScholarships,
  getStudentApplications,
  toggleSavedScholarship,
} from "../utils/dataService";
import {
  checkEligibility,
  extractScholarshipCriteria,
  getRecommendedScholarships,
  getStudentPercentage,
  isProfileComplete,
  isScholarshipActive,
} from "../utils/eligibility";

export default function Scholarships() {
  const { user, profile, refreshProfile } = useAuth();
  const isStudent = Boolean(user && profile?.role === "student");

  const [scholarships, setScholarships] = useState([]);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  // Buddy4Study-style tabs & multi-filters
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [courseFilter, setCourseFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("All");
  const [onlyEligible, setOnlyEligible] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const allScholarships = await getScholarships();
        setScholarships(allScholarships.filter(isScholarshipActive));

        if (user && profile?.role === "student") {
          const apps = await getStudentApplications(user.uid);
          setAppliedIds(new Set(apps.map((a) => a.scholarshipId)));
        }
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [user, profile?.role]);

  const savedIds = profile?.savedScholarships || [];

  async function handleToggleSave(scholarshipId) {
    if (!user) return;
    await toggleSavedScholarship(user.uid, savedIds, scholarshipId);
    await refreshProfile();
  }

  function resetFilters() {
    setActiveTab("All");
    setSearch("");
    setTypeFilter("All");
    setCourseFilter("All");
    setCategoryFilter("All");
    setStateFilter("All");
    setOnlyEligible(false);
  }

  const recommended = useMemo(() => {
    if (!isStudent) return [];
    return getRecommendedScholarships(profile, scholarships).slice(0, 3);
  }, [isStudent, profile, scholarships]);

  const scoreMap = useMemo(() => {
    const map = new Map();
    if (!isStudent) return map;
    for (const item of getRecommendedScholarships(profile, scholarships)) {
      map.set(item.scholarship.id, item.matchScore);
    }
    return map;
  }, [isStudent, profile, scholarships]);

  // Apply tabs + filter bar criteria
  const filtered = useMemo(() => {
    return scholarships
      .map((s) => ({
        scholarship: s,
        criteria: extractScholarshipCriteria(s),
        eligibility: isStudent ? checkEligibility(profile, s) : null,
      }))
      .filter(({ scholarship, criteria, eligibility }) => {
        if (activeTab === "Live" && (scholarship.statusTag || "Live") !== "Live") {
          return false;
        }
        if (activeTab === "Always Open" && scholarship.statusTag !== "Always Open") {
          return false;
        }
        if (activeTab === "Upcoming" && scholarship.statusTag !== "Upcoming") {
          return false;
        }
        if (activeTab === "Saved" && !savedIds.includes(scholarship.id)) {
          return false;
        }
        if (typeFilter !== "All" && scholarship.scholarshipType !== typeFilter) {
          return false;
        }
        if (stateFilter !== "All" && criteria.state !== stateFilter) {
          return false;
        }
        if (courseFilter !== "All") {
          const courses = criteria.eligibleCourses;
          if (!courses.includes("All") && !courses.includes(courseFilter)) return false;
        }
        if (categoryFilter !== "All") {
          const cats = criteria.eligibleCategories;
          if (!cats.includes("All") && !cats.includes(categoryFilter)) return false;
        }
        if (onlyEligible && isStudent && !eligibility?.eligible) {
          return false;
        }
        if (search.trim()) {
          const term = search.toLowerCase();
          return (
            scholarship.title.toLowerCase().includes(term) ||
            scholarship.provider.toLowerCase().includes(term)
          );
        }
        return true;
      });
  }, [
    scholarships,
    isStudent,
    profile,
    activeTab,
    savedIds,
    typeFilter,
    stateFilter,
    courseFilter,
    categoryFilter,
    onlyEligible,
    search,
  ]);

  const liveCount = scholarships.filter((s) => (s.statusTag || "Live") === "Live").length;

  return (
    <div className="space-y-8">
      {/* Buddy4Study-inspired Hero Banner */}
      <section className="bg-gradient-to-r from-blue-900 via-blue-800 to-indigo-900 rounded-2xl p-6 sm:p-8 text-white shadow-md">
        <div className="max-w-3xl space-y-4">
          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-orange-500 text-white">
            ScholarMatch Portal • Powered by Instant Eligibility Check
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
            Find Government, CSR & Merit Scholarships Tailored to Your Profile
          </h1>
          <p className="text-blue-100 text-sm sm:text-base">
            Filter by course, category, state, and deadline—or sign in to match scholarships by
            percentage and family income automatically.
          </p>

          {/* Search + Quick CTA */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scholarships by name or provider..."
              className="flex-1 rounded-xl px-4 py-2.5 text-sm text-slate-900 bg-white focus:outline-none"
            />
            {isStudent ? (
              <Link
                to="/profile"
                className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold text-center transition"
              >
                Update Eligibility Profile
              </Link>
            ) : (
              <Link
                to="/login"
                className="px-5 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold text-center transition"
              >
                Login & Check Eligibility
              </Link>
            )}
          </div>

          {/* Quick Trust Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-blue-700/60 text-xs">
            <div>
              <span className="text-lg font-bold block">{scholarships.length}</span>
              <span className="text-blue-200">Active Scholarships</span>
            </div>
            <div>
              <span className="text-lg font-bold block">{liveCount}</span>
              <span className="text-blue-200">Live Forms Open</span>
            </div>
            <div>
              <span className="text-lg font-bold block">Rule Engine</span>
              <span className="text-blue-200">Instant Matching</span>
            </div>
            <div>
              <span className="text-lg font-bold block">100% Online</span>
              <span className="text-blue-200">Upload & Tracking</span>
            </div>
          </div>
        </div>
      </section>

      {/* Incomplete profile prompt for logged-in students */}
      {isStudent && !isProfileComplete(profile) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-amber-900">
            <span className="font-semibold">Complete your profile</span> (percentage, family
            income, category, course) to unlock personalized eligibility checks and recommendations.
          </div>
          <Link
            to="/profile"
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium"
          >
            Update Profile
          </Link>
        </div>
      )}

      {/* Recommended for You Section */}
      {isStudent && recommended.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Recommended for You</h2>
              <p className="text-sm text-slate-500">
                Best-matched scholarships based on your percentage ({getStudentPercentage(profile)}%),
                income, {profile.category}, and {profile.course}.
              </p>
            </div>
            <Link to="/profile" className="text-xs font-semibold text-blue-700 hover:underline">
              Edit Profile Criteria →
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recommended.map(({ scholarship, eligibility, matchScore }) => (
              <ScholarshipCard
                key={scholarship.id}
                scholarship={scholarship}
                eligibility={eligibility}
                matchScore={matchScore}
                alreadyApplied={appliedIds.has(scholarship.id)}
                isSaved={savedIds.includes(scholarship.id)}
                onToggleSave={handleToggleSave}
                isLoggedIn={isStudent}
              />
            ))}
          </div>
        </section>
      )}

      {/* Status Tabs + Multi-Filter Section */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2 flex-wrap">
            {[
              { id: "All", label: "All Scholarships" },
              { id: "Live", label: "Live Applications" },
              { id: "Always Open", label: "Always Open" },
              { id: "Upcoming", label: "Upcoming" },
              ...(isStudent ? [{ id: "Saved", label: `Saved (${savedIds.length})` }] : []),
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                  activeTab === tab.id
                    ? "bg-blue-900 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-blue-700 hover:underline"
          >
            Reset All Filters
          </button>
        </div>

        {/* Buddy4Study-style Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Scholarship Type
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">All Types</option>
              {SCHOLARSHIP_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Course / Class
            </label>
            <select
              value={courseFilter}
              onChange={(e) => setCourseFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">All Courses</option>
              {COURSES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">State</label>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">Any State</option>
              {STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center h-10">
            {isStudent ? (
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyEligible}
                  onChange={(e) => setOnlyEligible(e.target.checked)}
                />
                Eligible for me only
              </label>
            ) : (
              <span className="text-xs text-slate-500">
                Showing {filtered.length} scholarships
              </span>
            )}
          </div>
        </div>

        {/* Scholarship Grid */}
        {loading ? (
          <p className="text-slate-500">Loading scholarships...</p>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
            No scholarships match your filters. Try resetting filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filtered.map(({ scholarship, eligibility }) => (
              <ScholarshipCard
                key={scholarship.id}
                scholarship={scholarship}
                eligibility={eligibility}
                matchScore={scoreMap.get(scholarship.id)}
                alreadyApplied={appliedIds.has(scholarship.id)}
                isSaved={savedIds.includes(scholarship.id)}
                onToggleSave={isStudent ? handleToggleSave : undefined}
                isLoggedIn={isStudent}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
