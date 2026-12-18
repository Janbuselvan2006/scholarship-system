import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { formatCurrency } from "../utils/constants";
import {
  hasAppliedToScholarship,
  submitApplication,
  subscribeScholarshipById,
  uploadDocument,
} from "../utils/dataService";
import {
  checkEligibility,
  getScholarshipDocs,
  getStudentPercentage,
} from "../utils/eligibility";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export default function ApplyScholarship() {
  const { scholarshipId } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [scholarship, setScholarship] = useState(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);

  // Map of docLabel -> { docType, name, url, uploadedAt }
  const [docUploads, setDocUploads] = useState({});
  // Extra optional supporting documents
  const [extraDocs, setExtraDocs] = useState([]);
  // Tracks active upload key ("req-0", "extra", etc.) and percentage
  const [uploadingKey, setUploadingKey] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [statement, setStatement] = useState("");
  const [declared, setDeclared] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    const unsubscribe = subscribeScholarshipById(scholarshipId, (item) => {
      setScholarship(item);
      setLoading(false);
    });

    hasAppliedToScholarship(user.uid, scholarshipId).then(setAlreadyApplied);

    return () => unsubscribe();
  }, [scholarshipId, user.uid]);

  async function handleRequiredUpload(docLabel, slotKey, e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    if (file.size > MAX_FILE_SIZE) {
      setError(`"${file.name}" exceeds the 5 MB file limit.`);
      e.target.value = "";
      return;
    }

    setUploadingKey(slotKey);
    setUploadProgress(0);
    try {
      const uploaded = await uploadDocument(user.uid, scholarshipId, file, setUploadProgress);
      setDocUploads((prev) => ({
        ...prev,
        [docLabel]: { ...uploaded, docType: docLabel },
      }));
    } catch (err) {
      setError(err.message || "Document upload failed.");
    } finally {
      setUploadingKey(null);
      setUploadProgress(0);
      e.target.value = "";
    }
  }

  async function handleExtraUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    if (file.size > MAX_FILE_SIZE) {
      setError(`"${file.name}" exceeds the 5 MB file limit.`);
      e.target.value = "";
      return;
    }

    setUploadingKey("extra");
    setUploadProgress(0);
    try {
      const uploaded = await uploadDocument(user.uid, scholarshipId, file, setUploadProgress);
      setExtraDocs((prev) => [...prev, { ...uploaded, docType: "Additional Document" }]);
    } catch (err) {
      setError(err.message || "Document upload failed.");
    } finally {
      setUploadingKey(null);
      setUploadProgress(0);
      e.target.value = "";
    }
  }

  function removeRequiredDoc(docLabel) {
    setDocUploads((prev) => {
      const next = { ...prev };
      delete next[docLabel];
      return next;
    });
  }

  function removeExtraDoc(index) {
    setExtraDocs((prev) => prev.filter((_, idx) => idx !== index));
  }

  if (loading) return <p className="text-slate-500">Loading scholarship application...</p>;

  if (!scholarship) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
        <p className="text-slate-700 font-medium">
          Scholarship not found or has been removed by an admin.
        </p>
        <Link to="/scholarships" className="inline-block text-blue-700 font-semibold underline">
          Back to Scholarships
        </Link>
      </div>
    );
  }

  const eligibility = checkEligibility(profile, scholarship);
  const requiredDocs = getScholarshipDocs(scholarship);
  const effectiveRequired =
    requiredDocs.length > 0 ? requiredDocs : ["Supporting Document (Marksheet / ID)"];

  const uploadedRequiredCount = effectiveRequired.filter((label) =>
    Boolean(docUploads[label])
  ).length;
  const missingDocs = effectiveRequired.filter((label) => !docUploads[label]);
  const studentPct = getStudentPercentage(profile);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!eligibility.eligible) {
      setError("You do not meet the eligibility criteria for this scholarship.");
      return;
    }

    if (missingDocs.length > 0) {
      setError(`Please upload all required documents: ${missingDocs.join(", ")}.`);
      return;
    }

    if (!declared) {
      setError("Please confirm the declaration checkbox before submitting.");
      return;
    }

    const documents = [
      ...effectiveRequired.map((label) => docUploads[label]).filter(Boolean),
      ...extraDocs,
    ];

    setSubmitting(true);
    try {
      await submitApplication({
        scholarshipId: scholarship.id,
        scholarshipTitle: scholarship.title,
        scholarshipAmount: scholarship.amount,
        studentId: user.uid,
        studentName: profile?.name || user.displayName || "",
        studentEmail: profile?.email || user.email || "",
        studentSnapshot: {
          percentage: Number(studentPct),
          familyIncome: Number(profile.familyIncome),
          category: profile.category,
          course: profile.course,
          yearOfStudy: profile.yearOfStudy ?? "",
          state: profile.state || "All India",
          gender: profile.gender || "All",
          disability: Boolean(profile.disability),
          firstGenLearner: Boolean(profile.firstGenLearner),
          institution: profile.institution || "",
        },
        eligibilityResult: eligibility,
        documents,
        statement: statement.trim(),
        status: "SUBMITTED",
        adminRemarks: "",
      });

      navigate("/applications");
    } catch (err) {
      setError(err.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <Link
          to={`/scholarship/${scholarship.id}`}
          className="text-sm text-blue-700 hover:underline font-medium"
        >
          ← Back to Scholarship Details
        </Link>
        <span className="text-xs text-slate-500">
          Application Form • {scholarship.provider}
        </span>
      </div>

      {/* Top Scholarship Header */}
      <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white rounded-2xl p-6 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-500 text-white text-xs font-bold">
            {eligibility.eligible ? "✓ Eligible to Apply" : "Eligibility Check"}
          </span>
          <h1 className="text-2xl font-bold">{scholarship.title}</h1>
          <p className="text-sm text-blue-100">
            {scholarship.provider} • Deadline: {scholarship.deadline || "Open"}
          </p>
        </div>
        <div className="bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-right shrink-0">
          <span className="text-xs text-blue-200 block">Award Amount</span>
          <span className="text-xl font-extrabold">{formatCurrency(scholarship.amount)}</span>
        </div>
      </div>

      {alreadyApplied ? (
        <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="font-bold text-base">Application Already Submitted</p>
            <p className="text-sm text-emerald-700 mt-0.5">
              You have already applied for this scholarship. Track admin review under My Applications.
            </p>
          </div>
          <Link
            to="/applications"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
          >
            Track Status →
          </Link>
        </div>
      ) : !eligibility.eligible ? (
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 space-y-3">
          <p className="font-bold">You do not meet the eligibility criteria:</p>
          <ul className="list-disc list-inside text-sm space-y-1">
            {eligibility.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          <Link
            to="/profile"
            className="inline-block px-4 py-2 rounded-lg bg-rose-600 text-white text-sm font-semibold"
          >
            Review Your Profile
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Main Form */}
          <div className="lg:col-span-8 space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-medium">
                {error}
              </div>
            )}

            {/* Step 1: Applicant Profile Snapshot */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Step 1
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">
                    Applicant Profile Verification
                  </h2>
                </div>
                <Link
                  to="/profile"
                  className="text-xs font-semibold text-blue-700 hover:underline"
                >
                  Edit Profile
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-slate-500 block">Applicant</span>
                  <span className="font-semibold text-slate-900">
                    {profile?.name || user.email}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-slate-500 block">Marks / Percentage</span>
                  <span className="font-semibold text-slate-900">{studentPct}%</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-slate-500 block">Annual Income</span>
                  <span className="font-semibold text-slate-900">
                    {formatCurrency(profile.familyIncome)}
                  </span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-slate-500 block">Category</span>
                  <span className="font-semibold text-slate-900">{profile.category}</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-slate-500 block">Course</span>
                  <span className="font-semibold text-slate-900">{profile.course}</span>
                </div>
                <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
                  <span className="text-slate-500 block">State</span>
                  <span className="font-semibold text-slate-900">
                    {profile.state || "All India"}
                  </span>
                </div>
              </div>
            </section>

            {/* Step 2: Structured Required Documents Upload */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap border-b border-slate-100 pb-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wide text-blue-700">
                    Step 2
                  </span>
                  <h2 className="text-lg font-bold text-slate-900">
                    Upload Required Documents
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload a clear PDF, JPG, or PNG (max 5 MB) for each document below.
                  </p>
                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    uploadedRequiredCount === effectiveRequired.length
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {uploadedRequiredCount} / {effectiveRequired.length} Uploaded
                </span>
              </div>

              <div className="space-y-3">
                {effectiveRequired.map((docLabel, idx) => {
                  const slotKey = `req-${idx}`;
                  const uploaded = docUploads[docLabel];
                  const isUploadingThis = uploadingKey === slotKey;

                  return (
                    <div
                      key={docLabel}
                      className={`rounded-xl border p-4 transition ${
                        uploaded
                          ? "bg-emerald-50/50 border-emerald-200"
                          : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-900">
                              {idx + 1}. {docLabel}
                            </span>
                            <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-rose-100 text-rose-700">
                              Required
                            </span>
                            {uploaded && (
                              <span className="px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                                Uploaded ✓
                              </span>
                            )}
                          </div>

                          {uploaded ? (
                            <div className="flex items-center gap-3 text-xs">
                              <a
                                href={uploaded.url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-blue-700 font-medium hover:underline truncate max-w-xs"
                              >
                                {uploaded.name} ↗
                              </a>
                              <button
                                type="button"
                                onClick={() => removeRequiredDoc(docLabel)}
                                className="text-rose-600 hover:underline font-medium"
                              >
                                Remove
                              </button>
                            </div>
                          ) : (
                            <p className="text-xs text-slate-500">
                              Accepted formats: PDF, JPG, PNG (max 5 MB)
                            </p>
                          )}
                        </div>

                        <label className="shrink-0">
                          <span
                            className={`inline-block px-4 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${
                              uploaded
                                ? "bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                                : "bg-blue-900 hover:bg-blue-950 text-white"
                            }`}
                          >
                            {isUploadingThis
                              ? `Uploading ${uploadProgress}%`
                              : uploaded
                                ? "Replace File"
                                : "Upload File"}
                          </span>
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png"
                            disabled={uploadingKey !== null}
                            onChange={(e) => handleRequiredUpload(docLabel, slotKey, e)}
                            className="hidden"
                          />
                        </label>
                      </div>

                      {isUploadingThis && (
                        <div className="mt-3">
                          <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                            <div
                              className="bg-blue-700 h-1.5 transition-all"
                              style={{ width: `${uploadProgress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Optional extra document upload */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <span className="text-xs font-semibold text-slate-600">
                    Additional Supporting Document (Optional)
                  </span>
                  <label>
                    <span className="inline-block px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                      {uploadingKey === "extra"
                        ? `Uploading ${uploadProgress}%`
                        : "+ Add Extra Document"}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={uploadingKey !== null}
                      onChange={handleExtraUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                {extraDocs.length > 0 && (
                  <ul className="space-y-1.5">
                    {extraDocs.map((docItem, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between text-xs bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg"
                      >
                        <a
                          href={docItem.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-700 hover:underline truncate"
                        >
                          {docItem.name} ↗
                        </a>
                        <button
                          type="button"
                          onClick={() => removeExtraDoc(idx)}
                          className="text-rose-600 hover:underline ml-3 shrink-0"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>

            {/* Step 3: Statement & Declaration */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-xs font-bold uppercase tracking-wide text-blue-700">
                  Step 3
                </span>
                <h2 className="text-lg font-bold text-slate-900">
                  Statement &amp; Declaration
                </h2>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Statement of Purpose / Note (Optional)
                </label>
                <textarea
                  rows="3"
                  value={statement}
                  onChange={(e) => setStatement(e.target.value)}
                  placeholder="Share your academic goals or financial need..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer bg-slate-50 border border-slate-200 rounded-xl p-3">
                <input
                  type="checkbox"
                  checked={declared}
                  onChange={(e) => setDeclared(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I declare that all profile details and uploaded documents are genuine and
                  accurate. Any false information may result in rejection.
                </span>
              </label>
            </section>
          </div>

          {/* Right Sticky Application Summary */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-4 lg:sticky lg:top-20">
            <h3 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-2">
              Application Summary
            </h3>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Eligibility</span>
                <span className="font-semibold text-emerald-700">Verified ✓</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Documents</span>
                <span className="font-semibold text-slate-900">
                  {uploadedRequiredCount} / {effectiveRequired.length} Required
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Declaration</span>
                <span className="font-semibold text-slate-900">
                  {declared ? "Confirmed ✓" : "Pending"}
                </span>
              </div>
            </div>

            {missingDocs.length > 0 && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900">
                <p className="font-semibold mb-1">Remaining to upload:</p>
                <ul className="list-disc list-inside space-y-0.5">
                  {missingDocs.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || uploadingKey !== null}
              className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-sm font-bold shadow-sm transition disabled:opacity-60"
            >
              {submitting ? "Submitting Application..." : "Submit Application"}
            </button>

            <Link
              to={`/scholarship/${scholarship.id}`}
              className="block text-center py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              Cancel
            </Link>
          </aside>
        </form>
      )}
    </div>
  );
}
