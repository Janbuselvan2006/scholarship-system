import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency, STATUS_STYLES } from "../utils/constants";
import { getStudentApplications } from "../utils/dataService";

function resolveAppNumber(app) {
  if (app.applicationNumber && /^\d{12}$/.test(String(app.applicationNumber))) {
    return String(app.applicationNumber);
  }
  const digits = String(app.id || "").replace(/\D/g, "");
  return `2026${digits.padStart(8, "0").slice(-8)}`;
}

export default function MyApplications() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  // 12-digit application tracking banner state
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const [trackedQuery, setTrackedQuery] = useState("");

  useEffect(() => {
    async function loadApplications() {
      try {
        const list = await getStudentApplications(user.uid);
        setApplications(
          list.map((app) => ({
            ...app,
            applicationNumber: resolveAppNumber(app),
          }))
        );
      } finally {
        setLoading(false);
      }
    }

    loadApplications();
  }, [user.uid]);

  const trackedMatch = useMemo(() => {
    if (!trackedQuery) return null;
    return applications.find((a) => a.applicationNumber === trackedQuery) || null;
  }, [applications, trackedQuery]);

  function handleTrackChange(e) {
    const onlyDigits = e.target.value.replace(/\D/g, "").slice(0, 12);
    setTrackingNumber(onlyDigits);
    if (trackingError) setTrackingError("");
  }

  function handleTrackSubmit(e) {
    e.preventDefault();
    if (!/^\d{12}$/.test(trackingNumber)) {
      setTrackingError("Please enter a valid 12-digit application number.");
      setTrackedQuery("");
      return;
    }
    setTrackingError("");
    setTrackedQuery(trackingNumber);
  }

  function handleClearTrack() {
    setTrackingNumber("");
    setTrackingError("");
    setTrackedQuery("");
  }

  if (loading) return <p className="text-slate-500">Loading your applications...</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink">Application Tracking</h1>
          <p className="text-sm text-slate-500">Track submission and admin review status.</p>
        </div>
        <Link
          to="/scholarships"
          className="px-4 py-2 rounded-lg bg-brand-amber hover:bg-brand-amberDark text-white text-sm font-medium"
        >
          Find More Scholarships
        </Link>
      </div>

      {/* 12-Digit Application Tracking Banner */}
      <section className="bg-white border border-brand-border rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-brand-indigoSoft text-brand-indigo mb-2">
              Track Application
            </span>
            <h2 className="text-lg sm:text-xl font-bold text-brand-ink">
              Enter Your <span className="text-brand-amber">12-Digit</span> Application Number
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Provide your 12-digit scholarship application ID to check live approval status.
            </p>
          </div>
          <span className="text-xs font-semibold text-brand-indigo bg-brand-indigoSoft px-3 py-1 rounded-full self-start sm:self-center">
            {trackingNumber.length}/12 digits
          </span>
        </div>

        <form onSubmit={handleTrackSubmit} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            inputMode="numeric"
            maxLength={12}
            value={trackingNumber}
            onChange={handleTrackChange}
            placeholder="Enter 12-digit application number (e.g. 202612345678)"
            className="flex-1 rounded-xl px-4 py-2.5 text-sm font-mono tracking-wider text-brand-ink bg-brand-bg border border-brand-border focus:outline-none focus:border-brand-indigo"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-brand-amber hover:bg-brand-amberDark text-white text-sm font-semibold transition"
            >
              Track Status
            </button>
            {(trackingNumber || trackedQuery) && (
              <button
                type="button"
                onClick={handleClearTrack}
                className="px-4 py-2.5 rounded-xl border border-brand-border text-slate-600 hover:bg-brand-bg text-sm font-medium transition"
              >
                Clear
              </button>
            )}
          </div>
        </form>

        {trackingError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm">
            {trackingError}
          </div>
        )}

        {trackedQuery && !trackingError && (
          trackedMatch ? (
            <div className="p-4 rounded-xl bg-brand-indigoSoft/70 border border-brand-indigo/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-brand-indigo">
                  Application Found • #{trackedMatch.applicationNumber}
                </p>
                <p className="text-sm font-bold text-brand-ink mt-0.5">
                  {trackedMatch.scholarshipTitle}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  Applied on{" "}
                  {trackedMatch.appliedAt?.toDate
                    ? trackedMatch.appliedAt.toDate().toLocaleDateString()
                    : trackedMatch.appliedAtFormatted || "Just now"}
                </p>
              </div>
              <span
                className={`self-start sm:self-center px-3 py-1 rounded-full text-xs font-semibold border capitalize ${
                  STATUS_STYLES[trackedMatch.status] || STATUS_STYLES.pending
                }`}
              >
                {trackedMatch.status}
              </span>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-brand-amberSoft/70 border border-brand-amber/30 text-brand-ink text-xs sm:text-sm">
              No submitted application found with number{" "}
              <span className="font-mono font-semibold">#{trackedQuery}</span>.
            </div>
          )
        )}
      </section>

      {applications.length === 0 ? (
        <div className="bg-white border border-brand-border rounded-xl p-8 text-center text-slate-500 text-sm">
          You haven&apos;t submitted any applications yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const isHighlighted = trackedQuery && app.applicationNumber === trackedQuery;
            return (
              <div
                key={app.id}
                className={`bg-white rounded-xl p-5 shadow-sm space-y-3 border transition ${
                  isHighlighted
                    ? "border-brand-indigo ring-2 ring-brand-indigo/20"
                    : "border-brand-border"
                }`}
              >
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-semibold text-brand-ink">
                        {app.scholarshipTitle}
                      </h2>
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-brand-indigoSoft text-brand-indigo">
                        #{app.applicationNumber}
                      </span>
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      Award: {formatCurrency(app.scholarshipAmount)} • Applied on{" "}
                      {app.appliedAt?.toDate
                        ? app.appliedAt.toDate().toLocaleDateString()
                        : app.appliedAtFormatted || "Just now"}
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
                          className="text-brand-indigo hover:underline"
                        >
                          {docItem.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {app.adminRemarks && (
                  <div className="text-sm bg-brand-bg border border-brand-border rounded-lg p-3">
                    <span className="font-medium text-brand-ink">Admin Remarks: </span>
                    <span className="text-slate-700">{app.adminRemarks}</span>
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
