import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function FacultyRoute() {
  const { token, user } = useAuth();
  if (!token || user?.role !== "faculty") {
    return <Navigate to="/faculty/login" replace />;
  }
  return <Outlet />;
}
