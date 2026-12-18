import { Link } from "react-router-dom";
import { formatCurrency, getDeadlineBadge } from "../utils/constants";
import { extractScholarshipCriteria } from "../utils/eligibility";

/**
 * Buddy4Study-inspired scholarship card with urgency tag, bookmark button,
 * award/eligibility summary, and View Details / Apply actions.
 */
export default function ScholarshipCard({
  scholarship,
  eligibility,
  matchScore,
  alreadyApplied,
  isSaved,
  onToggleSave,
  isLoggedIn,
}) {
  const criteria = extractScholarshipCriteria(scholarship);
  const categories = criteria.eligibleCategories.join(", ");
  const courses = criteria.eligibleCourses.join(", ");
  const deadlineBadge = getDeadlineBadge(scholarship.deadline, scholarship.statusTag);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Top badges + Save button */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${deadlineBadge.style}`}
            >
              {deadlineBadge.label}
            </span>
            {scholarship.scholarshipType && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                {scholarship.scholarshipType}
              </span>
            )}
            {matchScore !== undefined && (
              <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-800">
                {matchScore}% Match
              </span>
            )}
          </div>

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(scholarship.id)}
              title={isSaved ? "Remove from saved" : "Save scholarship"}
              className={`text-xs px-2.5 py-1 rounded-lg border font-medium transition ${
                isSaved
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {isSaved ? "★ Saved" : "☆ Save"}
            </button>
          )}
        </div>

        {/* Title & provider */}
        <div>
          <Link
            to={`/scholarship/${scholarship.id}`}
            className="text-lg font-bold text-slate-900 hover:text-blue-700 transition block"
          >
            {scholarship.title}
          </Link>
          <p className="text-xs text-slate-500 mt-0.5">
            {scholarship.provider} • {criteria.state}
          </p>
        </div>

        {/* Award & Eligibility two-column highlight */}
        <div className="grid grid-cols-2 gap-2.5 bg-slate-50 p-3 rounded-lg border border-slate-100 text-xs">
          <div>
            <span className="text-slate-500 block">Award</span>
            <span className="font-bold text-blue-900 text-sm">
              {formatCurrency(scholarship.amount)}
            </span>
          </div>
          <div>
            <span className="text-slate-500 block">Eligibility</span>
            <span className="font-semibold text-slate-800">
              {criteria.minPercentage !== "" ? `${criteria.minPercentage}%+` : "Any"} • ≤{" "}
              {criteria.maxIncome !== "" ? formatCurrency(criteria.maxIncome) : "Any"}
            </span>
          </div>
          <div className="col-span-2 text-slate-600 truncate">
            <span className="text-slate-500">Courses:</span> {courses} •{" "}
            <span className="text-slate-500">Category:</span> {categories}
          </div>
        </div>

        {/* Personalized eligibility status (shown when logged in as student) */}
        {isLoggedIn && eligibility && (
          <div
            className={`text-xs px-3 py-2 rounded-lg border ${
              eligibility.eligible
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {eligibility.eligible ? (
              <span className="font-semibold">✓ You are eligible for this scholarship</span>
            ) : (
              <span>✕ {eligibility.reasons[0]}</span>
            )}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="pt-3 border-t border-slate-100 flex items-center gap-2">
        <Link
          to={`/scholarship/${scholarship.id}`}
          className="flex-1 text-center px-3 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition"
        >
          View Details
        </Link>

        {!isLoggedIn ? (
          <Link
            to="/login"
            className="flex-1 text-center px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition"
          >
            Login to Apply
          </Link>
        ) : alreadyApplied ? (
          <span className="flex-1 text-center px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold">
            Applied ✓
          </span>
        ) : eligibility?.eligible ? (
          <Link
            to={`/apply/${scholarship.id}`}
            className="flex-1 text-center px-3 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold transition"
          >
            Apply Now
          </Link>
        ) : eligibility?.profileIncomplete ? (
          <Link
            to="/profile"
            className="flex-1 text-center px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold transition"
          >
            Complete Profile
          </Link>
        ) : (
          <button
            disabled
            className="flex-1 px-3 py-2 rounded-lg bg-slate-200 text-slate-500 text-xs font-semibold cursor-not-allowed"
          >
            Not Eligible
          </button>
        )}
      </div>
    </div>
  );
}
