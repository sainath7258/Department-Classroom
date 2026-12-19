import { useState } from "react";
import axiosClient, { errorMessage } from "../api/axiosClient";
import { formatWhen } from "../lib/format";
import { Banner, Spinner, StatusBadge, inputClass } from "./ui";

export default function SubmissionReview({ submission, maxMarks, onApproved }) {
  const [marks, setMarks] = useState(
    submission.final_marks ?? submission.ai_suggested_score ?? ""
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const approve = async () => {
    setBusy(true);
    setError("");
    try {
      const { data } = await axiosClient.post(`/api/submissions/${submission.id}/approve`, {
        final_marks: Number(marks),
      });
      onApproved(data);
    } catch (err) {
      setError(errorMessage(err, "Could not publish this grade."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-medium">{submission.student_name}</h3>
          <p className="text-sm text-slate-500">
            {submission.roll_or_emp_id} · {submission.student_email}
          </p>
          <p className="text-xs text-slate-400">Submitted {formatWhen(submission.submitted_at)}</p>
        </div>
        <StatusBadge status={submission.status} />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-3 text-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Student work</p>
          {submission.answer_text && <p className="whitespace-pre-wrap text-slate-800">{submission.answer_text}</p>}
          {submission.file_url && (
            <a className="text-emerald-700 underline" href={submission.file_url} target="_blank" rel="noreferrer">
              Open submitted file
            </a>
          )}
          {!submission.answer_text && !submission.file_url && <p className="text-slate-500">No answer attached.</p>}
        </div>
        <div className="rounded-xl bg-emerald-50/70 p-3 text-sm">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-800">Gemini suggestion</p>
          <p className="font-medium text-emerald-950">
            {submission.ai_suggested_score == null ? "No score yet" : `${submission.ai_suggested_score} / ${maxMarks}`}
          </p>
          <p className="mt-2 whitespace-pre-wrap text-slate-700">{submission.ai_feedback || "No AI feedback for this submission."}</p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm">
          <span className="mb-1 block text-slate-600">Final marks (max {maxMarks})</span>
          <input
            className={`${inputClass} w-32`}
            type="number"
            min="0"
            max={maxMarks}
            step="0.5"
            value={marks}
            onChange={(event) => setMarks(event.target.value)}
          />
        </label>
        <button
          onClick={approve}
          disabled={busy || marks === ""}
          className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm text-white disabled:opacity-50"
        >
          {busy && <Spinner light />} Approve & Publish Grade
        </button>
      </div>
      {error && <div className="mt-3"><Banner>{error}</Banner></div>}
    </article>
  );
}
