import { createContext, useContext, useEffect, useMemo, useState } from "react";

const AuthContext = createContext(null);

function readUser() {
  try {
    const raw = sessionStorage.getItem("dc_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readUser);
  const [token, setToken] = useState(() => sessionStorage.getItem("dc_token"));

  useEffect(() => {
    const clear = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener("auth:cleared", clear);
    return () => window.removeEventListener("auth:cleared", clear);
  }, []);

  const value = useMemo(
    () => ({
      user,
      token,
      isStudent: Boolean(token && user?.role === "student"),
      isFaculty: Boolean(token && user?.role === "faculty"),
      establish(nextToken, nextUser) {
        sessionStorage.setItem("dc_token", nextToken);
        sessionStorage.setItem("dc_user", JSON.stringify(nextUser));
        setToken(nextToken);
        setUser(nextUser);
      },
      logout() {
        sessionStorage.removeItem("dc_token");
        sessionStorage.removeItem("dc_user");
        setToken(null);
        setUser(null);
      },
    }),
    [token, user]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
