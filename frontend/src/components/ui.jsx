export function Spinner({ light = false }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-r-transparent ${
        light ? "text-white" : "text-slate-500"
      }`}
    />
  );
}

export function Banner({ tone = "error", children }) {
  const tones = {
    error: "border-rose-200 bg-rose-50 text-rose-800",
    success: "border-emerald-200 bg-emerald-50 text-emerald-800",
    info: "border-sky-200 bg-sky-50 text-sky-900",
  };
  return <div className={`rounded-xl border px-4 py-3 text-sm ${tones[tone] || tones.info}`}>{children}</div>;
}

export function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-slate-900 outline-none ring-indigo-500 transition focus:border-indigo-400 focus:ring-2";

export function Modal({ title, onClose, children, wide = false }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-4 sm:items-center">
      <button className="absolute inset-0 cursor-default" aria-label="Close dialog" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={`relative max-h-[88vh] w-full overflow-auto rounded-2xl bg-white p-5 shadow-card ${
          wide ? "max-w-3xl" : "max-w-lg"
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="font-display text-2xl text-slate-900">{title}</h2>
          <button onClick={onClose} className="rounded-lg px-2 py-1 text-sm text-slate-500 hover:bg-slate-100">
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Empty({ title, body }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-10 text-center">
      <h3 className="font-display text-xl text-slate-800">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">{body}</p>
    </div>
  );
}

export function StatusBadge({ status }) {
  const map = {
    Pending: "bg-amber-100 text-amber-900",
    Submitted: "bg-sky-100 text-sky-900",
    Graded: "bg-emerald-100 text-emerald-900",
    pending: "bg-amber-100 text-amber-900",
    completed: "bg-emerald-100 text-emerald-900",
    failed: "bg-rose-100 text-rose-800",
    submitted: "bg-sky-100 text-sky-900",
    ai_graded: "bg-violet-100 text-violet-900",
    approved: "bg-emerald-100 text-emerald-900",
  };
  const label = {
    pending: "Pending",
    completed: "Ready",
    failed: "Needs attention",
    submitted: "Submitted",
    ai_graded: "AI graded",
    approved: "Published",
  }[status] || status;
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${map[status] || "bg-slate-100 text-slate-700"}`}>
      {label}
    </span>
  );
}
