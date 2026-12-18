import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, getDeadlineBadge } from "../utils/constants";
import {
  hasAppliedToScholarship,
  subscribeScholarshipById,
  toggleSavedScholarship,
} from "../utils/dataService";
import {
  checkEligibility,
  computeProfileMatchScore,
  extractScholarshipCriteria,
  getScholarshipDocs,
  getStudentPercentage,
} from "../utils/eligibility";

/**
 * Buddy4Study-style Scholarship Details page with real-time updates:
 * - About the Program
 * - Eligibility Criteria (bullets + live student profile check)
 * - Benefits
 * - Documents Required
 * - How can you apply? + Apply Now CTA
 */
export default function ScholarshipDetails() {
  const { scholarshipId } = useParams();
  const { user, profile, refreshProfile } = useAuth();

  const [scholarship, setScholarship] = useState(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeScholarshipById(scholarshipId, (item) => {
      setScholarship(item);
      setLoading(false);
    });

    if (user && profile?.role === "student") {
      hasAppliedToScholarship(user.uid, scholarshipId).then(setAlreadyApplied);
    }

    return () => unsubscribe();
  }, [scholarshipId, user, profile?.role]);

  if (loading) return <p className="text-slate-500">Loading scholarship details...</p>;

  if (!scholarship) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
        <p className="text-slate-700 font-medium">
          This scholarship was not found or has been removed by an admin.
        </p>
        <Link to="/scholarships" className="inline-block text-blue-700 font-semibold underline">
          Browse All Scholarships
        </Link>
      </div>
    );
  }

  const isStudent = user && profile?.role === "student";
  const eligibility = isStudent ? checkEligibility(profile, scholarship) : null;
  const matchScore = isStudent
    ? computeProfileMatchScore(profile, scholarship, eligibility)
    : undefined;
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
      label: "Minimum Marks",
      required:
        criteria.minPercentage !== ""
          ? `${criteria.minPercentage}% or above in previous qualifying exam`
          : "No minimum percentage",
      yours: isStudent ? (studentPct !== "" ? `${studentPct}%` : "—") : "Login to check",
      passed: eligibility?.checks?.percentage,
    },
    {
      label: "Annual Family Income",
      required:
        criteria.maxIncome !== ""
          ? `Up to ${formatCurrency(criteria.maxIncome)} from all sources`
          : "No income limit",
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
      label: "Gender / Identity",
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

  const renderApplyButton = (extraClass = "") => {
    if (!user) {
      return (
        <Link
          to="/login"
          className={`inline-block px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition ${extraClass}`}
        >
          Login to Apply
        </Link>
      );
    }
    if (profile?.role === "admin") {
      return (
        <Link
          to="/admin/scholarships"
          className={`inline-block px-6 py-2.5 rounded-xl bg-slate-800 text-white font-semibold text-sm ${extraClass}`}
        >
          Manage in Admin
        </Link>
      );
    }
    if (alreadyApplied) {
      return (
        <Link
          to="/applications"
          className={`inline-block px-6 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold text-sm ${extraClass}`}
        >
          Already Applied — Track Status
        </Link>
      );
    }
    if (eligibility?.eligible) {
      return (
        <Link
          to={`/apply/${scholarship.id}`}
          className={`inline-block px-6 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-semibold text-sm transition ${extraClass}`}
        >
          Apply Now →
        </Link>
      );
    }
    return (
      <Link
        to="/profile"
        className={`inline-block px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-sm transition ${extraClass}`}
      >
        Update Profile to Qualify
      </Link>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link to="/scholarships" className="text-sm text-blue-700 hover:underline font-medium">
        ← Back to All Scholarships
      </Link>

      {/* Top Banner Card */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-6 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-300 text-slate-900">
              {deadlineBadge.label}
            </span>
            {scholarship.scholarshipType && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/15 text-white">
                {scholarship.scholarshipType}
              </span>
            )}
            {isStudent && matchScore !== undefined && (
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500 text-white">
                {matchScore}% Profile Match
              </span>
            )}
          </div>

          {isStudent && (
            <button
              onClick={handleSave}
              className="px-3 py-1.5 rounded-lg border border-white/30 bg-white/10 hover:bg-white/20 text-xs font-semibold"
            >
              {isSaved ? "★ Saved" : "☆ Save Scholarship"}
            </button>
          )}
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{scholarship.title}</h1>
          <p className="text-sm text-blue-100 mt-1">
            Offered by <span className="font-semibold text-white">{scholarship.provider}</span> •{" "}
            {criteria.state}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/15">
          <div className="flex flex-wrap gap-6 text-sm">
            <div>
              <span className="text-blue-200 text-xs block">Award</span>
              <span className="font-bold text-lg">{formatCurrency(scholarship.amount)}</span>
            </div>
            <div>
              <span className="text-blue-200 text-xs block">Deadline</span>
              <span className="font-semibold">
                {scholarship.statusTag === "Always Open" ? "Always Open" : scholarship.deadline}
              </span>
            </div>
          </div>
          {renderApplyButton()}
        </div>
      </div>

      {/* Section Jump Bar */}
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-2.5 flex items-center gap-4 overflow-x-auto text-xs font-semibold text-blue-900">
        <a href="#about" className="hover:text-orange-500 shrink-0">
          About the Program
        </a>
        <a href="#eligibility" className="hover:text-orange-500 shrink-0">
          Eligibility Criteria
        </a>
        <a href="#benefits" className="hover:text-orange-500 shrink-0">
          Benefits
        </a>
        <a href="#documents" className="hover:text-orange-500 shrink-0">
          Documents Required
        </a>
        <a href="#how-to-apply" className="hover:text-orange-500 shrink-0">
          How to Apply
        </a>
      </div>

      {/* 1. About the Program */}
      <section
        id="about"
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3"
      >
        <h2 className="text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">
          About the Program
        </h2>
        <p className="text-slate-700 text-sm leading-relaxed">{scholarship.description}</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs">
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <span className="text-slate-500 block">Provider</span>
            <span className="font-semibold text-slate-900">{scholarship.provider}</span>
          </div>
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <span className="text-slate-500 block">Program Type</span>
            <span className="font-semibold text-slate-900">
              {scholarship.scholarshipType || "Scholarship"}
            </span>
          </div>
          <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
            <span className="text-slate-500 block">Target Region</span>
            <span className="font-semibold text-slate-900">{criteria.state}</span>
          </div>
        </div>
      </section>

      {/* 2. Eligibility Criteria */}
      <section
        id="eligibility"
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 pb-2">
          <h2 className="text-lg font-bold text-blue-900">Eligibility Criteria</h2>
          {isStudent && (
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                eligibility.eligible
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              {eligibility.eligible ? "✓ You Meet All Criteria" : "Criteria Not Met"}
            </span>
          )}
        </div>

        <ul className="list-disc list-inside text-sm text-slate-700 space-y-1.5">
          {criteriaRows.map((row) => (
            <li key={row.label}>
              <span className="font-semibold">{row.label}:</span> {row.required}
            </li>
          ))}
        </ul>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {criteriaRows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-1 sm:grid-cols-3 gap-2 px-4 py-2.5 text-sm bg-white"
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
      </section>

      {/* 3. Benefits */}
      <section
        id="benefits"
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3"
      >
        <h2 className="text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">
          Benefits
        </h2>
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-4">
          <p className="text-xs text-blue-700 font-semibold uppercase tracking-wide">
            Scholarship Award
          </p>
          <p className="text-2xl font-extrabold text-blue-950 mt-0.5">
            Up to {formatCurrency(scholarship.amount)}
          </p>
        </div>
        <ul className="list-disc list-inside text-sm text-slate-700 space-y-1">
          <li>Direct financial support toward tuition, admission, and examination fees.</li>
          <li>Covers essential academic expenses including books and study materials.</li>
          <li>Transparent online application and status tracking through ScholarMatch.</li>
        </ul>
      </section>

      {/* 4. Documents Required */}
      <section
        id="documents"
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3"
      >
        <h2 className="text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">
          Documents Required
        </h2>
        <ul className="list-disc list-inside text-sm text-slate-700 space-y-1.5">
          {requiredDocs.map((docName, idx) => (
            <li key={idx}>{docName}</li>
          ))}
        </ul>
      </section>

      {/* 5. How can you apply? */}
      <section
        id="how-to-apply"
        className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
      >
        <h2 className="text-lg font-bold text-blue-900 border-b border-slate-100 pb-2">
          How can you apply?
        </h2>
        <ol className="list-decimal list-inside text-sm text-slate-700 space-y-1.5">
          <li>Click the &ldquo;Apply Now&rdquo; button below to start your application.</li>
          <li>Sign in or register as a student and ensure your profile details are complete.</li>
          <li>Upload scanned copies of all required documents (PDF, JPG, or PNG).</li>
          <li>Review your details and click Submit, then track approval under My Applications.</li>
        </ol>
        <div className="pt-2">{renderApplyButton()}</div>
      </section>
    </div>
  );
}
