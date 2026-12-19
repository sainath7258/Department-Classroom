import { Navigate, Route, Routes } from "react-router-dom";
import FacultyRoute from "./components/FacultyRoute";
import FacultyLayout from "./components/FacultyLayout";
import StudentLayout from "./components/StudentLayout";
import StudentRoute from "./components/StudentRoute";
import Landing from "./pages/Landing";
import FacultyCourse from "./pages/faculty/CourseWorkspace";
import CreateCourse from "./pages/faculty/CreateCourse";
import FacultyDashboard from "./pages/faculty/Dashboard";
import FacultyGradebook from "./pages/faculty/Gradebook";
import FacultyLogin from "./pages/faculty/Login";
import FacultyRegister from "./pages/faculty/Register";
import StudentAssignments from "./pages/student/Assignments";
import StudentCourse from "./pages/student/CourseWorkspace";
import StudentDashboard from "./pages/student/Dashboard";
import JoinClass from "./pages/student/JoinClass";
import StudentLogin from "./pages/student/Login";
import StudentRegister from "./pages/student/Register";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/student/login" element={<StudentLogin />} />
      <Route path="/student/register" element={<StudentRegister />} />
      <Route path="/faculty/login" element={<FacultyLogin />} />
      <Route path="/faculty/register" element={<FacultyRegister />} />

      <Route element={<StudentRoute />}>
        <Route element={<StudentLayout />}>
          <Route path="/student/dashboard" element={<StudentDashboard />} />
          <Route path="/student/join" element={<JoinClass />} />
          <Route path="/student/assignments" element={<StudentAssignments />} />
          <Route path="/student/courses/:id" element={<StudentCourse />} />
        </Route>
      </Route>

      <Route element={<FacultyRoute />}>
        <Route element={<FacultyLayout />}>
          <Route path="/faculty/dashboard" element={<FacultyDashboard />} />
          <Route path="/faculty/courses/new" element={<CreateCourse />} />
          <Route path="/faculty/gradebook" element={<FacultyGradebook />} />
          <Route path="/faculty/courses/:id" element={<FacultyCourse />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
