import { ArrowRight, GraduationCap, Library } from "lucide-react";
import { Link } from "react-router-dom";

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden bg-[#efe7da] text-slate-900">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,_rgba(79,70,229,0.18),_transparent_36%),radial-gradient(circle_at_bottom_right,_rgba(5,150,105,0.18),_transparent_32%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-5 py-8">
        <header className="flex items-center justify-between">
          <p className="font-display text-xl">Department Classroom</p>
          <p className="text-sm text-slate-600">A separate door for every role</p>
        </header>
        <main className="flex flex-1 flex-col justify-center py-12">
          <p className="text-xs uppercase tracking-[0.22em] text-slate-500">Academic portal</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl leading-[1.05] sm:text-6xl">
            Notes, class codes, and grades — kept in two distinct portals.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-700">
            Students join subjects and revise with AI study guides. Faculty publish lectures, run short quizzes, and approve Gemini’s suggested marks. Signing in lasts for this browser tab only.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-2">
            <Link to="/student/login" className="group rounded-3xl bg-[#10233f] p-6 text-white shadow-card transition hover:-translate-y-0.5">
              <GraduationCap />
              <h2 className="mt-8 font-display text-3xl">Enter Student Portal</h2>
              <p className="mt-2 text-indigo-100">Join a class, read notices, submit work, and open AI revision guides.</p>
              <span className="mt-8 inline-flex items-center gap-2 text-sm font-medium">
                Student entrance <ArrowRight size={16} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
            <Link to="/faculty/login" className="group rounded-3xl bg-white p-6 text-slate-900 shadow-card ring-1 ring-emerald-100 transition hover:-translate-y-0.5">
              <Library className="text-emerald-700" />
              <h2 className="mt-8 font-display text-3xl">Enter Faculty Portal</h2>
              <p className="mt-2 text-slate-600">Create courses, upload lecture PDFs, and publish grades from the AI gradebook.</p>
              <span className="mt-8 inline-flex items-center gap-2 text-sm font-medium text-emerald-800">
                Faculty entrance <ArrowRight size={16} className="transition group-hover:translate-x-1" />
              </span>
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
