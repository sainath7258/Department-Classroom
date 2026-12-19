import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import MarkdownView from "../../components/MarkdownView";
import { Banner, Empty, Modal, StatusBadge, inputClass } from "../../components/ui";
import { formatWhen, isPast } from "../../lib/format";

const tabs = [
  ["stream", "Stream"],
  ["notes", "Study materials"],
  ["work", "Assignments"],
];

function workStatus(assignment) {
  if (!assignment.my_submission) return "Pending";
  if (assignment.my_submission.status === "approved") return "Graded";
  return "Submitted";
}

export default function StudentCourse() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "stream";
  const [course, setCourse] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState(null);
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const [courseRes, notesRes, workRes, feedRes] = await Promise.all([
      axiosClient.get(`/api/courses/${id}`),
      axiosClient.get(`/api/courses/${id}/materials`),
      axiosClient.get(`/api/courses/${id}/assignments`),
      axiosClient.get(`/api/courses/${id}/announcements`),
    ]);
    setCourse(courseRes.data);
    setMaterials(notesRes.data);
    setAssignments(workRes.data);
    setAnnouncements(feedRes.data);
  };

  useEffect(() => {
    load().catch((err) => setError(errorMessage(err)));
  }, [id]);

  useEffect(() => {
    if (!materials.some((item) => item.summary_status === "pending")) return undefined;
    const timer = setInterval(() => {
      axiosClient.get(`/api/courses/${id}/materials`).then((response) => setMaterials(response.data)).catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [id, materials]);

  const submitWork = async (assignment) => {
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      if (assignment.assignment_type === "short_quiz") {
        body.append("answer_text", answers[assignment.id] || "");
      } else if (files[assignment.id]) {
        body.append("file", files[assignment.id]);
      }
      await axiosClient.post(`/api/assignments/${assignment.id}/submissions`, body);
      setAnswers((current) => ({ ...current, [assignment.id]: "" }));
      setFiles((current) => ({ ...current, [assignment.id]: null }));
      await load();
    } catch (err) {
      setError(errorMessage(err, "Could not submit."));
    } finally {
      setBusy(false);
    }
  };

  if (!course && !error) return <p className="text-sm text-slate-500">Opening subject…</p>;

  return (
    <div className="space-y-6">
      {error && <Banner>{error}</Banner>}
      {course && (
        <header>
          <p className="text-xs uppercase tracking-[0.18em] text-indigo-700">{course.subject_code}</p>
          <h1 className="font-display text-4xl">{course.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{course.faculty_name} · {course.description}</p>
        </header>
      )}
      <div className="flex gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setParams({ tab: key })}
            className={`rounded-full px-4 py-2 text-sm ${tab === key ? "bg-indigo-600 text-white" : "bg-white text-slate-600 ring-1 ring-indigo-100"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "stream" && (
        announcements.length === 0 ? (
          <Empty title="No notices yet" body="Faculty announcements for this subject will appear in the stream." />
        ) : (
          <div className="space-y-3">
            {announcements.map((item) => (
              <article key={item.id} className="rounded-2xl bg-white p-4 ring-1 ring-indigo-100">
                <p className="text-xs text-slate-500">{item.author_name} · {formatWhen(item.created_at)}</p>
                <p className="mt-2 whitespace-pre-wrap">{item.content}</p>
              </article>
            ))}
          </div>
        )
      )}

      {tab === "notes" && (
        materials.length === 0 ? (
          <Empty title="No lecture notes" body="PDFs uploaded by faculty, with their AI revision guides, will show up here." />
        ) : (
          <div className="grid gap-4">
            {materials.map((item) => (
              <article key={item.id} className="rounded-2xl bg-white p-4 ring-1 ring-indigo-100">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-2xl">{item.title}</h2>
                    <p className="text-sm text-slate-500">{item.description}</p>
                  </div>
                  <StatusBadge status={item.summary_status} />
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-sm">
                  <a className="rounded-xl bg-indigo-600 px-3 py-2 text-white" href={item.file_url} target="_blank" rel="noreferrer">
                    Download PDF
                  </a>
                  <button
                    className="rounded-xl bg-indigo-50 px-3 py-2 text-indigo-800"
                    onClick={() => setSummary(item)}
                    disabled={!item.ai_summary}
                  >
                    AI revision summary
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      )}

      {tab === "work" && (
        assignments.length === 0 ? (
          <Empty title="No assignments" body="File uploads and short quizzes from faculty will be listed here." />
        ) : (
          <div className="space-y-4">
            {assignments.map((assignment) => {
              const mine = assignment.my_submission;
              const status = workStatus(assignment);
              return (
                <article key={assignment.id} className="rounded-2xl bg-white p-5 ring-1 ring-indigo-100">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl">{assignment.title}</h2>
                      <p className="text-sm text-slate-500">
                        {assignment.assignment_type === "short_quiz" ? "Short quiz" : "File upload"} · due {formatWhen(assignment.due_date)} · {assignment.max_marks} marks
                        {isPast(assignment.due_date) && !mine ? " · past due" : ""}
                      </p>
                    </div>
                    <StatusBadge status={status} />
                  </div>
                  {assignment.instructions && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{assignment.instructions}</p>}
                  {assignment.question_prompt && <p className="mt-3 rounded-xl bg-indigo-50 p-3 text-sm">{assignment.question_prompt}</p>}
                  {status === "Graded" && (
                    <div className="mt-3 rounded-xl bg-emerald-50 p-3 text-sm">
                      <p className="font-medium">Published grade: {mine.final_marks} / {assignment.max_marks}</p>
                      {mine.ai_feedback && <p className="mt-2 whitespace-pre-wrap text-slate-700">{mine.ai_feedback}</p>}
                    </div>
                  )}
                  {status === "Submitted" && <p className="mt-3 text-sm text-slate-500">Submitted. Marks appear after faculty approves them.</p>}
                  {status === "Pending" && (
                    <div className="mt-4 space-y-3">
                      {assignment.assignment_type === "short_quiz" ? (
                        <textarea className={`${inputClass} min-h-28`} value={answers[assignment.id] || ""} onChange={(event) => setAnswers((current) => ({ ...current, [assignment.id]: event.target.value }))} placeholder="Write your answer" />
                      ) : (
                        <input type="file" onChange={(event) => setFiles((current) => ({ ...current, [assignment.id]: event.target.files?.[0] || null }))} />
                      )}
                      <button disabled={busy} onClick={() => submitWork(assignment)} className="rounded-xl bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-60">
                        Submit
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      )}

      {summary && (
        <Modal wide title={summary.title} onClose={() => setSummary(null)}>
          <MarkdownView text={summary.ai_summary} />
        </Modal>
      )}
    </div>
  );
}
