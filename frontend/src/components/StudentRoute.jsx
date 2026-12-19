import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function StudentRoute() {
  const { token, user } = useAuth();
  if (!token || user?.role !== "student") {
    return <Navigate to="/student/login" replace />;
  }
  return <Outlet />;
}
