import { Link } from "react-router-dom";
import { formatCurrency, getDeadlineBadge } from "../utils/constants";

/**
 * Horizontal rectangular scholarship card displaying the scholarship name,
 * expiry date, eligibility summary, and a light-green Apply Now action on the side.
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
  const deadlineBadge = getDeadlineBadge(scholarship.deadline, scholarship.statusTag);
  const expiryText =
    scholarship.statusTag === "Always Open"
      ? "Always Open (No Expiry)"
      : scholarship.deadline || "Open";

  return (
    <div className="w-full bg-white border border-brand-border hover:border-brand-indigo/40 rounded-lg px-5 py-4 shadow-sm hover:shadow-md transition flex flex-col md:flex-row md:items-center justify-between gap-4">
      {/* Left: Scholarship Name, Expiry & Key Details */}
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            to={`/scholarship/${scholarship.id}`}
            className="text-base sm:text-lg font-bold text-brand-ink hover:text-brand-indigo transition"
          >
            {scholarship.title}
          </Link>

          {scholarship.scholarshipType && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-brand-indigoSoft text-brand-indigo">
              {scholarship.scholarshipType}
            </span>
          )}

          {matchScore !== undefined && (
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-amberSoft text-brand-amberDark">
              {matchScore}% Match
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-600">
          <span>{scholarship.provider}</span>
          <span className="font-semibold text-brand-indigo">
            Award: {formatCurrency(scholarship.amount)}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="font-medium text-slate-700">Expiry: {expiryText}</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${deadlineBadge.style}`}
            >
              {deadlineBadge.label}
            </span>
          </span>
        </div>

        {isLoggedIn && eligibility && (
          <p
            className={`text-xs font-medium ${
              eligibility.eligible ? "text-emerald-700" : "text-rose-700"
            }`}
          >
            {eligibility.eligible
              ? "✓ You are eligible for this scholarship"
              : `✕ ${eligibility.reasons[0]}`}
          </p>
        )}
      </div>

      {/* Right Side: Save, View Details & Light-Green Apply Now */}
      <div className="shrink-0 flex items-center gap-2.5 flex-wrap sm:flex-nowrap">
        {onToggleSave && (
          <button
            type="button"
            onClick={() => onToggleSave(scholarship.id)}
            title={isSaved ? "Remove from saved" : "Save scholarship"}
            className={`px-3 py-2 rounded-lg border text-xs font-medium transition ${
              isSaved
                ? "bg-brand-amberSoft border-brand-amber/40 text-brand-amberDark"
                : "bg-white border-brand-border text-slate-600 hover:bg-brand-bg"
            }`}
          >
            {isSaved ? "★ Saved" : "☆ Save"}
          </button>
        )}

        <Link
          to={`/scholarship/${scholarship.id}`}
          className="px-3.5 py-2 rounded-lg border border-brand-border hover:bg-brand-indigoSoft text-brand-indigo text-xs sm:text-sm font-semibold transition"
        >
          View Details
        </Link>

        {!isLoggedIn ? (
          <Link
            to="/login"
            className="px-5 py-2 rounded-lg bg-green-200 hover:bg-green-300 text-green-950 border border-green-300 text-xs sm:text-sm font-semibold transition"
          >
            Apply Now
          </Link>
        ) : alreadyApplied ? (
          <span className="px-4 py-2 rounded-lg bg-green-100 text-green-800 border border-green-200 text-xs sm:text-sm font-semibold">
            Applied ✓
          </span>
        ) : eligibility?.eligible ? (
          <Link
            to={`/apply/${scholarship.id}`}
            className="px-5 py-2 rounded-lg bg-green-200 hover:bg-green-300 text-green-950 border border-green-300 text-xs sm:text-sm font-semibold transition"
          >
            Apply Now
          </Link>
        ) : eligibility?.profileIncomplete ? (
          <Link
            to="/profile"
            className="px-4 py-2 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-950 border border-amber-300 text-xs sm:text-sm font-semibold transition"
          >
            Complete Profile
          </Link>
        ) : (
          <button
            disabled
            className="px-4 py-2 rounded-lg bg-slate-200 text-slate-500 text-xs sm:text-sm font-semibold cursor-not-allowed"
          >
            Not Eligible
          </button>
        )}
      </div>
    </div>
  );
}
