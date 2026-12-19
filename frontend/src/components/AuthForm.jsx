import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import axiosClient, { errorMessage } from "../api/axiosClient";
import { useAuth } from "../context/AuthContext";
import { Banner, Field, Spinner, inputClass } from "./ui";

export default function AuthForm({ role, mode }) {
  const { user, establish } = useAuth();
  const navigate = useNavigate();
  const isStudent = role === "student";
  const isRegister = mode === "register";
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    department: "",
    roll_or_emp_id: "",
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (user?.role === role) {
    return <Navigate to={isStudent ? "/student/dashboard" : "/faculty/dashboard"} replace />;
  }

  const set = (key) => (event) => setForm((current) => ({ ...current, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const path = `/api/auth/${role}/${isRegister ? "register" : "login"}`;
      const payload = isRegister ? form : { email: form.email, password: form.password };
      const { data } = await axiosClient.post(path, payload);
      establish(data.access_token, data.user);
      navigate(isStudent ? "/student/dashboard" : "/faculty/dashboard");
    } catch (err) {
      setError(errorMessage(err, "Could not sign you in."));
    } finally {
      setBusy(false);
    }
  };

  const accent = isStudent ? "bg-[#10233f]" : "bg-slate-900";
  const button = isStudent ? "bg-indigo-600 hover:bg-indigo-500" : "bg-emerald-600 hover:bg-emerald-500";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className={`${accent} hidden flex-col justify-between p-10 text-white lg:flex`}>
        <p className="text-xs uppercase tracking-[0.22em] text-white/70">Department Classroom</p>
        <div>
          <h1 className="font-display text-5xl leading-tight">
            {isStudent ? "Your subjects, notes, and deadlines." : "Your courses, gradebook, and lecture desk."}
          </h1>
          <p className="mt-4 max-w-md text-white/75">
            {isStudent
              ? "This entrance accepts student accounts only. Faculty sign in through the faculty portal."
              : "This entrance accepts faculty accounts only. Students sign in through the student portal."}
          </p>
        </div>
        <Link to="/" className="text-sm text-white/80 underline-offset-4 hover:underline">
          Back to the gateway
        </Link>
      </section>
      <section className="flex items-center justify-center bg-[#f7f5f1] px-5 py-12">
        <form onSubmit={submit} className="w-full max-w-md space-y-4 rounded-3xl bg-white p-6 shadow-card sm:p-8">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{isStudent ? "Student portal" : "Faculty portal"}</p>
            <h2 className="font-display text-3xl text-slate-900">{isRegister ? "Create your account" : "Sign in"}</h2>
          </div>
          {error && <Banner>{error}</Banner>}
          {isRegister && (
            <>
              <Field label="Full name">
                <input className={inputClass} value={form.full_name} onChange={set("full_name")} required />
              </Field>
              <Field label="Department">
                <input className={inputClass} value={form.department} onChange={set("department")} required />
              </Field>
              <Field label={isStudent ? "Roll number" : "Employee ID"}>
                <input className={inputClass} value={form.roll_or_emp_id} onChange={set("roll_or_emp_id")} required />
              </Field>
            </>
          )}
          <Field label="Email">
            <input className={inputClass} type="email" value={form.email} onChange={set("email")} required />
          </Field>
          <Field label="Password">
            <input className={inputClass} type="password" minLength={isRegister ? 6 : 1} value={form.password} onChange={set("password")} required />
          </Field>
          <button disabled={busy} className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-white ${button} disabled:opacity-60`}>
            {busy && <Spinner light />}
            {isRegister ? "Create account" : "Enter portal"}
          </button>
          <p className="text-sm text-slate-600">
            {isRegister ? "Already registered?" : "New here?"}{" "}
            <Link className="font-medium text-slate-900 underline" to={isRegister ? `/${role}/login` : `/${role}/register`}>
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <Link to="/" className="block text-sm text-slate-500 lg:hidden">
            Back to the gateway
          </Link>
        </form>
      </section>
    </div>
  );
}
