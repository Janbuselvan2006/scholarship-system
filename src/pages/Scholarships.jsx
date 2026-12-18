import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import ScholarshipCard from "../components/ScholarshipCard";
import {
  checkEligibility,
  getRecommendedScholarships,
  isProfileComplete,
} from "../utils/eligibility";

export default function Scholarships() {
  const { user, profile } = useAuth();

  const [scholarships, setScholarships] = useState([]);
  const [appliedIds, setAppliedIds] = useState(new Set());
  const [search, setSearch] = useState("");
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // Load all scholarships
        const scholSnap = await getDocs(collection(db, "scholarships"));
        const scholList = scholSnap.docs
          .map((d) => ({ id: d.id, ...d.data() }))
          .filter((s) => s.isActive !== false);

        // Load student's existing applications to prevent duplicates
        const appQuery = query(
          collection(db, "applications"),
          where("studentId", "==", user.uid)
        );
        const appSnap = await getDocs(appQuery);
        const ids = new Set(appSnap.docs.map((d) => d.data().scholarshipId));

        setScholarships(scholList);
        setAppliedIds(ids);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [user.uid]);

  // Personalized recommendations ranked by match score
  const recommended = useMemo(
    () => getRecommendedScholarships(profile, scholarships).slice(0, 3),
    [profile, scholarships]
  );

  // Lookup map so every card can show its match score if eligible
  const scoreMap = useMemo(() => {
    const map = new Map();
    for (const item of getRecommendedScholarships(profile, scholarships)) {
      map.set(item.scholarship.id, item.matchScore);
    }
    return map;
  }, [profile, scholarships]);

  // Filter scholarships by search text and optional "Eligible only" toggle
  const filtered = useMemo(() => {
    return scholarships
      .map((s) => ({
        scholarship: s,
        eligibility: checkEligibility(profile, s),
      }))
      .filter(({ scholarship, eligibility }) => {
        if (onlyEligible && !eligibility.eligible) return false;
        if (!search.trim()) return true;
        const term = search.toLowerCase();
        return (
          scholarship.title.toLowerCase().includes(term) ||
          scholarship.provider.toLowerCase().includes(term)
        );
      });
  }, [scholarships, profile, onlyEligible, search]);

  if (loading) {
    return <p className="text-slate-500">Loading scholarships...</p>;
  }

  return (
    <div className="space-y-8">
      {/* Prompt student to fill profile if eligibility fields are missing */}
      {!isProfileComplete(profile) && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-4 flex-wrap">
          <div className="text-sm text-amber-900">
            <span className="font-semibold">Complete your profile</span> (marks, family income,
            category, and course) to unlock instant eligibility checks and recommendations.
          </div>
          <Link
            to="/profile"
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium"
          >
            Update Profile
          </Link>
        </div>
      )}

      {/* Recommended Scholarships Section */}
      {recommended.length > 0 && (
        <section className="space-y-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Recommended for You</h2>
            <p className="text-sm text-slate-500">
              Top scholarships ranked by your marks, family income, category, and course.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {recommended.map(({ scholarship, eligibility, matchScore }) => (
              <ScholarshipCard
                key={scholarship.id}
                scholarship={scholarship}
                eligibility={eligibility}
                matchScore={matchScore}
                alreadyApplied={appliedIds.has(scholarship.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* All Scholarships Section */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-2xl font-bold text-slate-900">All Scholarships</h1>

          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title or provider..."
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            />
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 bg-white border border-slate-200 px-3 py-2 rounded-lg cursor-pointer">
              <input
                type="checkbox"
                checked={onlyEligible}
                onChange={(e) => setOnlyEligible(e.target.checked)}
              />
              Eligible only
            </label>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
            No scholarships match your current filter.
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
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
