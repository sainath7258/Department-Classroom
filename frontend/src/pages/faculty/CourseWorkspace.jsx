import { Check, Copy, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import MarkdownView from "../../components/MarkdownView";
import SubmissionReview from "../../components/SubmissionReview";
import { Banner, Empty, Field, Modal, Spinner, StatusBadge, inputClass } from "../../components/ui";
import { formatWhen, toDatetimeLocal } from "../../lib/format";

const tabs = [
  ["stream", "Stream"],
  ["notes", "Lecture notes"],
  ["work", "Assignments"],
  ["grades", "Gradebook"],
  ["people", "Students"],
];

const blankAssignment = {
  title: "",
  instructions: "",
  assignment_type: "file",
  question_prompt: "",
  grading_rubric: "",
  max_marks: 10,
  due_date: toDatetimeLocal(),
};

export default function FacultyCourse() {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "stream";
  const [course, setCourse] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [notice, setNotice] = useState("");
  const [materials, setMaterials] = useState([]);
  const [note, setNote] = useState({ title: "", description: "", file: null });
  const [assignments, setAssignments] = useState([]);
  const [students, setStudents] = useState([]);
  const [draft, setDraft] = useState(blankAssignment);
  const [showComposer, setShowComposer] = useState(false);
  const [selected, setSelected] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [summary, setSummary] = useState(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const loadCore = async () => {
    const [courseRes, feedRes, notesRes, workRes, peopleRes] = await Promise.all([
      axiosClient.get(`/api/courses/${id}`),
      axiosClient.get(`/api/courses/${id}/announcements`),
      axiosClient.get(`/api/courses/${id}/materials`),
      axiosClient.get(`/api/courses/${id}/assignments`),
      axiosClient.get(`/api/courses/${id}/students`),
    ]);
    setCourse(courseRes.data);
    setAnnouncements(feedRes.data);
    setMaterials(notesRes.data);
    setAssignments(workRes.data);
    setStudents(peopleRes.data);
  };

  useEffect(() => {
    loadCore().catch((err) => setError(errorMessage(err)));
  }, [id]);

  useEffect(() => {
    if (!materials.some((item) => item.summary_status === "pending")) return undefined;
    const timer = setInterval(() => {
      axiosClient.get(`/api/courses/${id}/materials`).then((response) => setMaterials(response.data)).catch(() => {});
    }, 4000);
    return () => clearInterval(timer);
  }, [id, materials]);

  const copyCode = async () => {
    await navigator.clipboard.writeText(course.class_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const postNotice = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await axiosClient.post(`/api/courses/${id}/announcements`, { content: notice });
      setNotice("");
      await loadCore();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const uploadNote = async (event) => {
    event.preventDefault();
    if (!note.file) return;
    setBusy(true);
    setError("");
    try {
      const body = new FormData();
      body.append("title", note.title);
      body.append("description", note.description);
      body.append("file", note.file);
      await axiosClient.post(`/api/courses/${id}/materials`, body);
      setNote({ title: "", description: "", file: null });
      event.target.reset();
      await loadCore();
    } catch (err) {
      setError(errorMessage(err, "Upload failed."));
    } finally {
      setBusy(false);
    }
  };

  const regenerate = async (materialId) => {
    setError("");
    try {
      await axiosClient.post(`/api/materials/${materialId}/regenerate`);
      await loadCore();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const createAssignment = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await axiosClient.post(`/api/courses/${id}/assignments`, {
        ...draft,
        max_marks: Number(draft.max_marks),
        due_date: new Date(draft.due_date).toISOString(),
        question_prompt: draft.assignment_type === "short_quiz" ? draft.question_prompt : null,
        grading_rubric: draft.assignment_type === "short_quiz" ? draft.grading_rubric : null,
      });
      setDraft({ ...blankAssignment, due_date: toDatetimeLocal() });
      setShowComposer(false);
      await loadCore();
    } catch (err) {
      setError(errorMessage(err, "Could not create the assignment."));
    } finally {
      setBusy(false);
    }
  };

  const openSubmissions = async (assignment) => {
    setSelected(assignment);
    setError("");
    try {
      const { data } = await axiosClient.get(`/api/assignments/${assignment.id}/submissions`);
      setSubmissions(data);
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const exportCsv = async () => {
    const response = await axiosClient.get(`/api/courses/${id}/grades.csv`, { responseType: "blob" });
    const url = URL.createObjectURL(response.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${course?.subject_code || "grades"}-grades.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (!course && !error) return <p className="text-sm text-slate-500">Opening course…</p>;

  return (
    <div className="space-y-6">
      {error && <Banner>{error}</Banner>}
      {course && (
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-emerald-700">{course.subject_code}</p>
            <h1 className="font-display text-4xl">{course.title}</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">{course.description}</p>
          </div>
          <button onClick={copyCode} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm text-white">
            <span className="font-mono tracking-[0.22em]">{course.class_code}</span>
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>
        </header>
      )}
      <div className="flex flex-wrap gap-2">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setParams({ tab: key })}
            className={`rounded-full px-4 py-2 text-sm ${tab === key ? "bg-emerald-600 text-white" : "bg-white text-slate-600 ring-1 ring-emerald-100"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "stream" && (
        <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
          <form onSubmit={postNotice} className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-emerald-100">
            <Field label="Post a notice">
              <textarea className={`${inputClass} min-h-28`} value={notice} onChange={(event) => setNotice(event.target.value)} required />
            </Field>
            <button disabled={busy} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm text-white">Publish</button>
          </form>
          <div className="space-y-3">
            {announcements.length === 0 && <Empty title="Quiet stream" body="Notices you post will stay here for enrolled students." />}
            {announcements.map((item) => (
              <article key={item.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                <p className="text-xs text-slate-500">{formatWhen(item.created_at)}</p>
                <p className="mt-2 whitespace-pre-wrap">{item.content}</p>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "notes" && (
        <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          <form onSubmit={uploadNote} className="space-y-3 rounded-2xl bg-white p-4 ring-1 ring-emerald-100">
            <h2 className="font-display text-2xl">Upload PDF notes</h2>
            <Field label="Title">
              <input className={inputClass} value={note.title} onChange={(event) => setNote({ ...note, title: event.target.value })} required />
            </Field>
            <Field label="Description">
              <textarea className={inputClass} value={note.description} onChange={(event) => setNote({ ...note, description: event.target.value })} />
            </Field>
            <Field label="PDF file">
              <input type="file" accept="application/pdf,.pdf" onChange={(event) => setNote({ ...note, file: event.target.files?.[0] || null })} required />
            </Field>
            <button disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm text-white">
              {busy && <Spinner light />} Upload & summarize
            </button>
          </form>
          <div className="space-y-3">
            {materials.length === 0 && <Empty title="No notes uploaded" body="A PDF starts a background Gemini summary as soon as it is saved." />}
            {materials.map((item) => (
              <article key={item.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-medium">{item.title}</h3>
                    <p className="text-sm text-slate-500">{item.description}</p>
                  </div>
                  <StatusBadge status={item.summary_status} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-sm">
                  <a className="rounded-lg bg-slate-900 px-3 py-1.5 text-white" href={item.file_url} target="_blank" rel="noreferrer">Open PDF</a>
                  <button className="rounded-lg bg-emerald-50 px-3 py-1.5 text-emerald-800" disabled={!item.ai_summary} onClick={() => setSummary(item)}>View AI summary</button>
                  <button className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-slate-600 ring-1 ring-slate-200" onClick={() => regenerate(item.id)}>
                    <RefreshCw size={14} /> Regenerate AI summary
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {tab === "work" && (
        <div className="space-y-4">
          <button onClick={() => setShowComposer(true)} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm text-white">New assignment</button>
          {assignments.length === 0 && <Empty title="No assignments yet" body="Create a file upload or an AI-graded short quiz." />}
          {assignments.map((assignment) => (
            <article key={assignment.id} className="rounded-2xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl">{assignment.title}</h3>
                  <p className="text-sm text-slate-500">
                    {assignment.assignment_type === "short_quiz" ? "Short quiz" : "File upload"} · due {formatWhen(assignment.due_date)} · {assignment.submission_count} submitted · {assignment.pending_review_count} to review
                  </p>
                </div>
                <button className="text-sm text-emerald-700" onClick={() => { setParams({ tab: "grades" }); openSubmissions(assignment); }}>Open in gradebook</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === "grades" && (
        <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
          <div className="space-y-2">
            {assignments.map((assignment) => (
              <button
                key={assignment.id}
                onClick={() => openSubmissions(assignment)}
                className={`block w-full rounded-xl px-3 py-3 text-left text-sm ${selected?.id === assignment.id ? "bg-emerald-600 text-white" : "bg-white ring-1 ring-slate-200"}`}
              >
                <span className="block font-medium">{assignment.title}</span>
                <span className="text-xs opacity-80">{assignment.pending_review_count} awaiting approval</span>
              </button>
            ))}
            {assignments.length === 0 && <Empty title="Nothing to grade" body="Assignments you create will collect submissions here." />}
          </div>
          <div className="space-y-3">
            {selected && submissions.length === 0 && <Empty title="No submissions" body="Students have not handed this in yet." />}
            {selected && submissions.map((submission) => (
              <SubmissionReview
                key={submission.id}
                submission={submission}
                maxMarks={selected.max_marks}
                onApproved={(updated) => {
                  setSubmissions((current) => current.map((item) => (item.id === updated.id ? updated : item)));
                  loadCore();
                }}
              />
            ))}
          </div>
        </div>
      )}

      {tab === "people" && (
        <div className="space-y-4">
          <button onClick={exportCsv} className="rounded-xl bg-slate-900 px-4 py-2 text-sm text-white">Export CSV grade sheet</button>
          {students.length === 0 ? (
            <Empty title="No students yet" body="Share the class code. Enrolled students will appear in this list." />
          ) : (
            <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="bg-emerald-50 text-xs uppercase tracking-wide text-emerald-900">
                  <tr>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Roll</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id} className="border-t border-slate-100">
                      <td className="px-4 py-3">{student.full_name}</td>
                      <td className="px-4 py-3">{student.roll_or_emp_id}</td>
                      <td className="px-4 py-3">{student.email}</td>
                      <td className="px-4 py-3">{formatWhen(student.joined_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {showComposer && (
        <Modal title="New assignment" onClose={() => setShowComposer(false)}>
          <form onSubmit={createAssignment} className="space-y-3">
            <Field label="Title">
              <input className={inputClass} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} required />
            </Field>
            <Field label="Instructions">
              <textarea className={inputClass} value={draft.instructions} onChange={(event) => setDraft({ ...draft, instructions: event.target.value })} />
            </Field>
            <Field label="Type">
              <select className={inputClass} value={draft.assignment_type} onChange={(event) => setDraft({ ...draft, assignment_type: event.target.value })}>
                <option value="file">File upload assignment</option>
                <option value="short_quiz">AI-graded short quiz</option>
              </select>
            </Field>
            {draft.assignment_type === "short_quiz" && (
              <>
                <Field label="Question prompt">
                  <textarea className={`${inputClass} min-h-24`} value={draft.question_prompt} onChange={(event) => setDraft({ ...draft, question_prompt: event.target.value })} required />
                </Field>
                <Field label="Model answer / rubric">
                  <textarea className={`${inputClass} min-h-24`} value={draft.grading_rubric} onChange={(event) => setDraft({ ...draft, grading_rubric: event.target.value })} required />
                </Field>
              </>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Max marks">
                <input className={inputClass} type="number" min="1" max="100" value={draft.max_marks} onChange={(event) => setDraft({ ...draft, max_marks: event.target.value })} required />
              </Field>
              <Field label="Due date">
                <input className={inputClass} type="datetime-local" value={draft.due_date} onChange={(event) => setDraft({ ...draft, due_date: event.target.value })} required />
              </Field>
            </div>
            <button disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-white">
              {busy && <Spinner light />} Create
            </button>
          </form>
        </Modal>
      )}

      {summary && (
        <Modal wide title={summary.title} onClose={() => setSummary(null)}>
          <MarkdownView text={summary.ai_summary} />
        </Modal>
      )}
    </div>
  );
}
