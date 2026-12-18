import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where,
} from "firebase/firestore";
import { getDownloadURL, ref, uploadBytesResumable } from "firebase/storage";
import { db, storage } from "../firebase/config";
import { useAuth } from "../context/AuthContext";
import { checkEligibility } from "../utils/eligibility";
import { formatCurrency } from "../utils/constants";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export default function ApplyScholarship() {
  const { scholarshipId } = useParams();
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  const [scholarship, setScholarship] = useState(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [uploadedDocs, setUploadedDocs] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [statement, setStatement] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const snap = await getDoc(doc(db, "scholarships", scholarshipId));
        if (snap.exists()) {
          setScholarship({ id: snap.id, ...snap.data() });
        }

        // Check if student already applied for this scholarship
        const existing = await getDocs(
          query(
            collection(db, "applications"),
            where("studentId", "==", user.uid),
            where("scholarshipId", "==", scholarshipId)
          )
        );
        if (!existing.empty) {
          setAlreadyApplied(true);
        }
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [scholarshipId, user.uid]);

  // Upload a single file to Firebase Storage and store its download URL
  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");

    if (file.size > MAX_FILE_SIZE) {
      setError("File must be smaller than 5 MB.");
      return;
    }

    const storagePath = `applications/${user.uid}/${scholarshipId}/${Date.now()}_${file.name}`;
    const storageRef = ref(storage, storagePath);
    const task = uploadBytesResumable(storageRef, file);

    setUploadProgress(0);

    task.on(
      "state_changed",
      (snapshot) => {
        const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
        setUploadProgress(pct);
      },
      (err) => {
        setError(err.message || "Document upload failed.");
        setUploadProgress(null);
      },
      async () => {
        const url = await getDownloadURL(task.snapshot.ref);
        setUploadedDocs((prev) => [
          ...prev,
          { name: file.name, url, uploadedAt: new Date().toISOString() },
        ]);
        setUploadProgress(null);
      }
    );

    // Reset input so user can upload another file if needed
    e.target.value = "";
  }

  function removeDoc(index) {
    setUploadedDocs((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!scholarship) return;

    const eligibility = checkEligibility(profile, scholarship);
    if (!eligibility.eligible) {
      setError("You are not eligible for this scholarship.");
      return;
    }

    if (uploadedDocs.length === 0) {
      setError("Please upload at least one supporting document.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      await addDoc(collection(db, "applications"), {
        scholarshipId: scholarship.id,
        scholarshipTitle: scholarship.title,
        scholarshipAmount: scholarship.amount,
        studentId: user.uid,
        studentName: profile.name,
        studentEmail: profile.email,
        studentSnapshot: {
          marks: Number(profile.marks),
          familyIncome: Number(profile.familyIncome),
          category: profile.category,
          course: profile.course,
          institution: profile.institution || "",
        },
        eligibilityResult: eligibility,
        documents: uploadedDocs,
        statement: statement.trim(),
        status: "pending",
        adminRemarks: "",
        appliedAt: serverTimestamp(),
        reviewedAt: null,
      });

      navigate("/applications");
    } catch (err) {
      setError(err.message || "Failed to submit application.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p className="text-slate-500">Loading scholarship...</p>;

  if (!scholarship) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 text-center">
        <p className="text-slate-700 mb-3">Scholarship not found.</p>
        <Link to="/scholarships" className="text-indigo-600 font-medium underline">
          Back to Scholarships
        </Link>
      </div>
    );
  }

  const eligibility = checkEligibility(profile, scholarship);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-2">
        <h1 className="text-2xl font-bold text-slate-900">{scholarship.title}</h1>
        <p className="text-sm text-slate-500">
          {scholarship.provider} • Award: {formatCurrency(scholarship.amount)} • Deadline:{" "}
          {scholarship.deadline}
        </p>
        <p className="text-sm text-slate-700 pt-2">{scholarship.description}</p>
      </div>

      {alreadyApplied ? (
        <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 space-y-2">
          <p className="font-semibold">You have already applied for this scholarship.</p>
          <Link to="/applications" className="inline-block text-sm underline font-medium">
            Track Application Status
          </Link>
        </div>
      ) : !eligibility.eligible ? (
        <div className="p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 space-y-2">
          <p className="font-semibold">You do not meet the eligibility criteria:</p>
          <ul className="list-disc list-inside text-sm">
            {eligibility.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
          <Link to="/profile" className="inline-block text-sm underline font-medium pt-1">
            Review Your Profile
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5"
        >
          <h2 className="text-lg font-semibold text-slate-900">Submit Application</h2>

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {/* Required documents hint */}
          {scholarship.requiredDocuments?.length > 0 && (
            <div className="text-sm bg-slate-50 border border-slate-200 rounded-lg p-3">
              <p className="font-medium text-slate-800 mb-1">Required Documents:</p>
              <ul className="list-disc list-inside text-slate-600">
                {scholarship.requiredDocuments.map((docName, idx) => (
                  <li key={idx}>{docName}</li>
                ))}
              </ul>
            </div>
          )}

          {/* File upload to Firebase Storage */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Upload Supporting Documents (PDF, JPG, PNG — max 5MB)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileChange}
              disabled={uploadProgress !== null}
              className="block w-full text-sm text-slate-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
            />

            {uploadProgress !== null && (
              <div className="mt-2">
                <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-indigo-600 h-2 transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">Uploading... {uploadProgress}%</p>
              </div>
            )}

            {uploadedDocs.length > 0 && (
              <ul className="mt-3 space-y-2">
                {uploadedDocs.map((docItem, idx) => (
                  <li
                    key={idx}
                    className="flex items-center justify-between text-sm bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg"
                  >
                    <a
                      href={docItem.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-indigo-600 hover:underline truncate"
                    >
                      {docItem.name}
                    </a>
                    <button
                      type="button"
                      onClick={() => removeDoc(idx)}
                      className="text-xs text-rose-600 hover:underline ml-3 shrink-0"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Statement / Note (Optional)
            </label>
            <textarea
              rows="3"
              value={statement}
              onChange={(e) => setStatement(e.target.value)}
              placeholder="Briefly explain why you are applying..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={submitting || uploadProgress !== null}
              className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium disabled:opacity-60"
            >
              {submitting ? "Submitting..." : "Submit Application"}
            </button>
            <Link
              to="/scholarships"
              className="px-4 py-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium"
            >
              Cancel
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}
