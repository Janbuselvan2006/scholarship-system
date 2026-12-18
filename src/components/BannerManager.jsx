import { useState } from "react";
import { saveBanners, uploadBannerImage } from "../utils/dataService";

/**
 * Admin panel to upload/change banner photos, edit slide text, and move slides left/right.
 */
export default function BannerManager({
  slides,
  scholarships = [],
  onUpdated,
  onClose,
}) {
  const [drafts, setDrafts] = useState(slides);
  const [uploadingIdx, setUploadingIdx] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  function updateField(index, field, value) {
    setDrafts((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  }

  // Move slide left (-1) or right (+1)
  function moveSlide(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= drafts.length) return;
    const copy = [...drafts];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setDrafts(copy);
  }

  function addSlide() {
    setDrafts((prev) => [
      ...prev,
      {
        id: `banner-${Date.now()}`,
        title: "New Featured Scholarship 2026–27",
        subtitle: "For Eligible Students Across India",
        awardText: "Financial Support of Up to INR 50,000",
        imageUrl: "",
        scholarshipId: scholarships[0]?.id || "",
      },
    ]);
  }

  function deleteSlide(index) {
    setDrafts((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handlePhotoUpload(index, file) {
    if (!file) return;
    setError("");
    setUploadingIdx(index);
    try {
      const url = await uploadBannerImage(file);
      updateField(index, "imageUrl", url);
    } catch (err) {
      setError(err.message || "Failed to upload banner photo.");
    } finally {
      setUploadingIdx(null);
    }
  }

  async function handleSaveAll() {
    setSaving(true);
    setError("");
    try {
      await saveBanners(drafts);
      onUpdated?.(drafts);
      onClose?.();
    } catch (err) {
      setError(err.message || "Failed to save banner slides.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Manage Dashboard Banner Photos
          </h2>
          <p className="text-xs text-slate-500">
            Upload or change photos, edit scholarship highlights, and move slides left or right.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={addSlide}
            className="px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold"
          >
            + Add Slide
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {drafts.map((slide, idx) => (
          <div
            key={slide.id}
            className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs font-bold text-blue-900">Slide #{idx + 1}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSlide(idx, -1)}
                  className="px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-medium disabled:opacity-40"
                >
                  ← Move Left
                </button>
                <button
                  type="button"
                  disabled={idx === drafts.length - 1}
                  onClick={() => moveSlide(idx, 1)}
                  className="px-2.5 py-1 rounded border border-slate-300 bg-white text-xs font-medium disabled:opacity-40"
                >
                  Move Right →
                </button>
                <button
                  type="button"
                  onClick={() => deleteSlide(idx)}
                  className="px-2.5 py-1 rounded bg-rose-50 text-rose-700 text-xs font-medium"
                >
                  Delete
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              {/* Thumbnail preview & upload */}
              <div className="md:col-span-4 space-y-2">
                <div className="h-28 rounded-xl overflow-hidden border border-slate-200 bg-white flex items-center justify-center">
                  {slide.imageUrl ? (
                    <img
                      src={slide.imageUrl}
                      alt={slide.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">No photo</span>
                  )}
                </div>

                <label className="block">
                  <span className="inline-block w-full text-center px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-medium cursor-pointer">
                    {uploadingIdx === idx ? "Uploading..." : "Upload / Change Photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handlePhotoUpload(idx, e.target.files?.[0])}
                  />
                </label>
              </div>

              {/* Slide text fields */}
              <div className="md:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
                  <input
                    type="text"
                    value={slide.title}
                    onChange={(e) => updateField(idx, "title", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Subtitle
                  </label>
                  <input
                    type="text"
                    value={slide.subtitle}
                    onChange={(e) => updateField(idx, "subtitle", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Award Highlight
                  </label>
                  <input
                    type="text"
                    value={slide.awardText}
                    onChange={(e) => updateField(idx, "awardText", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Linked Scholarship (for &ldquo;Apply now&rdquo; button)
                  </label>
                  <select
                    value={slide.scholarshipId || ""}
                    onChange={(e) => updateField(idx, "scholarshipId", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm bg-white"
                  >
                    <option value="">All Scholarships</option>
                    {scholarships.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-end gap-3 pt-2">
        <button
          type="button"
          disabled={saving || uploadingIdx !== null}
          onClick={handleSaveAll}
          className="px-5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-sm font-semibold disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Carousel Changes"}
        </button>
      </div>
    </div>
  );
}
