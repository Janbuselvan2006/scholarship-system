import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { listApplications } from "../lib/db";
import { formatCurrency, STATUS_STYLES } from "../utils/constants";

function formatTimestamp(ts) {
  if (!ts) return "Just now";
  if (typeof ts.toDate === "function") return ts.toDate().toLocaleDateString();
  if (ts.seconds) return new Date(ts.seconds * 1000).toLocaleDateString();
  return new Date(ts).toLocaleDateString();
}

export default function MyApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadApplications() {
      try {
        const list = await listApplications({ studentId: user.uid });
        // Sort newest first in JS so no composite Firestore index is needed
        list.sort((a, b) => {
          const timeA = (a.submittedAt || a.appliedAt)?.seconds || 0;
          const timeB = (b.submittedAt || b.appliedAt)?.seconds || 0;
          return timeB - timeA;
        });
        setApplications(list);
      } finally {
        setLoading(false);
      }
    }

    loadApplications();
  }, [user.uid]);

  if (loading) return <p className="text-slate-500">Loading your applications...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Applications</h1>
          <p className="text-sm text-slate-500">Track submission and admin review status.</p>
        </div>
        <Link
          to="/scholarships"
          className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
        >
          Find More Scholarships
        </Link>
      </div>

      {applications.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
          You haven&apos;t submitted any applications yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const submittedTs = app.submittedAt || app.appliedAt;
            return (
              <div
                key={app.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {app.scholarshipTitle}
                    </h2>
                    <p className="text-sm text-slate-500">
                      Award: {formatCurrency(app.scholarshipAmount)} • Applied on{" "}
                      {formatTimestamp(submittedTs)}
                    </p>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold border capitalize ${
                      STATUS_STYLES[app.status] || STATUS_STYLES.pending
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                {/* Uploaded documents */}
                {app.documents?.length > 0 && (
                  <div className="text-sm">
                    <span className="font-medium text-slate-700">Uploaded Documents: </span>
                    <div className="inline-flex flex-wrap gap-3">
                      {app.documents.map((docItem, idx) => (
                        <a
                          key={idx}
                          href={docItem.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-indigo-600 hover:underline"
                        >
                          {docItem.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Admin decision remarks */}
                {app.adminRemarks && (
                  <div className="text-sm bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <span className="font-medium text-slate-800">Admin Remarks: </span>
                    <span className="text-slate-700">{app.adminRemarks}</span>
                  </div>
                )}

                {/* Status history timeline */}
                {app.history?.length > 0 && (
                  <div className="text-xs text-slate-500 pt-1 border-t border-slate-100 space-y-1">
                    <p className="font-medium text-slate-600">Status History</p>
                    <ul className="space-y-0.5">
                      {app.history.map((entry, idx) => (
                        <li key={idx}>
                          <span className="capitalize font-medium text-slate-700">
                            {entry.status}
                          </span>
                          {entry.note ? ` — ${entry.note}` : ""} ({formatTimestamp(entry.changedAt)})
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
