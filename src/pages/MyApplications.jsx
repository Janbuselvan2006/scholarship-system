import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, STATUS_STYLES } from "../utils/constants";

export default function MyApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadApplications() {
      try {
        const q = query(
          collection(db, "applications"),
          where("studentId", "==", user.uid)
        );
        const snap = await getDocs(q);
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

        // Sort newest first in JS (no composite Firestore index needed)
        list.sort((a, b) => {
          const timeA = a.appliedAt?.seconds || 0;
          const timeB = b.appliedAt?.seconds || 0;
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
          {applications.map((app) => (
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
                    {app.appliedAt?.toDate
                      ? app.appliedAt.toDate().toLocaleDateString()
                      : "Just now"}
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
