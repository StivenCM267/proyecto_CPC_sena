import { createContext, useContext, useState, useEffect } from "react";
import { api } from "../services/api";
const Context = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    api("/auth/me")
      .then(setUser)
      .catch((e) => {
        setUser(null);
        setError(e.status === 401 ? "" : e.message);
      })
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => {
    const expired = () => setUser(null);
    window.addEventListener("cpc-auth-expired", expired);
    return () => window.removeEventListener("cpc-auth-expired", expired);
  }, []);
  useEffect(() => {
    const sync = (e) => {
      if (e.key === "cpc-session-change")
        api("/auth/me")
          .then(setUser)
          .catch(() => setUser(null));
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function authenticate(mode, data) {
    const u = await api("/auth/" + mode, { method: "POST", body: data });
    setUser(u);
    localStorage.setItem("cpc-session-change", String(Date.now()));
    setError("");
    return u;
  }
  async function logout() {
    await api("/auth/logout", { method: "POST" });
    setUser(null);
    localStorage.setItem("cpc-session-change", String(Date.now()));
  }
  return (
    <Context.Provider
      value={{ user, setUser, loading, error, authenticate, logout }}
    >
      {children}
    </Context.Provider>
  );
}
export const useAuth = () => useContext(Context);
