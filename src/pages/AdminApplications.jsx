import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, STATUS_STYLES } from "../utils/constants";
import {
  deleteApplication,
  reviewApplication,
  subscribeAllApplications,
  subscribeScholarships,
} from "../utils/dataService";

export default function AdminApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [scholarships, setScholarships] = useState([]);
  const [scholarshipsLoaded, setScholarshipsLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [remarksMap, setRemarksMap] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const unsubApps = subscribeAllApplications((list) => {
      setApplications(list);
      setRemarksMap((prev) => {
        const next = { ...prev };
        for (const app of list) {
          if (next[app.id] === undefined) {
            next[app.id] = app.adminRemarks || "";
          }
        }
        return next;
      });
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
  }, []);

  const activeScholarshipIds = useMemo(
    () => new Set(scholarships.map((s) => s.id)),
    [scholarships]
  );

  const counts = useMemo(() => {
    const submitted = applications.filter((a) =>
      ["SUBMITTED", "PENDING"].includes((a.status || "").toUpperCase())
    ).length;
    const approved = applications.filter(
      (a) => (a.status || "").toUpperCase() === "APPROVED"
    ).length;
    const rejected = applications.filter(
      (a) => (a.status || "").toUpperCase() === "REJECTED"
    ).length;
    return { all: applications.length, SUBMITTED: submitted, APPROVED: approved, REJECTED: rejected };
  }, [applications]);

  async function handleDecision(appId, status) {
    setUpdatingId(appId);
    try {
      const adminRemarks = (remarksMap[appId] || "").trim();
      await reviewApplication(appId, status, adminRemarks, user?.uid || "admin");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleDelete(appId) {
    if (!window.confirm("Delete this application permanently?")) return;
    setUpdatingId(appId);
    try {
      await deleteApplication(appId);
    } finally {
      setUpdatingId(null);
    }
  }

  const visibleApps =
    filter === "all"
      ? applications
      : applications.filter((a) => {
          const normalized = (a.status || "").toUpperCase();
          if (filter === "SUBMITTED") return normalized === "SUBMITTED" || normalized === "PENDING";
          return normalized === filter;
        });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Review Applications</h1>
          <p className="text-sm text-slate-500">
            Verify each student&apos;s uploaded documents and approve, reject, or delete applications.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {[
            { key: "all", label: `All (${counts.all})` },
            { key: "SUBMITTED", label: `Submitted (${counts.SUBMITTED})` },
            { key: "APPROVED", label: `Approved (${counts.APPROVED})` },
            { key: "REJECTED", label: `Rejected (${counts.REJECTED})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                filter === tab.key
                  ? "bg-blue-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading applications...</p>
      ) : visibleApps.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
          No applications found for this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleApps.map((app) => {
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
                          Scholarship Deleted
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600">
                      Applicant: <span className="font-semibold">{app.studentName}</span> (
                      {app.studentEmail})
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

                {app.studentSnapshot && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div>
                      <span className="text-slate-500">Percentage:</span>{" "}
                      <span className="font-semibold">
                        {app.studentSnapshot.percentage ?? app.studentSnapshot.marks}%
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Income:</span>{" "}
                      <span className="font-semibold">
                        {formatCurrency(app.studentSnapshot.familyIncome)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500">Category:</span>{" "}
                      <span className="font-semibold">{app.studentSnapshot.category}</span>
                    </div>
                    <div>
                      <span className="text-slate-500">Course:</span>{" "}
                      <span className="font-semibold">{app.studentSnapshot.course}</span>
                    </div>
                  </div>
                )}

                {app.statement && (
                  <p className="text-sm text-slate-700 bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <span className="font-semibold">Statement:</span> {app.statement}
                  </p>
                )}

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

                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <input
                    type="text"
                    value={remarksMap[app.id] || ""}
                    onChange={(e) =>
                      setRemarksMap((prev) => ({ ...prev, [app.id]: e.target.value }))
                    }
                    placeholder="Optional admin remarks (e.g. Verified marksheet and income certificate)"
                    className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleDecision(app.id, "APPROVED")}
                      disabled={updatingId === app.id}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => handleDecision(app.id, "REJECTED")}
                      disabled={updatingId === app.id}
                      className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold disabled:opacity-60"
                    >
                      Reject
                    </button>
                    <button
                      onClick={() => handleDelete(app.id)}
                      disabled={updatingId === app.id}
                      className="px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
