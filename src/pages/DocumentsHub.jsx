import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import {
  getStudentApplications,
  saveUserProfile,
  uploadDocument,
} from "../utils/dataService";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

const REQUIRED_CERTIFICATES = [
  {
    key: "incomeCertificate",
    title: "Income Certificate",
    hint: "Official annual family income certificate (PDF)",
  },
  {
    key: "tenthMarksheet",
    title: "10th Marksheet",
    hint: "SSLC / Class 10 board examination marksheet (PDF)",
  },
  {
    key: "twelfthMarksheet",
    title: "12th Marksheet",
    hint: "HSC / Class 12 board examination marksheet (PDF)",
  },
  {
    key: "lastSemesterMarksheet",
    title: "Last Semester Marksheet",
    hint: "Most recent college / university semester marksheet (PDF)",
  },
  {
    key: "communityCertificate",
    title: "Community Certificate",
    hint: "Valid caste / community certificate (PDF)",
  },
  {
    key: "nationalityCertificate",
    title: "Nationality Certificate",
    hint: "Proof of nationality / domicile certificate (PDF)",
  },
];

export default function DocumentsHub() {
  const { user, profile, refreshProfile } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploadingKey, setUploadingKey] = useState(null);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [removeTarget, setRemoveTarget] = useState(null);

  useEffect(() => {
    async function load() {
      if (!user?.uid) return;
      try {
        const list = await getStudentApplications(user.uid);
        setApplications(list);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user?.uid]);

  const savedCertificates = profile?.certificates || {};
  const uploadedCount = REQUIRED_CERTIFICATES.filter(
    (c) => Boolean(savedCertificates[c.key]?.url)
  ).length;

  async function handlePdfUpload(certKey, e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !user?.uid) return;

    setError("");
    const isPdf =
      file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      setError("Only PDF (.pdf) files are accepted for certificate submission.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("PDF file must be smaller than 5 MB.");
      return;
    }

    setUploadingKey(certKey);
    setProgress(0);

    try {
      const uploaded = await uploadDocument(
        user.uid,
        `certificates_${certKey}`,
        file,
        (pct) => setProgress(pct)
      );

      const nextCertificates = {
        ...savedCertificates,
        [certKey]: {
          name: uploaded.name,
          url: uploaded.url,
          uploadedAt: uploaded.uploadedAt,
          format: "PDF",
        },
      };

      await saveUserProfile(user.uid, { certificates: nextCertificates });
      await refreshProfile();
    } catch (err) {
      setError(err.message || "Failed to upload PDF certificate.");
    } finally {
      setUploadingKey(null);
      setProgress(0);
    }
  }

  async function handleRemove(certKey) {
    if (!user?.uid) return;
    const nextCertificates = { ...savedCertificates };
    delete nextCertificates[certKey];
    await saveUserProfile(user.uid, { certificates: nextCertificates });
    await refreshProfile();
  }

  const appDocs = applications.flatMap((app) =>
    (app.documents || []).map((docItem) => ({
      ...docItem,
      scholarshipTitle: app.scholarshipTitle,
    }))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-brand-ink">Documents Upload</h1>
          <p className="text-sm text-slate-500">
            Upload your required scholarship certificates in PDF format (max 5 MB each).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="px-3 py-1.5 rounded-full text-xs font-semibold bg-brand-indigoSoft text-brand-indigo">
            {uploadedCount}/{REQUIRED_CERTIFICATES.length} PDFs Uploaded
          </span>
          <Link
            to="/scholarships"
            className="px-4 py-2 rounded-xl bg-brand-amber hover:bg-brand-amberDark text-white text-sm font-semibold transition"
          >
            Browse Scholarships →
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* 6 Short Certificate Upload Banners */}
      <section className="space-y-3">
        {REQUIRED_CERTIFICATES.map((cert) => {
          const uploaded = savedCertificates[cert.key];
          const isUploading = uploadingKey === cert.key;

          return (
            <div
              key={cert.key}
              className="bg-white border border-brand-border hover:border-brand-indigo/40 rounded-xl px-5 py-3.5 shadow-sm transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              {/* Left: Certificate Name & Status */}
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                    uploaded
                      ? "bg-green-100 text-green-800 border border-green-200"
                      : "bg-brand-indigoSoft text-brand-indigo"
                  }`}
                >
                  PDF
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm sm:text-base font-bold text-brand-ink">
                      {cert.title}
                    </h2>
                    {uploaded ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-100 text-green-800">
                        Uploaded ✓
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-brand-amberSoft text-brand-amberDark">
                        PDF Required
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">
                    {uploaded ? uploaded.name : cert.hint}
                  </p>
                  {isUploading && (
                    <div className="mt-1.5 w-44 bg-slate-200 h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-brand-indigo h-1.5 transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Right: Upload / View / Remove Actions */}
              <div className="flex items-center gap-2 shrink-0">
                {uploaded && (
                  <>
                    <a
                      href={uploaded.url}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1.5 rounded-lg border border-brand-border hover:bg-brand-indigoSoft text-brand-indigo text-xs font-semibold transition"
                    >
                      View PDF
                    </a>
                    <button
                      type="button"
                      title="Remove uploaded PDF"
                      onClick={() => setRemoveTarget(cert)}
                      className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold transition"
                    >
                      Remove
                    </button>
                  </>
                )}

                <label
                  className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                    uploaded
                      ? "bg-brand-bg border border-brand-border text-brand-ink hover:bg-slate-100"
                      : "bg-green-200 hover:bg-green-300 text-green-950 border border-green-300"
                  } ${isUploading ? "opacity-60 pointer-events-none" : ""}`}
                >
                  {isUploading
                    ? `Uploading ${progress}%`
                    : uploaded
                      ? "Replace PDF"
                      : "Upload PDF"}
                  <input
                    type="file"
                    accept=".pdf,application/pdf"
                    onChange={(e) => handlePdfUpload(cert.key, e)}
                    disabled={uploadingKey !== null}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          );
        })}
      </section>

      {/* Previously Submitted Application Documents */}
      {!loading && appDocs.length > 0 && (
        <section className="space-y-3 pt-2">
          <h2 className="text-base font-bold text-brand-ink">
            Submitted with Applications
          </h2>
          <div className="bg-white rounded-xl border border-brand-border divide-y divide-brand-border">
            {appDocs.map((docItem, idx) => (
              <div key={idx} className="px-5 py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-brand-ink">{docItem.name}</p>
                  <p className="text-xs text-slate-500">{docItem.scholarshipTitle}</p>
                </div>
                <a
                  href={docItem.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-brand-indigo hover:underline"
                >
                  View File
                </a>
              </div>
            ))}
          </div>
        </section>
      )}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        title="Remove uploaded certificate?"
        message={
          removeTarget
            ? `Are you sure you want to remove your uploaded ${removeTarget.title} PDF?`
            : ""
        }
        confirmLabel="Remove PDF"
        tone="danger"
        onConfirm={async () => {
          if (removeTarget) {
            await handleRemove(removeTarget.key);
          }
          setRemoveTarget(null);
        }}
        onCancel={() => setRemoveTarget(null)}
      />
    </div>
  );
}
