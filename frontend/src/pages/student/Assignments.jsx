import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import { Banner, Empty, StatusBadge } from "../../components/ui";
import { formatWhen, isPast } from "../../lib/format";

function badgeFor(assignment) {
  if (!assignment.my_submission) return "Pending";
  if (assignment.my_submission.status === "approved") return "Graded";
  return "Submitted";
}

export default function StudentAssignments() {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    axiosClient
      .get("/api/student/assignments")
      .then((response) => setRows(response.data))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-indigo-700">Work</p>
        <h1 className="font-display text-4xl">Assignments & grades</h1>
      </div>
      {error && <Banner>{error}</Banner>}
      {!rows ? (
        <p className="text-sm text-slate-500">Loading assignments…</p>
      ) : rows.length === 0 ? (
        <Empty title="Nothing assigned yet" body="When faculty posts work in your subjects, it will collect here with its grade." />
      ) : (
        <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-indigo-100">
          <table className="w-full text-left text-sm">
            <thead className="bg-indigo-50 text-xs uppercase tracking-wide text-indigo-900">
              <tr>
                <th className="px-4 py-3">Assignment</th>
                <th className="px-4 py-3">Subject</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Marks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-indigo-50">
                  <td className="px-4 py-3">
                    <Link className="font-medium text-indigo-800" to={`/student/courses/${row.course_id}?tab=work`}>
                      {row.title}
                    </Link>
                    <p className="text-xs text-slate-500">{row.assignment_type === "short_quiz" ? "Short quiz" : "File upload"}</p>
                  </td>
                  <td className="px-4 py-3">{row.subject_code}</td>
                  <td className="px-4 py-3">
                    {formatWhen(row.due_date)}
                    {isPast(row.due_date) && !row.my_submission ? <span className="ml-2 text-xs text-rose-600">Past due</span> : null}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={badgeFor(row)} /></td>
                  <td className="px-4 py-3">
                    {row.my_submission?.status === "approved" ? `${row.my_submission.final_marks} / ${row.max_marks}` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
