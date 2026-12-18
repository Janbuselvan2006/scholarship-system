import { useState } from "react";
import {
  CATEGORIES,
  COURSES,
  GENDERS,
  SCHOLARSHIP_TYPES,
  STATES,
} from "../utils/constants";

function FilterGroup({ title, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-slate-200 py-3">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="w-full flex items-center justify-between text-sm font-semibold text-slate-800"
      >
        <span>{title}</span>
        <span className="text-slate-400 text-xs">{open ? "▲" : "▼"}</span>
      </button>
      {open && <div className="mt-2.5 space-y-1.5">{children}</div>}
    </div>
  );
}

/**
 * Buddy4Study-style collapsible left Filters sidebar.
 */
export default function FilterSidebar({
  courseFilters,
  onToggleCourse,
  typeFilter,
  onTypeChange,
  categoryFilter,
  onCategoryChange,
  genderFilter,
  onGenderChange,
  stateFilter,
  onStateChange,
  isStudent,
  onlyEligible,
  onToggleEligible,
  onReset,
}) {
  return (
    <aside className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm h-fit">
      <div className="flex items-center justify-between pb-2 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900">Filters</h2>
        <button
          type="button"
          onClick={onReset}
          className="text-xs font-semibold text-blue-700 hover:underline"
        >
          Reset
        </button>
      </div>

      {isStudent && (
        <div className="py-3 border-b border-slate-200">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyEligible}
              onChange={(e) => onToggleEligible(e.target.checked)}
            />
            Eligible for me only
          </label>
        </div>
      )}

      <FilterGroup title="Select Class / Course" defaultOpen>
        <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
          {COURSES.map((course) => (
            <label
              key={course}
              className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer hover:text-slate-900"
            >
              <input
                type="checkbox"
                checked={courseFilters.includes(course)}
                onChange={() => onToggleCourse(course)}
              />
              {course}
            </label>
          ))}
        </div>
      </FilterGroup>

      <FilterGroup title="Scholarship Type" defaultOpen>
        <select
          value={typeFilter}
          onChange={(e) => onTypeChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
        >
          <option value="All">All Types</option>
          {SCHOLARSHIP_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </FilterGroup>

      <FilterGroup title="Category">
        <select
          value={categoryFilter}
          onChange={(e) => onCategoryChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </FilterGroup>

      <FilterGroup title="Gender">
        <select
          value={genderFilter}
          onChange={(e) => onGenderChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
        >
          {GENDERS.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </FilterGroup>

      <FilterGroup title="State">
        <select
          value={stateFilter}
          onChange={(e) => onStateChange(e.target.value)}
          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
        >
          <option value="All">Any State</option>
          {STATES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </FilterGroup>
    </aside>
  );
}
