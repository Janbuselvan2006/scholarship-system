import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, STATUS_STYLES } from "../utils/constants";
import { getAllApplications, reviewApplication } from "../utils/dataService";

export default function AdminApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [remarksMap, setRemarksMap] = useState({});
  const [updatingId, setUpdatingId] = useState(null);
  const [loading, setLoading] = useState(true);

  async function loadApplications() {
    setLoading(true);
    try {
      const list = await getAllApplications();
      setApplications(list);

      const initialRemarks = {};
      for (const app of list) {
        initialRemarks[app.id] = app.adminRemarks || "";
      }
      setRemarksMap(initialRemarks);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadApplications();
  }, []);

  async function handleDecision(appId, status) {
    setUpdatingId(appId);
    try {
      const adminRemarks = (remarksMap[appId] || "").trim();
      await reviewApplication(appId, status, adminRemarks, user?.uid || "admin");

      setApplications((prev) =>
        prev.map((app) => (app.id === appId ? { ...app, status, adminRemarks } : app))
      );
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
            Verify uploaded documents and approve or reject student applications.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {["all", "SUBMITTED", "APPROVED", "REJECTED"].map((statusKey) => (
            <button
              key={statusKey}
              onClick={() => setFilter(statusKey)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition ${
                filter === statusKey
                  ? "bg-indigo-600 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {statusKey.toLowerCase()}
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
          {visibleApps.map((app) => (
            <div
              key={app.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4"
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900">
                    {app.scholarshipTitle}
                  </h2>
                  <p className="text-sm text-slate-600">
                    Applicant: <span className="font-medium">{app.studentName}</span> (
                    {app.studentEmail})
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

              {app.studentSnapshot && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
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
                <p className="text-sm text-slate-700">
                  <span className="font-medium">Statement:</span> {app.statement}
                </p>
              )}

              {app.documents?.length > 0 && (
                <div className="text-sm">
                  <span className="font-medium text-slate-700">Documents: </span>
                  <div className="inline-flex flex-wrap gap-3">
                    {app.documents.map((docItem, idx) => (
                      <a
                        key={idx}
                        href={docItem.url}
                        target={docItem.url?.startsWith("data:") ? undefined : "_blank"}
                        rel={docItem.url?.startsWith("data:") ? undefined : "noreferrer"}
                        download={docItem.url?.startsWith("data:") ? docItem.name : undefined}
                        className="text-indigo-600 hover:underline"
                      >
                        {docItem.name}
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
                  placeholder="Optional admin remarks (e.g. Verified income certificate)"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleDecision(app.id, "APPROVED")}
                    disabled={updatingId === app.id}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium disabled:opacity-60"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleDecision(app.id, "REJECTED")}
                    disabled={updatingId === app.id}
                    className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-sm font-medium disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
