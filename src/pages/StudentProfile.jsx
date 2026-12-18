import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  CATEGORIES,
  COURSES,
  GENDERS,
  STATES,
  YEARS_OF_STUDY,
} from "../utils/constants";
import { saveStudentProfile } from "../utils/dataService";
import { getStudentPercentage, isProfileComplete } from "../utils/eligibility";

export default function StudentProfile() {
  const { user, student, profile, refreshProfile } = useAuth();

  const [form, setForm] = useState({
    name: "",
    dob: "",
    gender: "All",
    category: "",
    course: "",
    yearOfStudy: "",
    percentage: "",
    familyIncome: "",
    state: "All India",
    disability: false,
    firstGenLearner: false,
    institution: "",
    phone: "",
  });
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const source = student || profile;
    if (source) {
      setForm({
        name: source.name || "",
        dob: source.dob || "",
        gender: source.gender || "All",
        category: source.category || "",
        course: source.course || "",
        yearOfStudy: source.yearOfStudy ?? "",
        percentage: getStudentPercentage(source),
        familyIncome: source.familyIncome ?? "",
        state: source.state || "All India",
        disability: Boolean(source.disability),
        firstGenLearner: Boolean(source.firstGenLearner),
        institution: source.institution || "",
        phone: source.phone || "",
      });
    }
  }, [student, profile]);

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");

    try {
      await saveStudentProfile(user.uid, {
        name: form.name.trim(),
        dob: form.dob,
        gender: form.gender,
        category: form.category,
        course: form.course,
        yearOfStudy: form.yearOfStudy === "" ? "" : Number(form.yearOfStudy),
        percentage: Number(form.percentage),
        familyIncome: Number(form.familyIncome),
        state: form.state,
        disability: Boolean(form.disability),
        firstGenLearner: Boolean(form.firstGenLearner),
        institution: form.institution.trim(),
        phone: form.phone.trim(),
      });
      await refreshProfile();
      setMessage("Profile saved! Your eligibility & recommendations are updated.");
    } catch (err) {
      setError(err.message || "Failed to save profile.");
    } finally {
      setSaving(false);
    }
  }

  const complete = isProfileComplete(student || profile);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Profile</h1>
          <p className="text-sm text-slate-500">
            Stored in students/{user?.uid} and used automatically to evaluate scholarship rules.
          </p>
        </div>

        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold ${
            complete
              ? "bg-emerald-100 text-emerald-800"
              : "bg-amber-100 text-amber-800"
          }`}
        >
          {complete ? "Profile Complete" : "Incomplete Profile"}
        </span>
      </div>

      {message && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between gap-3">
          <span>{message}</span>
          <Link to="/scholarships" className="font-semibold underline shrink-0">
            Browse Scholarships
          </Link>
        </div>
      )}

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="e.g. 9876543210"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
            <input
              type="date"
              value={form.dob}
              onChange={(e) => setForm({ ...form, dob: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {GENDERS.map((g) => (
                <option key={g} value={g}>
                  {g === "All" ? "Prefer not to say" : g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Percentage (%) *
            </label>
            <input
              type="number"
              required
              min="0"
              max="100"
              step="0.1"
              value={form.percentage}
              onChange={(e) => setForm({ ...form, percentage: e.target.value })}
              placeholder="e.g. 84.5"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Annual Family Income *
            </label>
            <input
              type="number"
              required
              min="0"
              value={form.familyIncome}
              onChange={(e) => setForm({ ...form, familyIncome: e.target.value })}
              placeholder="e.g. 350000"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
            <select
              required
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Select category</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Current Course *
            </label>
            <select
              required
              value={form.course}
              onChange={(e) => setForm({ ...form, course: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Select course</option>
              {COURSES.map((course) => (
                <option key={course} value={course}>
                  {course}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Year of Study</label>
            <select
              value={form.yearOfStudy}
              onChange={(e) => setForm({ ...form, yearOfStudy: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="">Select year</option>
              {YEARS_OF_STUDY.map((yr) => (
                <option key={yr} value={yr}>
                  Year {yr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">State / Region</label>
            <select
              value={form.state}
              onChange={(e) => setForm({ ...form, state: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              {STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            School / College / University
          </label>
          <input
            type="text"
            value={form.institution}
            onChange={(e) => setForm({ ...form, institution: e.target.value })}
            placeholder="e.g. National Institute of Technology"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-sm text-slate-700">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.disability}
              onChange={(e) => setForm({ ...form, disability: e.target.checked })}
            />
            Person with disability (PwD)
          </label>

          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.firstGenLearner}
              onChange={(e) => setForm({ ...form, firstGenLearner: e.target.checked })}
            />
            First-generation learner
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-sm font-medium disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Profile"}
        </button>
      </form>
    </div>
  );
}
