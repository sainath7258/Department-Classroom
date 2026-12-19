import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosClient, { errorMessage } from "../api/axiosClient";
import { Banner, Field, Spinner, inputClass } from "./ui";

export default function JoinBox({ onJoined }) {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { data } = await axiosClient.post("/api/courses/join", { class_code: code.trim().toUpperCase() });
      if (onJoined) onJoined(data);
      navigate(`/student/courses/${data.id}`);
    } catch (err) {
      setError(errorMessage(err, "Could not join that class."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-indigo-100">
      <h2 className="font-display text-2xl">Join a class</h2>
      <p className="mt-1 text-sm text-slate-500">Enter the 6-character code from your faculty member.</p>
      <div className="mt-4 space-y-3">
        {error && <Banner>{error}</Banner>}
        <Field label="Class code">
          <input
            className={`${inputClass} uppercase tracking-[0.3em]`}
            value={code}
            maxLength={6}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="AB12CD"
            required
          />
        </Field>
        <button disabled={busy || code.trim().length !== 6} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-white disabled:opacity-50">
          {busy && <Spinner light />} Enroll
        </button>
      </div>
    </form>
  );
}
