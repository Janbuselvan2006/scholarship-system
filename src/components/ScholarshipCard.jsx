import { Link } from "react-router-dom";
import { formatCurrency, getDeadlineBadge } from "../utils/constants";
import { extractScholarshipCriteria } from "../utils/eligibility";

/**
 * Buddy4Study-inspired scholarship card:
 * - Green "Featured" pill + profile match score badge + yellow deadline urgency pill
 * - Orange gradient highlight for the top-matched eligible scholarship
 * - Award & Eligibility blocks + View Details / Apply / Save actions
 */
export default function ScholarshipCard({
  scholarship,
  eligibility,
  matchScore,
  alreadyApplied,
  isSaved,
  onToggleSave,
  isLoggedIn,
  highlighted = false,
  featured = false,
}) {
  const criteria = extractScholarshipCriteria(scholarship);
  const categories = criteria.eligibleCategories.join(", ");
  const courses = criteria.eligibleCourses.join(", ");
  const deadlineBadge = getDeadlineBadge(scholarship.deadline, scholarship.statusTag);

  return (
    <div
      className={`relative rounded-xl p-5 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4 border ${
        highlighted
          ? "bg-gradient-to-br from-orange-500 to-orange-600 text-white border-orange-500"
          : "bg-white text-slate-900 border-slate-200 hover:border-blue-300"
      }`}
    >
      {/* Floating green Best Match / Featured pill */}
      {(featured || (isLoggedIn && eligibility?.eligible && (matchScore ?? 0) >= 75)) && (
        <span className="absolute -top-2.5 left-4 px-2.5 py-0.5 rounded bg-emerald-600 text-white text-[11px] font-bold shadow-sm">
          {highlighted && isLoggedIn ? "Best Match" : "Featured"}
        </span>
      )}

      <div className="space-y-3 pt-1">
        {/* Top row: provider badge + score + deadline urgency pill */}
        <div className="flex items-start justify-between gap-2">
          <span
            className={`px-2 py-0.5 rounded text-[11px] font-bold truncate max-w-[140px] ${
              highlighted ? "bg-white text-orange-600" : "bg-blue-50 text-blue-800"
            }`}
            title={scholarship.provider}
          >
            {scholarship.provider}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {isLoggedIn && matchScore !== undefined && (
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                  highlighted
                    ? "bg-white/20 text-white border border-white/30"
                    : eligibility?.eligible
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-700"
                }`}
              >
                {matchScore}% Match
              </span>
            )}
            <span
              className={`px-2.5 py-0.5 rounded text-[11px] font-bold ${
                highlighted ? "bg-white text-slate-800" : "bg-amber-300 text-slate-900"
              }`}
            >
              {deadlineBadge.label}
            </span>
          </div>
        </div>

        {/* Title */}
        <Link
          to={`/scholarship/${scholarship.id}`}
          className={`text-base font-extrabold leading-snug block hover:underline break-words ${
            highlighted ? "text-white" : "text-slate-900"
          }`}
        >
          {scholarship.title}
        </Link>

        {/* Award section */}
        <div className="flex items-start gap-2 text-xs">
          <span className="text-base leading-none">🏆</span>
          <div>
            <span
              className={`font-semibold block ${
                highlighted ? "text-orange-100" : "text-slate-500"
              }`}
            >
              Award
            </span>
            <span
              className={`font-bold text-sm ${
                highlighted ? "text-white" : "text-slate-900"
              }`}
            >
              {formatCurrency(scholarship.amount)}
            </span>
          </div>
        </div>

        {/* Eligibility section */}
        <div className="flex items-start gap-2 text-xs">
          <span className="text-base leading-none">🎯</span>
          <div className="min-w-0">
            <span
              className={`font-semibold block ${
                highlighted ? "text-orange-100" : "text-slate-500"
              }`}
            >
              Eligibility
            </span>
            <p className={`break-words ${highlighted ? "text-white/95" : "text-slate-700"}`}>
              {criteria.minPercentage !== "" ? `${criteria.minPercentage}%+` : "Any"} marks •
              Income ≤ {criteria.maxIncome !== "" ? formatCurrency(criteria.maxIncome) : "Any"} •{" "}
              {courses} ({categories})
            </p>
          </div>
        </div>

        {/* Personalized eligibility status (shown when logged in as student) */}
        {isLoggedIn && eligibility && (
          <div
            className={`text-xs px-3 py-1.5 rounded-lg border ${
              highlighted
                ? "bg-white/15 border-white/30 text-white"
                : eligibility.eligible
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {eligibility.eligible ? (
              <span className="font-semibold">✓ You are eligible</span>
            ) : (
              <span>✕ {eligibility.reasons[0]}</span>
            )}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div
        className={`pt-3 border-t flex items-center gap-2 ${
          highlighted ? "border-white/20" : "border-slate-100"
        }`}
      >
        <Link
          to={`/scholarship/${scholarship.id}`}
          className={`flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition ${
            highlighted
              ? "border-white/40 text-white hover:bg-white/10"
              : "border-slate-300 text-slate-700 hover:bg-slate-50"
          }`}
        >
          View Details
        </Link>

        {!isLoggedIn ? (
          <Link
            to="/login"
            className={`flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              highlighted
                ? "bg-white text-orange-600 hover:bg-orange-50"
                : "bg-orange-500 hover:bg-orange-600 text-white"
            }`}
          >
            Apply
          </Link>
        ) : alreadyApplied ? (
          <span
            className={`flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
              highlighted ? "bg-white/20 text-white" : "bg-emerald-50 text-emerald-700"
            }`}
          >
            Applied ✓
          </span>
        ) : eligibility?.eligible ? (
          <Link
            to={`/apply/${scholarship.id}`}
            className={`flex-1 text-center px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
              highlighted
                ? "bg-white text-orange-600 hover:bg-orange-50"
                : "bg-orange-500 hover:bg-orange-600 text-white"
            }`}
          >
            Apply Now
          </Link>
        ) : eligibility?.profileIncomplete ? (
          <Link
            to="/profile"
            className="flex-1 text-center px-2.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
          >
            Complete Profile
          </Link>
        ) : (
          <button
            disabled
            className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-not-allowed ${
              highlighted ? "bg-white/20 text-white/70" : "bg-slate-200 text-slate-500"
            }`}
          >
            Not Eligible
          </button>
        )}

        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(scholarship.id)}
            title={isSaved ? "Remove from saved" : "Save scholarship"}
            className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold ${
              highlighted
                ? "border-white/40 text-white hover:bg-white/10"
                : isSaved
                  ? "bg-amber-50 border-amber-300 text-amber-800"
                  : "border-slate-200 text-slate-600 hover:bg-slate-50"
            }`}
          >
            {isSaved ? "★" : "☆"}
          </button>
        )}
      </div>
    </div>
  );
}
