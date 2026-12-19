import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import { Banner, Field, Spinner, inputClass } from "../../components/ui";

export default function CreateCourse() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ title: "", subject_code: "", description: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await axiosClient.post("/api/courses", form);
      navigate(`/faculty/courses/${data.id}`);
    } catch (err) {
      setError(errorMessage(err, "Could not create the course."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-emerald-700">New subject</p>
        <h1 className="font-display text-4xl">Create course</h1>
        <p className="mt-2 text-sm text-slate-500">A unique 6-character class code is generated when you save.</p>
      </div>
      <form onSubmit={submit} className="space-y-4 rounded-2xl bg-white p-6 ring-1 ring-emerald-100">
        {error && <Banner>{error}</Banner>}
        <Field label="Title">
          <input className={inputClass} value={form.title} onChange={set("title")} required />
        </Field>
        <Field label="Subject code">
          <input className={inputClass} value={form.subject_code} onChange={set("subject_code")} placeholder="CS301" required />
        </Field>
        <Field label="Description">
          <textarea className={`${inputClass} min-h-28`} value={form.description} onChange={set("description")} />
        </Field>
        <button disabled={busy} className="flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-white disabled:opacity-60">
          {busy && <Spinner light />} Create course
        </button>
      </form>
    </div>
  );
}
