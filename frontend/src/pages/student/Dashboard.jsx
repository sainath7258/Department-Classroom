import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosClient, { errorMessage } from "../../api/axiosClient";
import JoinBox from "../../components/JoinBox";
import { Banner, Empty } from "../../components/ui";
import { formatWhen } from "../../lib/format";

export default function StudentDashboard() {
  const [home, setHome] = useState(null);
  const [error, setError] = useState("");

  const load = () => {
    axiosClient
      .get("/api/student/home")
      .then((response) => setHome(response.data))
      .catch((err) => setError(errorMessage(err)));
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.18em] text-indigo-700">Student dashboard</p>
        <h1 className="font-display text-4xl">My subjects</h1>
      </div>
      {error && <Banner>{error}</Banner>}
      <div className="grid gap-6 xl:grid-cols-[1.4fr_0.8fr]">
        <section className="space-y-4">
          {!home ? (
            <p className="text-sm text-slate-500">Loading your classes…</p>
          ) : home.courses.length === 0 ? (
            <Empty title="No subjects yet" body="Use a class code from faculty to enroll. Your subjects will show up here." />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {home.courses.map((course) => (
                <Link key={course.id} to={`/student/courses/${course.id}`} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-indigo-100 hover:ring-indigo-300">
                  <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.subject_code}</p>
                  <h2 className="mt-2 font-display text-2xl">{course.title}</h2>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-500">{course.description || "No description yet."}</p>
                  <p className="mt-4 text-sm text-slate-600">{course.faculty_name}</p>
                </Link>
              ))}
            </div>
          )}
        </section>
        <aside className="space-y-4">
          <JoinBox onJoined={load} />
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-indigo-100">
            <h2 className="font-display text-2xl">Upcoming deadlines</h2>
            <div className="mt-3 space-y-3">
              {home?.upcoming?.length ? (
                home.upcoming.map((item) => (
                  <Link key={item.assignment_id} to={`/student/courses/${item.course_id}?tab=work`} className="block rounded-xl bg-indigo-50 px-3 py-2">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-slate-500">
                      {item.course_title} · {formatWhen(item.due_date)} {item.submitted ? "· submitted" : ""}
                    </p>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-slate-500">No upcoming deadlines.</p>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
