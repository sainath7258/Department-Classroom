import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import SubmissionReview from "../../components/SubmissionReview";
import { Banner, Empty, StatusBadge } from "../../components/ui";
import { formatWhen } from "../../lib/format";

export default function FacultyGradebook() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState(null);

  const load = () => {
    axiosClient
      .get("/api/faculty/gradebook")
      .then((response) => setRows(response.data))
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  const pending = (rows || []).reduce(
    (sum, row) => sum + row.submissions.filter((item) => item.status !== "approved").length,
    0
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-emerald-700">Review queue</p>
        <h1 className="font-display text-4xl">AI gradebook</h1>
        <p className="mt-2 text-sm text-slate-500">{rows ? `${pending} submissions waiting for your approval.` : "Loading gradebook…"}</p>
      </div>
      {error && <Banner>{error}</Banner>}
      {rows && rows.length === 0 && <Empty title="Gradebook is empty" body="Create an assignment inside a course to start collecting work." />}
      <div className="space-y-4">
        {(rows || []).map((row) => (
          <section key={row.assignment_id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
            <button className="flex w-full items-start justify-between gap-3 text-left" onClick={() => setOpenId(openId === row.assignment_id ? null : row.assignment_id)}>
              <div>
                <p className="text-xs uppercase tracking-wide text-emerald-700">{row.subject_code} · {row.course_title}</p>
                <h2 className="font-display text-2xl">{row.title}</h2>
                <p className="text-sm text-slate-500">Due {formatWhen(row.due_date)} · {row.submissions.length} submissions · max {row.max_marks}</p>
              </div>
              <StatusBadge status={row.assignment_type === "short_quiz" ? "ai_graded" : "submitted"} />
            </button>
            {openId === row.assignment_id && (
              <div className="mt-4 space-y-3">
                <Link className="text-sm text-emerald-700" to={`/faculty/courses/${row.course_id}?tab=grades`}>Open course gradebook</Link>
                {row.submissions.length === 0 && <p className="text-sm text-slate-500">No submissions yet.</p>}
                {row.submissions.map((submission) => (
                  <SubmissionReview
                    key={submission.id}
                    submission={submission}
                    maxMarks={row.max_marks}
                    onApproved={() => load()}
                  />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
