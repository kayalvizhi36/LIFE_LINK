import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";

const AuthContext = createContext(null);
const apiUrl = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const socketUrl = import.meta.env.VITE_SOCKET_URL || apiUrl.replace(/\/api\/?$/, "");

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [socket, setSocket] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem("lifelink_token");
    setUser(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("lifelink_token");
    if (!token) {
      setLoading(false);
      return;
    }
    api.get("/auth/me")
      .then(({ data }) => setUser(data.user))
      .catch(() => {
        localStorage.removeItem("lifelink_token");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const userId = user?.id || user?._id;

  useEffect(() => {
    const token = localStorage.getItem("lifelink_token");
    if (!userId || !token) {
      setSocket(null);
      setSocketConnected(false);
      return undefined;
    }

    const connection = io(socketUrl, { auth: { token } });
    setSocket(connection);
    connection.on("connect", () => setSocketConnected(true));
    connection.on("disconnect", () => setSocketConnected(false));
    connection.on("connect_error", () => setSocketConnected(false));

    return () => {
      connection.disconnect();
      setSocket((current) => current === connection ? null : current);
      setSocketConnected(false);
    };
  }, [userId]);

  const authenticate = useCallback(async (endpoint, payload) => {
    const { data } = await api.post(`/auth/${endpoint}`, payload);
    localStorage.setItem("lifelink_token", data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const { data } = await api.patch("/auth/profile", payload);
    setUser(data.user);
    return data.user;
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    socket,
    socketConnected,
    login: (payload) => authenticate("login", payload),
    register: (payload) => authenticate("register", payload),
    logout,
    updateProfile,
  }), [user, loading, socket, socketConnected, authenticate, logout, updateProfile]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider.");
  return context;
}
