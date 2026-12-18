import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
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
  getRecommendedScholarships,
  isProfileComplete,
} from "../utils/eligibility";

export default function Scholarships() {
  const { user, profile, refreshProfile } = useAuth();
  const isStudent = Boolean(user && profile?.role === "student");

  const [scholarships, setScholarships] = useState([]);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  // Buddy4Study-style tabs & multi-filters
  const [activeTab, setActiveTab] = useState("All");
  const [search, setSearch] = useState(initialQuery);

  useEffect(() => {
    setSearch(searchParams.get("q") || "");
  }, [searchParams]);
  const [typeFilter, setTypeFilter] = useState("All");
  const [courseFilter, setCourseFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("All");
  const [maxIncomeFilter, setMaxIncomeFilter] = useState("");
  const [minMarksFilter, setMinMarksFilter] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState("All");
  const [onlyEligible, setOnlyEligible] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        const allScholarships = await getScholarships();
        setScholarships(allScholarships.filter((s) => s.isActive !== false));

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
    setMaxIncomeFilter("");
    setMinMarksFilter("");
    setDeadlineFilter("All");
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

  // Apply tabs + sidebar/dropdown filters
  const filtered = useMemo(() => {
    return scholarships
      .map((s) => ({
        scholarship: s,
        eligibility: isStudent ? checkEligibility(profile, s) : null,
      }))
      .filter(({ scholarship, eligibility }) => {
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
        if (stateFilter !== "All" && (scholarship.state || "All India") !== stateFilter) {
          return false;
        }
        if (courseFilter !== "All") {
          const courses = scholarship.eligibleCourses || ["All"];
          if (!courses.includes("All") && !courses.includes(courseFilter)) return false;
        }
        if (categoryFilter !== "All") {
          const cats = scholarship.eligibleCategories || ["All"];
          if (!cats.includes("All") && !cats.includes(categoryFilter)) return false;
        }
        if (onlyEligible && isStudent && !eligibility?.eligible) {
          return false;
        }
        if (maxIncomeFilter !== "" && Number(scholarship.maxIncome ?? 0) < Number(maxIncomeFilter)) {
          return false;
        }
        if (minMarksFilter !== "" && Number(scholarship.minMarks ?? 0) > Number(minMarksFilter)) {
          return false;
        }
        if (deadlineFilter !== "All") {
          if (deadlineFilter === "Always Open") {
            if (scholarship.statusTag !== "Always Open") return false;
          } else {
            if (!scholarship.deadline || scholarship.statusTag === "Always Open") return false;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const diffDays = Math.ceil((new Date(scholarship.deadline) - today) / (1000 * 60 * 60 * 24));
            if (deadlineFilter === "15" && (diffDays < 0 || diffDays > 15)) return false;
            if (deadlineFilter === "30" && (diffDays < 0 || diffDays > 30)) return false;
          }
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
    maxIncomeFilter,
    minMarksFilter,
    deadlineFilter,
    onlyEligible,
    search,
  ]);

  return (
    <div className="space-y-8">
      {/* Incomplete profile prompt for logged-in students */}
      {isStudent && !isProfileComplete(profile) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-amber-900">
            <span className="font-semibold">Complete your profile</span> (marks, family income,
            category, course) to unlock personalized eligibility checks and recommendations.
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
                Best-matched scholarships based on your marks ({profile.marks}%), income,{" "}
                {profile.category}, and {profile.course}.
              </p>
            </div>
            <Link to="/profile" className="text-xs font-semibold text-brand-indigo hover:underline">
              Edit Profile Criteria →
            </Link>
          </div>
          <div className="flex flex-col gap-3.5">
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
                    ? "bg-brand-indigo text-white"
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
            className="text-xs font-semibold text-brand-indigo hover:underline"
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

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Your Family Income (≤)
            </label>
            <input
              type="number"
              min="0"
              value={maxIncomeFilter}
              onChange={(e) => setMaxIncomeFilter(e.target.value)}
              placeholder="e.g. 500000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">
              Your Marks (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={minMarksFilter}
              onChange={(e) => setMinMarksFilter(e.target.value)}
              placeholder="e.g. 75"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Deadline</label>
            <select
              value={deadlineFilter}
              onChange={(e) => setDeadlineFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="All">Any Deadline</option>
              <option value="15">Closing within 15 days</option>
              <option value="30">Closing within 30 days</option>
              <option value="Always Open">Always Open</option>
            </select>
          </div>

          <div className="flex items-center h-10 sm:col-span-2 lg:col-span-2">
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
          <div className="space-y-3 animate-pulse">
            <div className="h-24 rounded-xl bg-white border border-brand-border" />
            <div className="h-24 rounded-xl bg-white border border-brand-border" />
            <div className="h-24 rounded-xl bg-white border border-brand-border" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-brand-border rounded-2xl p-10 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-full bg-brand-indigoSoft text-brand-indigo flex items-center justify-center text-xl">
              🔍
            </div>
            <h3 className="text-base font-bold text-brand-ink">No matching scholarships</h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto">
              Try adjusting your course, income, marks, or deadline filters to see more opportunities.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 rounded-xl bg-brand-indigo hover:bg-brand-indigoDark text-white text-xs font-semibold transition"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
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
