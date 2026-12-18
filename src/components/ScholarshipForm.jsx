import { useEffect, useState } from "react";
import {
  CATEGORIES,
  COURSES,
  GENDERS,
  SCHOLARSHIP_TYPES,
  STATES,
  STATUS_TAGS,
} from "../utils/constants";

const EMPTY_FORM = {
  title: "",
  provider: "",
  scholarshipType: "Government",
  statusTag: "Live",
  state: "All India",
  gender: "All",
  amount: "",
  deadline: "",
  description: "",
  minMarks: "",
  maxIncome: "",
  eligibleCategories: ["All"],
  eligibleCourses: ["All"],
  requiredDocumentsText: "Latest Marksheet, Income Certificate",
  isActive: true,
};

/**
 * Reusable form used by Admin to create or edit a scholarship.
 */
export default function ScholarshipForm({ initialData, onSave, onCancel, saving }) {
  const [form, setForm] = useState(EMPTY_FORM);

  useEffect(() => {
    if (initialData) {
      setForm({
        ...EMPTY_FORM,
        ...initialData,
        requiredDocumentsText: (initialData.requiredDocuments || []).join(", "),
      });
    } else {
      setForm(EMPTY_FORM);
    }
  }, [initialData]);

  function toggleSelection(field, value) {
    setForm((prev) => {
      const current = prev[field];
      if (value === "All") {
        return { ...prev, [field]: ["All"] };
      }
      const withoutAll = current.filter((item) => item !== "All");
      const exists = withoutAll.includes(value);
      const updated = exists
        ? withoutAll.filter((item) => item !== value)
        : [...withoutAll, value];

      return { ...prev, [field]: updated.length ? updated : ["All"] };
    });
  }

  function handleSubmit(e) {
    e.preventDefault();
    const requiredDocuments = form.requiredDocumentsText
      .split(",")
      .map((doc) => doc.trim())
      .filter(Boolean);

    onSave({
      title: form.title.trim(),
      provider: form.provider.trim(),
      scholarshipType: form.scholarshipType,
      statusTag: form.statusTag,
      state: form.state,
      gender: form.gender,
      amount: Number(form.amount),
      deadline: form.deadline,
      description: form.description.trim(),
      minMarks: Number(form.minMarks),
      maxIncome: Number(form.maxIncome),
      eligibleCategories: form.eligibleCategories,
      eligibleCourses: form.eligibleCourses,
      requiredDocuments,
      isActive: form.isActive,
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
    >
      <h2 className="text-lg font-semibold text-slate-900">
        {initialData ? "Edit Scholarship" : "Add New Scholarship"}
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
          <input
            type="text"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. National Merit Scholarship"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Provider</label>
          <input
            type="text"
            required
            value={form.provider}
            onChange={(e) => setForm({ ...form, provider: e.target.value })}
            placeholder="e.g. Ministry of Education"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Scholarship Type
          </label>
          <select
            value={form.scholarshipType}
            onChange={(e) => setForm({ ...form, scholarshipType: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {SCHOLARSHIP_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Status Tag</label>
          <select
            value={form.statusTag}
            onChange={(e) => setForm({ ...form, statusTag: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {STATUS_TAGS.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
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

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Gender</label>
          <select
            value={form.gender}
            onChange={(e) => setForm({ ...form, gender: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            {GENDERS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Award Amount</label>
          <input
            type="number"
            required
            min="0"
            value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })}
            placeholder="50000"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Deadline</label>
          <input
            type="date"
            required
            value={form.deadline}
            onChange={(e) => setForm({ ...form, deadline: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Minimum Marks (%)</label>
          <input
            type="number"
            required
            min="0"
            max="100"
            value={form.minMarks}
            onChange={(e) => setForm({ ...form, minMarks: e.target.value })}
            placeholder="75"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">
            Max Family Income (Annual)
          </label>
          <input
            type="number"
            required
            min="0"
            value={form.maxIncome}
            onChange={(e) => setForm({ ...form, maxIncome: e.target.value })}
            placeholder="500000"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
        <textarea
          rows="3"
          required
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Eligible Categories
        </label>
        <div className="flex flex-wrap gap-2">
          {["All", ...CATEGORIES].map((cat) => (
            <label
              key={cat}
              className="inline-flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              <input
                type="checkbox"
                checked={form.eligibleCategories.includes(cat)}
                onChange={() => toggleSelection("eligibleCategories", cat)}
              />
              {cat}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">Eligible Courses</label>
        <div className="flex flex-wrap gap-2">
          {["All", ...COURSES].map((course) => (
            <label
              key={course}
              className="inline-flex items-center gap-1.5 text-xs bg-slate-50 border border-slate-200 px-2.5 py-1.5 rounded-lg cursor-pointer"
            >
              <input
                type="checkbox"
                checked={form.eligibleCourses.includes(course)}
                onChange={() => toggleSelection("eligibleCourses", course)}
              />
              {course}
            </label>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">
          Required Documents (comma-separated)
        </label>
        <input
          type="text"
          value={form.requiredDocumentsText}
          onChange={(e) => setForm({ ...form, requiredDocumentsText: e.target.value })}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
        />
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-slate-700">
        <input
          type="checkbox"
          checked={form.isActive}
          onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
        />
        Scholarship is active and accepting applications
      </label>

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-brand-indigo hover:bg-brand-indigoDark text-white text-sm font-medium disabled:opacity-60"
        >
          {saving ? "Saving..." : initialData ? "Update Scholarship" : "Create Scholarship"}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
