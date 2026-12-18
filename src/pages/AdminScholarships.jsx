import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";
import { db } from "../firebase/config";
import ScholarshipForm from "../components/ScholarshipForm";
import { formatCurrency, SAMPLE_SCHOLARSHIPS } from "../utils/constants";

export default function AdminScholarships() {
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);

  async function fetchScholarships() {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "scholarships"));
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      setScholarships(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchScholarships();
  }, []);

  // Create or update scholarship in Firestore
  async function handleSave(formData) {
    setSaving(true);
    try {
      if (editing) {
        await updateDoc(doc(db, "scholarships", editing.id), formData);
      } else {
        await addDoc(collection(db, "scholarships"), {
          ...formData,
          createdAt: serverTimestamp(),
        });
      }
      setShowForm(false);
      setEditing(null);
      await fetchScholarships();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!window.confirm("Delete this scholarship?")) return;
    await deleteDoc(doc(db, "scholarships", id));
    setScholarships((prev) => prev.filter((s) => s.id !== id));
  }

  // Quick hackathon helper to populate sample scholarships
  async function handleSeedSamples() {
    setSaving(true);
    try {
      for (const sample of SAMPLE_SCHOLARSHIPS) {
        await addDoc(collection(db, "scholarships"), {
          ...sample,
          createdAt: serverTimestamp(),
        });
      }
      await fetchScholarships();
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
            Create, edit, or remove scholarships and their eligibility criteria.
          </p>
        </div>

        <div className="flex items-center gap-3">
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
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium"
          >
            {showForm ? "Close Form" : "+ Add Scholarship"}
          </button>
        </div>
      </div>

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
          {scholarships.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      item.isActive !== false
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.isActive !== false ? "Active" : "Inactive"}
                  </span>
                </div>
                <p className="text-sm text-slate-500">
                  {item.provider} • Award: {formatCurrency(item.amount)} • Deadline:{" "}
                  {item.deadline}
                </p>
                <p className="text-xs text-slate-600">
                  Min Marks: {item.minMarks}% | Max Income: {formatCurrency(item.maxIncome)} |
                  Categories: {(item.eligibleCategories || ["All"]).join(", ")} | Courses:{" "}
                  {(item.eligibleCourses || ["All"]).join(", ")}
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
          ))}
        </div>
      )}
    </div>
  );
}
