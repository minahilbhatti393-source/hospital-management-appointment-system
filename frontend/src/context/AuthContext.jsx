import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { api, BASE } from "../api.js";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);
  const [lastEvent, setLastEvent] = useState(0); // changes whenever a real-time notification arrives

  // Restore session
  useEffect(() => {
    if (!localStorage.getItem("token")) return setLoading(false);
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => localStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  // Real-time notifications over Socket.IO (WebSocket)
  useEffect(() => {
    if (!user) return;
    const socket = io(BASE, { auth: { token: localStorage.getItem("token") } });
    socket.on("notification", (n) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message: n.message }]);
      setLastEvent(Date.now());
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
    });
    return () => socket.disconnect();
  }, [user]);

  const authenticate = useCallback(async (path, body) => {
    const data = await api(path, { method: "POST", body });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const login = (email, password) => authenticate("/auth/login", { email, password });
  const register = (form) => authenticate("/auth/register", form);
  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, lastEvent }}>
      {children}
      <div className="toasts">
        {toasts.map((t) => (
          <div key={t.id} className="toast">{t.message}</div>
        ))}
      </div>
    </AuthContext.Provider>
  );
}
