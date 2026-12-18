import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import BannerManager from "../components/BannerManager";
import FilterSidebar from "../components/FilterSidebar";
import HeroCarousel from "../components/HeroCarousel";
import ScholarshipCard from "../components/ScholarshipCard";
import { formatCurrency } from "../utils/constants";
import {
  subscribeBanners,
  subscribeScholarships,
  subscribeStudentApplications,
  toggleSavedScholarship,
} from "../utils/dataService";
import {
  checkEligibility,
  computeProfileMatchScore,
  extractScholarshipCriteria,
  getRecommendedScholarships,
  getStudentPercentage,
  isProfileComplete,
  isScholarshipActive,
} from "../utils/eligibility";

export default function Scholarships() {
  const { user, profile, refreshProfile } = useAuth();
  const isStudent = Boolean(user && profile?.role === "student");
  const isAdmin = Boolean(user && profile?.role === "admin");

  const [scholarships, setScholarships] = useState([]);
  const [banners, setBanners] = useState([]);
  const [showBannerEditor, setShowBannerEditor] = useState(false);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  // Buddy4Study-style tabs, sorting & filters
  const [activeTab, setActiveTab] = useState("All");
  const [sortBy, setSortBy] = useState("recent"); // "recent" | "deadline"
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [courseFilters, setCourseFilters] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [genderFilter, setGenderFilter] = useState("All");
  const [stateFilter, setStateFilter] = useState("All");
  const [onlyEligible, setOnlyEligible] = useState(false);

  // Real-time subscriptions so admin additions, edits, and deletions reflect immediately
  useEffect(() => {
    setLoading(true);
    const unsubScholarships = subscribeScholarships((all) => {
      setScholarships(all.filter(isScholarshipActive));
      setLoading(false);
    });
    const unsubBanners = subscribeBanners(setBanners);

    let unsubApps = () => {};
    if (user && profile?.role === "student") {
      unsubApps = subscribeStudentApplications(user.uid, (apps) => {
        setAppliedIds(new Set(apps.map((a) => a.scholarshipId)));
      });
    } else {
      setAppliedIds(new Set());
    }

    return () => {
      unsubScholarships();
      unsubBanners();
      unsubApps();
    };
  }, [user, profile?.role]);

  // Filter saved IDs to only scholarships that still exist (removes deleted ones)
  const activeScholarshipIds = useMemo(
    () => new Set(scholarships.map((s) => s.id)),
    [scholarships]
  );
  const savedIds = useMemo(
    () => (profile?.savedScholarships || []).filter((id) => activeScholarshipIds.has(id)),
    [profile?.savedScholarships, activeScholarshipIds]
  );

  // Clean banner links if linked scholarship was deleted
  const safeBanners = useMemo(
    () =>
      banners.map((b) =>
        b.scholarshipId && !activeScholarshipIds.has(b.scholarshipId)
          ? { ...b, scholarshipId: "" }
          : b
      ),
    [banners, activeScholarshipIds]
  );

  async function handleToggleSave(scholarshipId) {
    if (!user) return;
    await toggleSavedScholarship(user.uid, savedIds, scholarshipId);
    await refreshProfile();
  }

  function handleToggleCourse(course) {
    setCourseFilters((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course]
    );
  }

  function resetFilters() {
    setActiveTab("All");
    setSearch("");
    setTypeFilter("All");
    setCourseFilters([]);
    setCategoryFilter("All");
    setGenderFilter("All");
    setStateFilter("All");
    setOnlyEligible(false);
  }

  const profileComplete = isStudent && isProfileComplete(profile);

  const recommended = useMemo(() => {
    if (!isStudent) return [];
    return getRecommendedScholarships(profile, scholarships);
  }, [isStudent, profile, scholarships]);

  const topMatchId = recommended[0]?.scholarship?.id || null;

  // Profile-based match score computed for every scholarship when student profile is complete
  const evaluationMap = useMemo(() => {
    const map = new Map();
    if (!isStudent) return map;
    for (const s of scholarships) {
      const eligibility = checkEligibility(profile, s);
      const matchScore = profileComplete
        ? computeProfileMatchScore(profile, s, eligibility)
        : undefined;
      map.set(s.id, { eligibility, matchScore });
    }
    return map;
  }, [isStudent, profile, profileComplete, scholarships]);

  // Tab counts
  const liveCount = scholarships.filter((s) => (s.statusTag || "Live") === "Live").length;
  const upcomingCount = scholarships.filter((s) => s.statusTag === "Upcoming").length;
  const alwaysOpenCount = scholarships.filter((s) => s.statusTag === "Always Open").length;

  // Filtered + sorted scholarships
  const filtered = useMemo(() => {
    const list = scholarships
      .map((s) => ({
        scholarship: s,
        criteria: extractScholarshipCriteria(s),
        eligibility: evaluationMap.get(s.id)?.eligibility ?? null,
        matchScore: evaluationMap.get(s.id)?.matchScore,
      }))
      .filter(({ scholarship, criteria, eligibility }) => {
        if (activeTab === "Live" && (scholarship.statusTag || "Live") !== "Live") {
          return false;
        }
        if (activeTab === "Upcoming" && scholarship.statusTag !== "Upcoming") {
          return false;
        }
        if (activeTab === "Always Open" && scholarship.statusTag !== "Always Open") {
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
        if (genderFilter !== "All" && criteria.gender !== genderFilter) {
          return false;
        }
        if (courseFilters.length > 0) {
          const courses = criteria.eligibleCourses;
          const matchesAny =
            courses.includes("All") || courseFilters.some((c) => courses.includes(c));
          if (!matchesAny) return false;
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

    if (sortBy === "deadline") {
      return [...list].sort((a, b) =>
        (a.scholarship.deadline || "9999").localeCompare(b.scholarship.deadline || "9999")
      );
    }

    // When logged in as student with complete profile, sort eligible & highest match scores first
    if (profileComplete) {
      return [...list].sort((a, b) => {
        const eligibleDiff = Number(Boolean(b.eligibility?.eligible)) - Number(Boolean(a.eligibility?.eligible));
        if (eligibleDiff !== 0) return eligibleDiff;
        return (b.matchScore || 0) - (a.matchScore || 0);
      });
    }

    return list;
  }, [
    scholarships,
    evaluationMap,
    isStudent,
    profileComplete,
    activeTab,
    savedIds,
    typeFilter,
    stateFilter,
    genderFilter,
    courseFilters,
    categoryFilter,
    onlyEligible,
    search,
    sortBy,
  ]);

  const studentPct = getStudentPercentage(profile);

  return (
    <div className="space-y-8">
      {/* Buddy4Study-style Live Scholarships Carousel + Search */}
      <HeroCarousel
        slides={safeBanners}
        search={search}
        onSearchChange={setSearch}
        isAdmin={isAdmin}
        onManageBanners={() => setShowBannerEditor((prev) => !prev)}
      />

      {isAdmin && showBannerEditor && (
        <BannerManager
          slides={banners}
          scholarships={scholarships}
          onUpdated={setBanners}
          onClose={() => setShowBannerEditor(false)}
        />
      )}

      {/* Student Profile Status / Live Match Summary */}
      {isStudent && !profileComplete && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-amber-900">
            <span className="font-semibold">Complete your profile</span> (percentage, family
            income, category, course) to calculate personalized match scores on every scholarship.
          </div>
          <Link
            to="/profile"
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium"
          >
            Update Profile
          </Link>
        </div>
      )}

      {profileComplete && (
        <div className="bg-white border border-blue-200 rounded-xl p-4 shadow-sm flex items-center justify-between gap-4 flex-wrap">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-800">
              Scores Calculated From Your Profile
            </p>
            <p className="text-sm text-slate-700">
              <span className="font-semibold">{studentPct}%</span> Marks • Income{" "}
              <span className="font-semibold">{formatCurrency(profile.familyIncome)}</span> •{" "}
              <span className="font-semibold">{profile.category}</span> •{" "}
              <span className="font-semibold">{profile.course}</span> •{" "}
              <span>{profile.state || "All India"}</span> •{" "}
              <span>{profile.gender || "All"}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              {recommended.length} Eligible {recommended.length === 1 ? "Match" : "Matches"}
            </span>
            <Link
              to="/profile"
              className="px-3.5 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold"
            >
              Edit Profile
            </Link>
          </div>
        </div>
      )}

      {/* Buddy4Study 2-Column Discovery Dashboard (Left Filters + Main Grid) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <FilterSidebar
            courseFilters={courseFilters}
            onToggleCourse={handleToggleCourse}
            typeFilter={typeFilter}
            onTypeChange={setTypeFilter}
            categoryFilter={categoryFilter}
            onCategoryChange={setCategoryFilter}
            genderFilter={genderFilter}
            onGenderChange={setGenderFilter}
            stateFilter={stateFilter}
            onStateChange={setStateFilter}
            isStudent={isStudent}
            onlyEligible={onlyEligible}
            onToggleEligible={setOnlyEligible}
            onReset={resetFilters}
          />
        </div>

        <div className="lg:col-span-9 space-y-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              Scholarships for Indian Students
            </h1>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Category, Scholarship, or Provider"
              className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm"
            />
          </div>

          {/* 3 Big Status Tab Cards */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { id: "Live", label: "Live Scholarships", count: liveCount },
              { id: "Upcoming", label: "Upcoming Scholarships", count: upcomingCount },
              { id: "Always Open", label: "Always Open", count: alwaysOpenCount },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(activeTab === tab.id ? "All" : tab.id)}
                className={`rounded-xl p-3 text-center transition border ${
                  activeTab === tab.id
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white border-orange-500 shadow-sm"
                    : "bg-sky-50 text-blue-900 border-sky-100 hover:bg-sky-100"
                }`}
              >
                <span className="block text-xs font-semibold">{tab.label}</span>
                <span className="block text-lg font-extrabold mt-0.5">{tab.count}</span>
              </button>
            ))}
          </div>

          {/* Secondary Tabs + Sort Pills */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("All")}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  activeTab === "All"
                    ? "bg-blue-900 text-white border-blue-900"
                    : "bg-white text-slate-600 border-slate-300"
                }`}
              >
                All ({scholarships.length})
              </button>
              {isStudent && (
                <button
                  type="button"
                  onClick={() => setActiveTab("Saved")}
                  className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                    activeTab === "Saved"
                      ? "bg-amber-500 text-white border-amber-500"
                      : "bg-white text-slate-600 border-slate-300"
                  }`}
                >
                  Saved ({savedIds.length})
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSortBy("recent")}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  sortBy === "recent"
                    ? "bg-orange-500 text-white border-orange-500"
                    : "bg-white text-blue-800 border-blue-200"
                }`}
              >
                {profileComplete ? "Best Match" : "Recently Posted"}
              </button>
              <button
                type="button"
                onClick={() => setSortBy("deadline")}
                className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                  sortBy === "deadline"
                    ? "bg-orange-500 text-white border-orange-500"
                    : "bg-white text-blue-800 border-blue-200"
                }`}
              >
                Deadline Date
              </button>
            </div>
          </div>

          {/* Scholarship Cards Grid */}
          {loading ? (
            <p className="text-slate-500 text-sm">Loading scholarships...</p>
          ) : filtered.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
              No scholarships match your filters.{" "}
              <button
                type="button"
                onClick={resetFilters}
                className="text-blue-700 font-semibold underline"
              >
                Show all
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 pt-2">
              {filtered.map(({ scholarship, eligibility, matchScore }, idx) => {
                const isTopMatch =
                  (isStudent && topMatchId === scholarship.id) ||
                  (!isStudent && idx === 0);
                return (
                  <ScholarshipCard
                    key={scholarship.id}
                    scholarship={scholarship}
                    eligibility={eligibility}
                    matchScore={matchScore}
                    alreadyApplied={appliedIds.has(scholarship.id)}
                    isSaved={savedIds.includes(scholarship.id)}
                    onToggleSave={isStudent ? handleToggleSave : undefined}
                    isLoggedIn={isStudent}
                    highlighted={isTopMatch}
                    featured={
                      isTopMatch ||
                      (isStudent && Boolean(eligibility?.eligible) && (matchScore || 0) >= 75)
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
