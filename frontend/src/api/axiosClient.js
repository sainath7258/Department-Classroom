import axios from "axios";

const axiosClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "",
});

axiosClient.interceptors.request.use((config) => {
  const token = sessionStorage.getItem("dc_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

axiosClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem("dc_token");
      sessionStorage.removeItem("dc_user");
      window.dispatchEvent(new Event("auth:cleared"));
      const path = window.location.pathname;
      const onStudentAuth = path.startsWith("/student/login") || path.startsWith("/student/register");
      const onFacultyAuth = path.startsWith("/faculty/login") || path.startsWith("/faculty/register");
      if (path.startsWith("/faculty") && !onFacultyAuth) {
        window.location.assign("/faculty/login");
      } else if (path.startsWith("/student") && !onStudentAuth) {
        window.location.assign("/student/login");
      }
    }
    return Promise.reject(error);
  }
);

export function errorMessage(error, fallback = "Something went wrong. Please try again.") {
  const detail = error?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((item) => item.msg || item.message || "Invalid value").join(" ");
  }
  return fallback;
}

export default axiosClient;
