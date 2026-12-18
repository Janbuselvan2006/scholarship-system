import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, STATUS_STYLES } from "../utils/constants";
import {
  subscribeScholarships,
  subscribeStudentApplications,
} from "../utils/dataService";

function formatTimestamp(ts, fallback) {
  if (!ts) return fallback || "Just now";
  if (typeof ts.toDate === "function") return ts.toDate().toLocaleDateString();
  if (ts.seconds) return new Date(ts.seconds * 1000).toLocaleDateString();
  return new Date(ts).toLocaleDateString();
}

function StatusStepper({ status }) {
  const upper = (status || "SUBMITTED").toUpperCase();
  const isApproved = upper === "APPROVED";
  const isRejected = upper === "REJECTED";
  const isFinal = isApproved || isRejected;

  return (
    <div className="flex items-center gap-2 text-xs pt-1">
      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
        1. Submitted ✓
      </span>
      <span className="h-0.5 flex-1 bg-slate-200" />
      <span
        className={`px-2.5 py-1 rounded-full font-semibold ${
          isFinal ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
        }`}
      >
        2. Under Review {isFinal ? "✓" : "•"}
      </span>
      <span className="h-0.5 flex-1 bg-slate-200" />
      <span
        className={`px-2.5 py-1 rounded-full font-semibold ${
          isApproved
            ? "bg-emerald-600 text-white"
            : isRejected
              ? "bg-rose-600 text-white"
              : "bg-slate-100 text-slate-500"
        }`}
      >
        3. {isApproved ? "Approved ✓" : isRejected ? "Rejected ✕" : "Decision"}
      </span>
    </div>
  );
}

export default function MyApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [scholarshipsLoaded, setScholarshipsLoaded] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubApps = subscribeStudentApplications(user.uid, (list) => {
      setApplications(list);
      setLoading(false);
    });
    const unsubSchols = subscribeScholarships((list) => {
      setScholarships(list);
      setScholarshipsLoaded(true);
    });

    return () => {
      unsubApps();
      unsubSchols();
    };
  }, [user.uid]);

  const activeScholarshipIds = useMemo(
    () => new Set(scholarships.map((s) => s.id)),
    [scholarships]
  );

  const stats = useMemo(() => {
    const submitted = applications.filter((a) =>
      ["SUBMITTED", "PENDING"].includes((a.status || "").toUpperCase())
    ).length;
    const approvedApps = applications.filter(
      (a) => (a.status || "").toUpperCase() === "APPROVED"
    );
    const approvedAmount = approvedApps.reduce(
      (sum, a) => sum + Number(a.scholarshipAmount || 0),
      0
    );
    return {
      total: applications.length,
      submitted,
      approved: approvedApps.length,
      approvedAmount,
    };
  }, [applications]);

  if (loading) return <p className="text-slate-500">Loading your applications...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500">
            Live tracking of submission status, uploaded documents, and admin decisions.
          </p>
        </div>
        <Link
          to="/scholarships"
          className="px-4 py-2 rounded-xl bg-blue-900 hover:bg-blue-950 text-white text-sm font-semibold"
        >
          Find More Scholarships
        </Link>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <span className="text-xs text-slate-500 font-medium">Total Applied</span>
          <p className="text-2xl font-extrabold text-slate-900 mt-1">{stats.total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <span className="text-xs text-slate-500 font-medium">Under Review</span>
          <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.submitted}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <span className="text-xs text-slate-500 font-medium">Approved</span>
          <p className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.approved}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <span className="text-xs text-slate-500 font-medium">Approved Award</span>
          <p className="text-2xl font-extrabold text-blue-900 mt-1">
            {formatCurrency(stats.approvedAmount)}
          </p>
        </div>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-slate-600 text-sm">You haven&apos;t submitted any applications yet.</p>
          <Link
            to="/scholarships"
            className="inline-block px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold"
          >
            Browse Eligible Scholarships
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const isScholarshipDeleted =
              scholarshipsLoaded && !activeScholarshipIds.has(app.scholarshipId);

            return (
              <div
                key={app.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900">
                        {app.scholarshipTitle}
                      </h2>
                      {isScholarshipDeleted && (
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">
                          Scholarship Removed by Admin
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Award:{" "}
                      <span className="font-semibold text-slate-800">
                        {formatCurrency(app.scholarshipAmount)}
                      </span>{" "}
                      • Applied on{" "}
                      {formatTimestamp(
                        app.submittedAt || app.appliedAt,
                        app.submittedAtFormatted || app.appliedAtFormatted
                      )}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border uppercase ${
                      STATUS_STYLES[app.status] || STATUS_STYLES.SUBMITTED
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                {/* Progress Stepper */}
                <StatusStepper status={app.status} />

                {/* Labeled Uploaded Documents */}
                {app.documents?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                      Submitted Documents
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {app.documents.map((docItem, idx) => (
                        <a
                          key={idx}
                          href={docItem.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 text-xs transition"
                        >
                          {docItem.docType && (
                            <span className="font-semibold text-slate-800">
                              {docItem.docType}:
                            </span>
                          )}
                          <span className="text-blue-700 font-medium">{docItem.name} ↗</span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {app.adminRemarks && (
                  <div className="text-sm bg-blue-50 border border-blue-100 rounded-xl p-3">
                    <span className="font-semibold text-blue-900">Admin Remarks: </span>
                    <span className="text-blue-800">{app.adminRemarks}</span>
                  </div>
                )}

                {app.history?.length > 0 && (
                  <div className="text-xs text-slate-500 pt-2 border-t border-slate-100 space-y-1">
                    <p className="font-semibold text-slate-600">Status Timeline</p>
                    <ul className="space-y-0.5">
                      {app.history.map((entry, idx) => (
                        <li key={idx}>
                          <span className="uppercase font-semibold text-slate-700">
                            {entry.status}
                          </span>
                          {entry.note ? ` — ${entry.note}` : ""} (
                          {formatTimestamp(entry.changedAt)})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
