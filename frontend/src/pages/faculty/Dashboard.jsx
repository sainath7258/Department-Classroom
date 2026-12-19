import { Check, Copy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import { Banner, Empty } from "../../components/ui";

export default function FacultyDashboard() {
  const [stats, setStats] = useState(null);
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    Promise.all([axiosClient.get("/api/faculty/stats"), axiosClient.get("/api/courses/teaching")])
      .then(([statsRes, coursesRes]) => {
        setStats(statsRes.data);
        setCourses(coursesRes.data);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  const copy = async (code) => {
    await navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(""), 1500);
  };

  const cards = [
    ["Total courses", stats?.total_courses ?? "—"],
    ["Students enrolled", stats?.total_students ?? "—"],
    ["Pending submissions", stats?.pending_submissions ?? "—"],
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-emerald-700">Faculty dashboard</p>
          <h1 className="font-display text-4xl">My courses</h1>
        </div>
        <Link to="/faculty/courses/new" className="rounded-xl bg-emerald-600 px-4 py-2.5 text-sm text-white">
          Create course
        </Link>
      </div>
      {error && <Banner>{error}</Banner>}
      <section className="grid gap-4 md:grid-cols-3">
        {cards.map(([label, value]) => (
          <article key={label} className="rounded-2xl bg-white p-5 ring-1 ring-emerald-100">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 font-display text-4xl">{value}</p>
          </article>
        ))}
      </section>
      {courses.length === 0 ? (
        <Empty title="No courses yet" body="Create a subject and share its class code so students can enroll." />
      ) : (
        <section className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => (
            <article key={course.id} className="rounded-2xl bg-white p-5 ring-1 ring-slate-200">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">{course.subject_code}</p>
                  <Link to={`/faculty/courses/${course.id}`} className="font-display text-2xl hover:underline">
                    {course.title}
                  </Link>
                </div>
                <span className="inline-flex items-center gap-1 text-sm text-slate-500">
                  <Users size={14} /> {course.enrollment_count}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-slate-500">{course.description || "No description."}</p>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-900 px-3 py-2 text-white">
                <span className="font-mono tracking-[0.28em]">{course.class_code}</span>
                <button onClick={() => copy(course.class_code)} className="inline-flex items-center gap-1 text-xs text-emerald-300">
                  {copied === course.class_code ? <Check size={14} /> : <Copy size={14} />}
                  {copied === course.class_code ? "Copied" : "Copy"}
                </button>
              </div>
            </article>
          ))}
        </section>
      )}
    </div>
  );
}
