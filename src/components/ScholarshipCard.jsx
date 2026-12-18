import { Link } from "react-router-dom";
import { formatCurrency } from "../utils/constants";
import { extractScholarshipCriteria } from "../utils/eligibility";

/**
 * Displays a single scholarship with eligibility status, optional match score, and Apply button.
 */
export default function ScholarshipCard({
  scholarship,
  eligibility,
  matchScore,
  alreadyApplied,
}) {
  const criteria = extractScholarshipCriteria(scholarship);
  const categories = criteria.eligibleCategories.join(", ");
  const courses = criteria.eligibleCourses.join(", ");

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4">
      <div className="space-y-3">
        {/* Header with title and optional recommendation badge */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{scholarship.title}</h3>
            <p className="text-sm text-slate-500">{scholarship.provider}</p>
          </div>

          {matchScore !== undefined && (
            <span className="shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-700">
              {matchScore}% Match
            </span>
          )}
        </div>

        <p className="text-sm text-slate-600 line-clamp-3">{scholarship.description}</p>

        {/* Key criteria grid */}
        <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
          <div>
            <span className="text-slate-500">Award:</span>{" "}
            <span className="font-semibold text-slate-800">
              {formatCurrency(scholarship.amount)}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Deadline:</span>{" "}
            <span className="font-semibold text-slate-800">{scholarship.deadline || "Open"}</span>
          </div>
          <div>
            <span className="text-slate-500">Min Percentage:</span>{" "}
            <span className="font-semibold text-slate-800">
              {criteria.minPercentage !== "" ? `${criteria.minPercentage}%` : "Any"}
            </span>
          </div>
          <div>
            <span className="text-slate-500">Max Income:</span>{" "}
            <span className="font-semibold text-slate-800">
              {criteria.maxIncome !== "" ? formatCurrency(criteria.maxIncome) : "Any"}
            </span>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500">Categories:</span>{" "}
            <span className="font-medium text-slate-800">{categories}</span>
          </div>
          <div className="col-span-2">
            <span className="text-slate-500">Courses:</span>{" "}
            <span className="font-medium text-slate-800">{courses}</span>
          </div>
          {criteria.eligibleStates.length > 0 && (
            <div className="col-span-2">
              <span className="text-slate-500">States:</span>{" "}
              <span className="font-medium text-slate-800">
                {criteria.eligibleStates.join(", ")}
              </span>
            </div>
          )}
          {(criteria.requireDisability || criteria.requireFirstGen) && (
            <div className="col-span-2 flex flex-wrap gap-1.5 pt-1">
              {criteria.requireDisability && (
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                  PwD Only
                </span>
              )}
              {criteria.requireFirstGen && (
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-medium">
                  First-Gen Learner
                </span>
              )}
            </div>
          )}
        </div>

        {/* Eligibility check feedback */}
        {eligibility && (
          <div
            className={`text-xs p-3 rounded-lg border ${
              eligibility.eligible
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {eligibility.eligible ? (
              <p className="font-semibold">Eligible: You meet all criteria.</p>
            ) : (
              <div className="space-y-1">
                <p className="font-semibold">Not Eligible:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {eligibility.reasons.map((reason, idx) => (
                    <li key={idx}>{reason}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Action footer */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
        {alreadyApplied ? (
          <span className="text-sm font-medium text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg">
            Already Applied
          </span>
        ) : eligibility?.eligible ? (
          <Link
            to={`/apply/${scholarship.id}`}
            className="w-full text-center px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium transition"
          >
            Apply Now
          </Link>
        ) : eligibility?.profileIncomplete ? (
          <Link
            to="/profile"
            className="w-full text-center px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-sm font-medium transition"
          >
            Complete Profile to Check
          </Link>
        ) : (
          <button
            disabled
            className="w-full px-4 py-2 rounded-lg bg-slate-200 text-slate-500 text-sm font-medium cursor-not-allowed"
          >
            Not Eligible
          </button>
        )}
      </div>
    </div>
  );
}
