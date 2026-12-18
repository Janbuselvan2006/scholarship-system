/**
 * Accessible confirmation modal for important user actions.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "indigo",
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  const confirmClasses =
    tone === "danger"
      ? "bg-rose-600 hover:bg-rose-700 text-white"
      : "bg-brand-indigo hover:bg-brand-indigoDark text-white";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-ink/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div className="bg-white border border-brand-border rounded-2xl shadow-xl max-w-sm w-full p-6 space-y-4 page-transition">
        <div className="space-y-1.5">
          <h3 id="confirm-dialog-title" className="text-lg font-bold text-brand-ink">
            {title}
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">{message}</p>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-brand-border text-sm font-medium text-slate-700 hover:bg-brand-bg transition"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-sm font-semibold shadow-sm transition ${confirmClasses}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
