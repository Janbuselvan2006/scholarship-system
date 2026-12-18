import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, getDeadlineBadge } from "../utils/constants";
import {
  getScholarshipById,
  hasAppliedToScholarship,
  toggleSavedScholarship,
} from "../utils/dataService";
import {
  checkEligibility,
  extractScholarshipCriteria,
  getScholarshipDocs,
  getStudentPercentage,
} from "../utils/eligibility";

/**
 * Buddy4Study-style Scholarship Details page with rule-by-rule eligibility check,
 * benefits, required documents checklist, and Apply CTA.
 */
export default function ScholarshipDetails() {
  const { scholarshipId } = useParams();
  const { user, profile, refreshProfile } = useAuth();

  const [scholarship, setScholarship] = useState(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const item = await getScholarshipById(scholarshipId);
        setScholarship(item);

        if (user && profile?.role === "student") {
          const applied = await hasAppliedToScholarship(user.uid, scholarshipId);
          setAlreadyApplied(applied);
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [scholarshipId, user, profile?.role]);

  if (loading) return <p className="text-slate-500">Loading scholarship details...</p>;

  if (!scholarship) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
        <p className="text-slate-700 mb-3">Scholarship not found.</p>
        <Link to="/scholarships" className="text-blue-700 font-semibold underline">
          Browse All Scholarships
        </Link>
      </div>
    );
  }

  const isStudent = user && profile?.role === "student";
  const eligibility = isStudent ? checkEligibility(profile, scholarship) : null;
  const criteria = extractScholarshipCriteria(scholarship);
  const requiredDocs = getScholarshipDocs(scholarship);
  const studentPct = getStudentPercentage(profile);
  const deadlineBadge = getDeadlineBadge(scholarship.deadline, scholarship.statusTag);
  const isSaved = (profile?.savedScholarships || []).includes(scholarship.id);

  async function handleSave() {
    if (!user) return;
    await toggleSavedScholarship(user.uid, profile?.savedScholarships || [], scholarship.id);
    await refreshProfile();
  }

  const criteriaRows = [
    {
      label: "Minimum Percentage",
      required:
        criteria.minPercentage !== "" ? `${criteria.minPercentage}% or above` : "Any",
      yours: isStudent ? `${studentPct || "—"}%` : "Login to check",
      passed: eligibility?.checks?.percentage,
    },
    {
      label: "Annual Family Income",
      required:
        criteria.maxIncome !== "" ? `Up to ${formatCurrency(criteria.maxIncome)}` : "Any",
      yours: isStudent ? formatCurrency(profile.familyIncome) : "Login to check",
      passed: eligibility?.checks?.familyIncome,
    },
    {
      label: "Category",
      required: criteria.eligibleCategories.join(", "),
      yours: isStudent ? profile.category || "—" : "Login to check",
      passed: eligibility?.checks?.category,
    },
    {
      label: "Course / Level",
      required: criteria.eligibleCourses.join(", "),
      yours: isStudent ? profile.course || "—" : "Login to check",
      passed: eligibility?.checks?.course,
    },
    {
      label: "State / Region",
      required: criteria.state,
      yours: isStudent ? profile.state || "All India" : "Login to check",
      passed: eligibility?.checks?.state,
    },
    {
      label: "Gender",
      required: criteria.gender,
      yours: isStudent ? profile.gender || "All" : "Login to check",
      passed: eligibility?.checks?.gender,
    },
    ...(criteria.requireDisability
      ? [
          {
            label: "Disability (PwD)",
            required: "Yes",
            yours: isStudent ? (profile.disability ? "Yes" : "No") : "Login to check",
            passed: eligibility?.checks?.disability,
          },
        ]
      : []),
    ...(criteria.requireFirstGen
      ? [
          {
            label: "First-Gen Learner",
            required: "Yes",
            yours: isStudent ? (profile.firstGenLearner ? "Yes" : "No") : "Login to check",
            passed: eligibility?.checks?.firstGenLearner,
          },
        ]
      : []),
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link to="/scholarships" className="text-sm text-blue-700 hover:underline font-medium">
        ← Back to All Scholarships
      </Link>

      {/* Header Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-3 py-1 rounded-full text-xs font-semibold ${deadlineBadge.style}`}>
              {deadlineBadge.label}
            </span>
            {scholarship.scholarshipType && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                {scholarship.scholarshipType}
              </span>
            )}
          </div>

          {isStudent && (
            <button
              onClick={handleSave}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                isSaved
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {isSaved ? "★ Saved" : "☆ Save Scholarship"}
            </button>
          )}
        </div>

        <div>
          <h1 className="text-2xl font-bold text-slate-900">{scholarship.title}</h1>
          <p className="text-sm text-slate-500 mt-1">Offered by {scholarship.provider}</p>
        </div>

        <p className="text-slate-700 text-sm leading-relaxed">{scholarship.description}</p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
            <p className="text-xs text-blue-700 font-medium">Scholarship Award</p>
            <p className="text-xl font-bold text-blue-950 mt-1">
              {formatCurrency(scholarship.amount)}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500 font-medium">Application Deadline</p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              {scholarship.statusTag === "Always Open" ? "Rolling / Open" : scholarship.deadline}
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
            <p className="text-xs text-slate-500 font-medium">Eligibility Region</p>
            <p className="text-lg font-bold text-slate-900 mt-1">
              {scholarship.state || "All India"}
            </p>
          </div>
        </div>
      </div>

      {/* Rule-by-rule Eligibility Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h2 className="text-lg font-bold text-slate-900">Eligibility Criteria</h2>
          {isStudent && (
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                eligibility.eligible
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {eligibility.eligible ? "You Are Eligible" : "Criteria Not Met"}
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {criteriaRows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-4 py-3 text-sm bg-white"
            >
              <div className="font-medium text-slate-800">{row.label}</div>
              <div className="text-slate-600">{row.required}</div>
              <div className="sm:text-right font-medium">
                {isStudent ? (
                  <span className={row.passed ? "text-emerald-700" : "text-rose-700"}>
                    {row.passed ? "✓" : "✕"} {row.yours}
                  </span>
                ) : (
                  <span className="text-slate-400">{row.yours}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Required Documents & Apply Footer */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900 mb-2">Documents Required</h2>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
            {(requiredDocs.length > 0
              ? requiredDocs
              : ["Latest Marksheet", "Income Certificate"]
            ).map((docName, idx) => (
              <li key={idx}>{docName}</li>
            ))}
          </ul>
        </div>

        <div className="shrink-0">
          {!user ? (
            <Link
              to="/login"
              className="inline-block px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition"
            >
              Login to Apply
            </Link>
          ) : profile?.role === "admin" ? (
            <Link
              to="/admin/scholarships"
              className="inline-block px-6 py-3 rounded-xl bg-slate-800 text-white font-semibold text-sm"
            >
              Manage in Admin
            </Link>
          ) : alreadyApplied ? (
            <Link
              to="/applications"
              className="inline-block px-6 py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm"
            >
              Already Applied — Track Status
            </Link>
          ) : eligibility?.eligible ? (
            <Link
              to={`/apply/${scholarship.id}`}
              className="inline-block px-6 py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition"
            >
              Apply Now →
            </Link>
          ) : (
            <Link
              to="/profile"
              className="inline-block px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition"
            >
              Update Profile to Qualify
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
