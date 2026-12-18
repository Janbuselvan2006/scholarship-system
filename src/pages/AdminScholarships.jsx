import { useEffect, useState } from "react";
import BannerManager from "../components/BannerManager";
import ScholarshipForm from "../components/ScholarshipForm";
import { formatCurrency } from "../utils/constants";
import {
  deleteScholarship,
  getBanners,
  getScholarships,
  saveScholarship,
  seedSampleScholarships,
} from "../utils/dataService";
import { extractScholarshipCriteria, isScholarshipActive } from "../utils/eligibility";

export default function AdminScholarships() {
  const [scholarships, setScholarships] = useState([]);
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [showBanners, setShowBanners] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  async function fetchData() {
    setLoading(true);
    try {
      const [list, slides] = await Promise.all([getScholarships(), getBanners()]);
      setScholarships(list);
      setBanners(slides);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleSave(formData) {
    setSaving(true);
    try {
      await saveScholarship(editing?.id || null, formData);
      setShowForm(false);
      setEditing(null);
      await fetchData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this scholarship?")) return;
    await deleteScholarship(id);
    setScholarships((prev) => prev.filter((s) => s.id !== id));
  }

  async function handleSeedSamples() {
    setSaving(true);
    try {
      await seedSampleScholarships();
      await fetchData();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Scholarships</h1>
          <p className="text-sm text-slate-500">
            Create, edit, or remove scholarships, eligibility rules, and banner photos.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setShowBanners((prev) => !prev)}
            className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-sm font-medium"
          >
            {showBanners ? "Close Banner Manager" : "Upload / Move Banner Photos"}
          </button>
          <button
            onClick={handleSeedSamples}
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium"
          >
            + Seed Sample Data
          </button>
          <button
            onClick={() => {
              setEditing(null);
              setShowForm((prev) => !prev);
            }}
            className="px-4 py-2 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-sm font-medium"
          >
            {showForm ? "Close Form" : "+ Add Scholarship"}
          </button>
        </div>
      </div>

      {showBanners && (
        <BannerManager
          slides={banners}
          scholarships={scholarships}
          onUpdated={setBanners}
          onClose={() => setShowBanners(false)}
        />
      )}

      {showForm && (
        <ScholarshipForm
          initialData={editing}
          onSave={handleSave}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
          }}
          saving={saving}
        />
      )}

      {loading ? (
        <p className="text-slate-500">Loading scholarships...</p>
      ) : scholarships.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-slate-500 text-sm">
          No scholarships yet. Click &ldquo;Add Scholarship&rdquo; or &ldquo;Seed Sample Data&rdquo;.
        </div>
      ) : (
        <div className="space-y-4">
          {scholarships.map((item) => {
            const criteria = extractScholarshipCriteria(item);
            const active = isScholarshipActive(item);
            return (
              <div
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        active
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500">
                    {item.provider} • Award: {formatCurrency(item.amount)} • Deadline:{" "}
                    {item.deadline}
                  </p>
                  <p className="text-xs text-slate-600">
                    Min Percentage:{" "}
                    {criteria.minPercentage !== "" ? `${criteria.minPercentage}%` : "Any"} | Max
                    Income:{" "}
                    {criteria.maxIncome !== "" ? formatCurrency(criteria.maxIncome) : "Any"} |
                    Categories: {criteria.eligibleCategories.join(", ")} | Courses:{" "}
                    {criteria.eligibleCourses.join(", ")}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => {
                      setEditing(item);
                      setShowForm(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-sm font-medium"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
