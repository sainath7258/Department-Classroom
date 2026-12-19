import { BookOpen, ClipboardList, GraduationCap, KeyRound, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const links = [
  { to: "/student/dashboard", label: "My Subjects", icon: BookOpen },
  { to: "/student/join", label: "Join Class", icon: KeyRound },
  { to: "/student/assignments", label: "Assignments & Grades", icon: ClipboardList },
];

export default function StudentLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const leave = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-[#f3f6ff] text-slate-900 lg:grid lg:grid-cols-[260px_1fr]">
      <aside className={`${open ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#10233f] text-indigo-50 transition lg:static lg:translate-x-0`}>
        <div className="flex items-center gap-3 px-5 py-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500 text-white">
            <GraduationCap size={20} />
          </span>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-indigo-200">Student</p>
            <p className="font-display text-lg leading-none">Classroom</p>
          </div>
        </div>
        <nav className="space-y-1 px-3">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${
                  isActive ? "bg-white/15 text-white" : "text-indigo-100 hover:bg-white/10"
                }`
              }
            >
              <link.icon size={18} />
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 p-4">
          <p className="truncate text-sm font-medium">{user?.full_name}</p>
          <p className="truncate text-xs text-indigo-200">{user?.roll_or_emp_id}</p>
          <button onClick={leave} className="mt-3 flex items-center gap-2 text-sm text-indigo-100 hover:text-white">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>
      {open && <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu" />}
      <div className="min-w-0">
        <header className="flex items-center justify-between border-b border-indigo-100 bg-white/80 px-4 py-3 backdrop-blur lg:px-8">
          <button className="rounded-lg p-2 text-indigo-900 lg:hidden" onClick={() => setOpen((value) => !value)}>
            {open ? <X size={20} /> : <Menu size={20} />}
          </button>
          <p className="text-sm text-slate-500">{user?.department}</p>
        </header>
        <main className="px-4 py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
